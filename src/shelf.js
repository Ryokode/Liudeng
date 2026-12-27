// The Mac page uses a file in the app container. WKWebView has an ephemeral
// data store. Only encrypted envelopes go through this tightly scoped bridge.
let shelf=null,shelfBusy=false,opening=false;
async function nativeRequest(action,box=''){
 if(windows||android)return windowsShelf(action,box);
 const host=globalThis.webkit?.messageHandlers?.ldShelf;
 if(!native||!host||!['read','commit','export','draftRead','draftWrite'].includes(action))throw Error('no storage bridge');
 return host.postMessage({action,box});
}
async function persistShelf(items){
 if(shelfBusy||!shelf)throw Error('not unlocked');
 shelfBusy=true;
 try{
   const current=shelf,blob=await sealWithKey(items,current.key,current.salt);
   if(shelf!==current)throw Error('relocked');
   const ok=await nativeRequest('commit',blob);
   if(ok!=='saved')throw Error('not saved');
   current.items=items;
 }finally{shelfBusy=false}
}
function closeShelf(){
 if(!native)return;
 if(shelfBusy){toast(tr('正在保存，请稍后再锁上'));return}
 forgetRemoval();shelf=null;
 $('query').value='';$('kindFilter').value='';$('dayFilter').value='';
 if($('modal').open)dismiss();
 renderKeeps();
}
async function unlockShelf(then){
 if(!native||opening||shelfBusy)return;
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
 if(create)modal(tr('启用本机加密收藏'),tr('只有确认收藏的文字才会写入。请选一个独立的长口令。留灯不会保存口令，遗忘后无法找回。'),password,again,status);
 else modal(tr('打开加密收藏'),tr('口令只用于在这台设备上解锁。'),password,status);
 const go=button(create?tr('启用收藏'):tr('解锁'),async()=>{
   if(!password.value||(create&&(Array.from(password.value).length<10||!password.value.trim())))return status.textContent=tr('请填写完整的口令。');
   if(create&&password.value!==again.value)return status.textContent=tr('两次口令不一致。');
   const valid=()=>go.isConnected&&$('modal').open&&!veil.open;
   if(!valid())return;
   go.disabled=true;status.textContent=tr('正在本机处理…');
   try{
     let fresh;
     if(create){
       const salt=crypto.getRandomValues(new Uint8Array(16));
       const key=await backupKey(password.value,salt);
       fresh={key,salt,items:[]};
       const data=await sealWithKey([],key,salt);
       if(!valid())return;
       if(await nativeRequest('commit',data)!=='saved')throw Error('create failed');
     }else fresh=await readSealed(envelope,password.value);
     if(!valid())return;
     shelf=fresh;
     password.value=again.value='';
     dismiss();renderKeeps();
     if(then)then();else toast(create?tr('已启用本机加密收藏'):tr('已解锁'));
   }catch{
     password.value=again.value='';
     status.textContent=create?tr('未能启用收藏。请关闭此窗口后重试。'):tr('口令不匹配或文件无法打开，原收藏未被改动。');
     if(valid())password.focus();
   }finally{go.disabled=false}
 },'primary');
 bottom(button(tr('取消'),dismiss),go);
 password.focus();
}
click('lockShelf',()=>{closeShelf();if(!shelf)toast(tr('收藏已锁上。当前对话和草稿仍在。'))});
if(macHost){
 // The host may hide this view and ask whether closing needs confirmation.
 // Do not expose drafts, keys or transcript text through the lifecycle API.
 const control=Object.freeze({
  blur(){mute();document.body.classList.add('sleeping');if(autoCover)conceal()},
  wake(){document.body.classList.remove('sleeping')},
  curtain(){conceal()},
  quitState(){
    if(shelfBusy||draftBusy)return 'busy';
    return msg.value.trim()||letter.value.trim()||to.value.trim()||log.some(x=>x.type==='user')?'draft':'empty';
  }
 });
 Object.defineProperty(globalThis,'ldWindow',{value:control});
}

