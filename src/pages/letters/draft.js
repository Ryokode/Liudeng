// Single encrypted slot, separate from exports. Never initialize it on page load.
const draftKey='liudeng.draft.1.'+document.documentElement.dataset.host;
let draftBusy=false,draftTimer;
function stopDraft(){
 clearTimeout(draftTimer);draftSession=null;$('draft').textContent=tr('加密草稿');
}
function queueDraft(){
 if(!draftSession)return;
 $('draft').textContent=tr('待加密…');
 clearTimeout(draftTimer);draftTimer=setTimeout(()=>writeDraft(false),550);
}
async function writeDraft(clear){
 const session=draftSession;if(!session)return;
 if(draftBusy){if(!clear)queueDraft();return}
 clearTimeout(draftTimer);draftTimer=null;draftBusy=true;
 const records=clear?[]:[{kind:letterType,text:'>'+letter.value,time:Date.now()},{kind:'to',text:'>'+to.value,time:Date.now()}];
 try{
   const box=await sealWithKey(records,session.key,session.salt);
   if(session!==draftSession)return;
   if(macHost)await nativeRequest('draftWrite',box);
   else{
     const commit=()=>{
       if((localStorage.getItem(draftKey)||'')!==session.raw)throw Error();
       localStorage.setItem(draftKey,box);
     };
     if(navigator.locks)await navigator.locks.request(draftKey,commit);else commit();
   }
   session.raw=box;
   if(session!==draftSession)return;
   if(clear){stopDraft();toast(tr('已清除加密副本，信纸保留'))}
   else if(records[0].text==='>'+letter.value&&records[1].text==='>'+to.value)$('draft').textContent=tr('已加密暂存');
 }catch{stopDraft();toast(tr('暂存失败，已停止。请检查存储空间或其他窗口。'))}
 finally{draftBusy=false}
}
click('draft',async()=>{
 if(draftBusy)return toast(tr('正在写入，请稍后再试'));
 if(draftSession){
   modal(tr('加密草稿'),tr('暂停会保留上次写入的副本。清除副本不会清空信纸。'));
   bottom(button(tr('暂停暂存'),()=>{dismiss();stopDraft()}),button(tr('清除加密副本'),()=>confirmAction(tr('删除加密草稿？'),tr('当前信纸保留。删除无法撤销。'),tr('删除'),()=>writeDraft(true),true),'primary danger'));
   return;
 }
 let raw;
 try{raw=macHost?await nativeRequest('draftRead'):localStorage.getItem(draftKey)||''}
 catch{return toast(tr('无法读取草稿，未覆盖原内容'))}
 const pass=field(tr('草稿口令，至少 10 个字符'),'password'),again=field(tr('再次输入口令'),'password'),hint=el('p','muted');
 modal(raw?tr('解锁加密草稿'):tr('开启加密暂存'),tr('清除副本后保留口令。仅暂存这一封信，编辑会覆盖上一版。退出后需重新解锁。独立口令无法找回，草稿不随收藏备份。'),pass,...(raw?[]:[again]),hint);
 const go=button(raw?tr('解锁'):tr('开始暂存'),async()=>{
   if(pass.value.length<10||(!raw&&pass.value!==again.value))return hint.textContent=tr('请检查口令长度和两次输入。');
   go.disabled=true;
   try{
     const salt=crypto.getRandomValues(new Uint8Array(16));
     const session=raw?await readSealed(raw,pass.value):{key:await backupKey(pass.value,salt),salt,items:[]};
     if(!go.isConnected)return;
     const [body,name]=session.items;
     if(body&&(!['self','them','reach'].includes(body.kind)||!body.text.startsWith('>')||!name?.text.startsWith('>')||body.text.length>9001||name.text.length>65))throw Error();
     const start=restore=>{
       dismiss();
       if(restore){letter.value=body.text.slice(1);to.value=name.text.slice(1);chooseLetter(body.kind);letterChanged()}
       draftSession={key:session.key,salt:session.salt,raw};writeDraft(false);
     };
     if(!body)return start(false);
     modal(tr('恢复这封信？'),el('p','copy',name.text.slice(1)+'\n'+body.text.slice(1)),tr('恢复会替换当前信纸，并继续加密暂存。'));
     bottom(button(tr('取消'),dismiss),button(tr('清除副本'),()=>confirmAction(tr('删除加密草稿？'),tr('操作无法撤销。当前信纸保留。'),tr('删除'),()=>{
       draftSession={key:session.key,salt:session.salt,raw};writeDraft(true);
     },true)),button(tr('替换并恢复'),()=>start(true),'primary'));
   }catch{hint.textContent=tr('请检查口令、草稿文件和浏览器加密支持。')}
   finally{go.disabled=false}
 },'primary');
 bottom(button(tr('取消'),dismiss),go);
});
