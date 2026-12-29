// Native transports avoid relying on a WebDAV server accepting cross-origin
// requests. The portable clients can use servers which explicitly allow them.
async function davTransport(params,signal){
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 if(macHost){
   const bridge=window.webkit.messageHandlers.ldSync;
   const cancel=()=>bridge.postMessage({id}).catch(()=>{});
   signal.addEventListener('abort',cancel,{once:true});
   try{return await bridge.postMessage({id,...params})}
   finally{signal.removeEventListener('abort',cancel)}
 }
 const {url,auth,match,box}=params;
 if(android){
   return new Promise((resolve,reject)=>{
     const finish=()=>{
       signal.removeEventListener('abort',cancel);
       if(window.roomCloudDone===done)delete window.roomCloudDone;
     };
     const cancel=()=>{finish();reject(Error('cancel'));RoomHost.cancelCloud(id)};
     const done=token=>{
       if(token!==id)return;
       finish();
       try{resolve(JSON.parse(RoomHost.takeCloud(id)))}catch{reject(Error('network'))}
     };
     window.roomCloudDone=done;
     signal.addEventListener('abort',cancel,{once:true});
     try{RoomHost.startCloud(id,url,auth,match,box)}
     catch{finish();reject(Error('unavailable'))}
   });
 }
 const headers={Authorization:'Basic '+auth,'Cache-Control':'no-store'};
 if(box){
   headers[match==='*'?'If-None-Match':'If-Match']=match;
   headers['Content-Type']='application/octet-stream';
 }else if(match)headers['If-None-Match']=match;
 const reply=await fetch(url,{method:box?'PUT':'GET',body:box||undefined,
   headers,signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'});
 const status=reply.status;
 if(box||status!==200){await reply.body?.cancel();return {status}}
 const reader=reply.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let size=0,data='';
 if(Number(reply.headers.get('Content-Length'))>davLimit){await reader.cancel();return {status:413}}
 for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.length;
   if(size>davLimit){await reader.cancel();return {status:413}}
   data+=decoder.decode(value,{stream:true});
 }
 return {status,box:data+decoder.decode(),tag:reply.headers.get('ETag')};
}
