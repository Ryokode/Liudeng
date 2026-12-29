function closeShelf(){
 if(shelfBusy){toast(tr('正在保存，请稍后再锁上'));return}
 clearTimeout(idleTask);forgetRemoval();forgetCloud();shelf=null;
 $('query').value='';$('kindFilter').value='';$('dayFilter').value='';
 if($('modal').open)dismiss();
 if(current!=='calendar')$('calendarBody').replaceChildren();
 refreshLibrary();
}
async function unlockShelf(then){
 if(opening||shelfBusy)return;
 if(!globalThis.crypto?.subtle)return toast(tr('这台设备暂时无法打开加密收藏。未保存任何文字。'));
 opening=true;
 let envelope;
 try{envelope=await nativeRequest('read')}
 catch{toast(tr('无法读取加密收藏，未覆盖原有文件。'));return}
 finally{opening=false}
 if(typeof envelope!=='string'||veil.open)return;
 const create=envelope==='';
 const password=el('input'),again=el('input');
 for(const e of [password,again]){
   e.type='password';e.autocomplete='off';e.maxLength=256;e.spellcheck=false;
   e.addEventListener('keydown',ev=>{
      if(ev.key==='Enter'&&!ev.isComposing&&!ev.repeat){
        ev.preventDefault();
        if(create&&e===password)again.focus();else go.click();
      }
   });
 }
 password.placeholder=create?tr('设置本地口令，至少 10 个字符'):tr('输入收藏夹口令');
 again.placeholder=tr('再次输入口令');
 password.setAttribute('aria-label',password.placeholder);again.setAttribute('aria-label',again.placeholder);
 const status=el('p','muted');status.setAttribute('role','alert');
 if(create)modal(tr('启用本机加密收藏'),english?'Only saved items and mood entries go into this collection. Use a separate long passphrase. It cannot be recovered.':'收藏和心情共用本机加密库。请设置独立的长口令并妥善保管，忘记后留灯无法找回。',password,again,status);
 else modal(tr('打开加密收藏'),autoStored
   ?syncLabel('解锁后将恢复自动同步。可在「设置 → 数据与备份」中关闭。','Unlocking resumes auto-sync. Turn it off in Settings → Data & backups.')
   :tr('口令只用于在这台设备上解锁。'),password,status);
 const go=button(create?tr('启用收藏'):tr('解锁'),async(value,cached,ticket)=>{
   if(!cached&&(!value||(create&&(Array.from(value).length<10||!value.trim()))))return status.textContent=tr('请填写完整的口令。');
   if(create&&value!==again.value)return status.textContent=tr('两次口令不一致。');
   const valid=()=>go.isConnected&&$('modal').open&&!veil.open;
   if(!valid())return;
   go.disabled=true;status.textContent=tr('正在本机处理…');
   try{
     let fresh;
     if(create){
       const salt=crypto.getRandomValues(new Uint8Array(16));
       const key=await backupKey(value,salt);
       fresh={key,salt,items:[]};
       const data=await sealWithKey([],key,salt);
       if(!valid())return;
       if(await nativeRequest('commit',data)!=='saved')throw Error('create failed');
     }else fresh=await readSealed(envelope,value,{cached});
     if(valid()&&ticket)await rememberPhrase(ticket,fresh.salt);
     if(!valid())return;
     shelf=fresh;resetIdleLock();
     const live=fresh.items.filter(r=>!r.expires||r.expires>Date.now());
     if(live.length!==fresh.items.length){
       try{await persistShelf(live)}catch{toast(english?'Expired items could not be cleared.':'过期内容清理失败。')}
     }
     await loadAuto(fresh);
     if(!valid()){if(shelf===fresh)closeShelf();return}
     password.value=again.value='';
     dismiss();refreshLibrary();
     if(then)then();else toast(create?tr('已启用本机加密收藏'):tr('已解锁'));
   }catch{
     password.value=again.value='';
     status.textContent=create?tr('未能启用收藏。请关闭此窗口后重试。'):tr('口令不匹配或文件无法打开，原收藏未被改动。');
     if(valid())password.focus();
   }finally{go.disabled=false}
 },'primary');
 bindPhrase('saved',password,go,create?null:()=>sealedParts(envelope).salt);
 bottom(button(tr('取消'),dismiss),go);
 password.focus();
}
click('lockShelf',()=>{closeShelf();if(!shelf)toast(tr('收藏已锁上。当前对话和草稿仍在。'))});

// Check the deadline on resume too, as WebViews can suspend timers.

let idleTask,idleDeadline=0;
function resetIdleLock(){
 if(!shelf)return;
 const idleLimit=lockMinutes*60000;
 idleDeadline=Date.now()+idleLimit;
 clearTimeout(idleTask);
 idleTask=setTimeout(checkIdleLock,idleLimit);
}
function checkIdleLock(){
 if(!shelf)return;
 clearTimeout(idleTask);
 const remaining=idleDeadline-Date.now();
 if(remaining>0){idleTask=setTimeout(checkIdleLock,remaining);return}
 // Preserve unfinished edits and let an in-flight commit finish.
 if(shelfBusy||$('moodNote')||(!activeCloud&&$('content').querySelector('textarea,input[type=text]'))){
   if(!veil.open)conceal();
   idleTask=setTimeout(checkIdleLock,1000);
   return;
 }
 closeShelf();
 toast(english?'Saved items locked after inactivity.':'闲置超时，收藏和心情已锁上。');
}
for(const event of ['pointerdown','keydown','input','wheel','touchmove']){
 document.addEventListener(event,()=>{
   if(!shelf)return;
   if(Date.now()>=idleDeadline)checkIdleLock();
   if(shelf)resetIdleLock();
 },{capture:true,passive:true});
}
document.addEventListener('visibilitychange',checkIdleLock);
window.addEventListener('focus',checkIdleLock);
