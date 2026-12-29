// The Mac page uses a file in the app container. WKWebView has an ephemeral
// data store. Only encrypted envelopes go through this tightly scoped bridge.
let shelf=null,shelfBusy=false,opening=false;
async function nativeRequest(action,box='',guard){
 if(windows||handheld)return browserShelf(action,box,guard);
 const host=globalThis.webkit?.messageHandlers?.ldShelf;
 if(!macHost||!host||!['read','current','commit','export','draftRead','draftWrite','noteRead','noteWrite',
   'autoRead','autoCurrent','autoWrite','autoClear'].includes(action))throw Error('no storage bridge');
 return host.postMessage({action,box});
}
async function persistShelf(items,guard){
 if(shelfBusy||!shelf)throw Error('not unlocked');
 shelfBusy=true;
 try{
   const current=shelf,blob=await sealWithKey(items,current.key,current.salt);
   if(shelf!==current)throw Error('relocked');
   if(guard)guard();
   const ok=await nativeRequest('commit',blob,guard);
   if(ok==='changed')throw Error('changed');
   if(ok!=='saved')throw Error('not saved');
   current.items=items;
 }finally{shelfBusy=false}
}
async function downloadBackup(data){
 if(ios)return window.webkit.messageHandlers.ldBackup.postMessage(data);
 if(android)return new Promise((resolve,reject)=>{
   window.roomSaved=status=>{
     delete window.roomSaved;
     if(status==='failed')reject(Error('export'));else resolve(status);
   };
   RoomHost.save(data);
 });
 if(macHost)return nativeRequest('export',data);
 const url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
 const link=el('a');link.href=url;link.download=tr('留灯-')+new Date().toISOString().slice(0,10)+'.liudeng';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return 'pending';
}
