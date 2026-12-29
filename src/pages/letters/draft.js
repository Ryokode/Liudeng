// Single encrypted slot, separate from exports. Never initialize it on page load.
const draftKey='liudeng.draft.1.'+document.documentElement.dataset.host;
let draftBusy=false,draftTimer=null;
function draftLabel(){
 $('draft').textContent=tr(!draftSession?'加密草稿':draftSession.clearing?'正在清除…':
   draftBusy||draftTimer!==null?'待加密…':'已加密暂存');
}
function stopDraft({flush=false}={}){
 // Leaving the page must not cancel the final snapshot or a confirmed clear.
 if(flush)flushDraft();
 else if(draftSession&&!draftSession.clearing)draftSession.cancelled=true;
 clearTimeout(draftTimer);draftTimer=null;draftSession=null;draftLabel();
}
function queueDraft(){
 if(!draftSession||draftSession.clearing)return;
 clearTimeout(draftTimer);draftTimer=setTimeout(flushDraft,550);draftLabel();
}
function flushDraft(){
 if(draftTimer!==null)writeDraft(false);
}
async function writeDraft(clear,ticket=null){
 const session=draftSession;
 if(!session||session.clearing)return;
 clearTimeout(draftTimer);draftTimer=null;
 session.clearing=clear;
 // Seal before the page can erase its fields. Keep only the newest pending
 // snapshot, and let a single writer advance the storage revision in order.
 const records=clear?[]:[{kind:letterType,text:'>'+letter.value,time:Date.now()},{kind:'to',text:'>'+to.value,time:Date.now()}];
 session.pending=sealWithKey(records,session.key,session.salt).catch(()=>null);
 if(draftBusy){draftLabel();return}
 draftBusy=true;draftLabel();
 try{
   while(session.pending){
     const pending=session.pending;session.pending=null;
     const box=await pending;
     if(session.cancelled)return;
     if(session.pending)continue;
     if(!box)throw Error('encryption');
     if(macHost){
       if(await nativeRequest('draftWrite',box)!=='saved')throw Error('write');
       session.raw=box;
       if(ticket&&session===draftSession){await rememberPhrase(ticket,session.salt);ticket=null}
       continue;
     }
     const commit=()=>{
       if(session.cancelled||session.pending)return;
       if((localStorage.getItem(draftKey)||'')!==session.raw)throw Error();
       localStorage.setItem(draftKey,box);session.raw=box;
     };
     if(navigator.locks)await navigator.locks.request(draftKey,commit);else commit();
   }
   if(session!==draftSession)return;
   if(session.clearing){stopDraft();toast(tr('已清除加密副本，信纸保留'))}
 }catch{
   if(session===draftSession)stopDraft();
   toast(tr(session.clearing?'清除失败，请重新解锁并检查加密副本。':'暂存失败，已停止。请检查存储空间或其他窗口。'));
 }finally{draftBusy=false;draftLabel()}
}
click('draft',async()=>{
 if(draftBusy&&(!draftSession||draftSession.clearing))return toast(tr('正在写入，请稍后再试'));
 if(draftSession){
   const session=draftSession;
   modal(tr('加密草稿'),tr('暂停会保留上次写入的副本。清除副本不会清空信纸。'));
   bottom(button(tr('暂停暂存'),()=>{dismiss();stopDraft()}),button(tr('清除加密副本'),()=>confirmAction(tr('删除加密草稿？'),tr('当前信纸保留。删除无法撤销。'),tr('删除'),()=>{
     if(session!==draftSession)return toast(tr('清除失败，请重新解锁并检查加密副本。'));
     writeDraft(true);
   },true),'primary danger'));
   return;
 }
 let raw;
 try{raw=macHost?await nativeRequest('draftRead'):localStorage.getItem(draftKey)||''}
 catch{return toast(tr('无法读取草稿，未覆盖原内容'))}
 const pass=field(tr('草稿口令，至少 10 个字符'),'password'),again=field(tr('再次输入口令'),'password'),hint=el('p','muted');
 modal(raw?tr('解锁加密草稿'):tr('开启加密暂存'),tr('清除副本后保留口令。仅暂存这一封信，编辑会覆盖上一版。退出后需重新解锁。独立口令无法找回，草稿不随收藏备份。'),pass,...(raw?[]:[again]),hint);
 const go=button(raw?tr('解锁'):tr('开始暂存'),async(value,cached,ticket)=>{
   if(!cached&&(value.length<10||(!raw&&value!==again.value)))return hint.textContent=tr('请检查口令长度和两次输入。');
   go.disabled=true;
   try{
     const salt=crypto.getRandomValues(new Uint8Array(16));
     const session=raw?await readSealed(raw,value,{cached}):{key:await backupKey(value,salt),salt,items:[]};
     if(!go.isConnected||veil.open)return;
     const [body,name]=session.items;
     if(body&&(!['self','them','reach'].includes(body.kind)||!body.text.startsWith('>')||!name?.text.startsWith('>')||body.text.length>9001||name.text.length>65))throw Error();
     pass.value=again.value='';
     if(raw&&ticket)await rememberPhrase(ticket,session.salt);
     if(!go.isConnected||veil.open)return;
     const start=restore=>{
       dismiss();
       if(restore)replaceLetter(name.text.slice(1),body.text.slice(1),body.kind);
       draftSession={key:session.key,salt:session.salt,raw};writeDraft(false,raw?null:ticket);
     };
     if(!body)return start(false);
     modal(tr('恢复这封信？'),el('p','copy',name.text.slice(1)+'\n'+body.text.slice(1)),tr('恢复会替换当前信纸，并继续加密暂存。'));
     bottom(button(tr('取消'),dismiss),button(tr('清除副本'),()=>confirmAction(tr('删除加密草稿？'),tr('操作无法撤销。当前信纸保留。'),tr('删除'),()=>{
       draftSession={key:session.key,salt:session.salt,raw};writeDraft(true);
     },true)),button(tr('替换并恢复'),()=>start(true),'primary'));
   }catch{hint.textContent=tr('请检查口令、草稿文件和浏览器加密支持。')}
   finally{go.disabled=false}
 },'primary');
 bindPhrase('letter',pass,go,raw?()=>sealedParts(raw).salt:null);
 bottom(button(tr('取消'),dismiss),go);
});
