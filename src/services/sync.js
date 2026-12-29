// The caller supplies an existing WebDAV directory. Only one fixed encrypted
// file is addressed. Neither a folder listing nor a DELETE is needed.
const syncFile='Liudeng-Sync.liudeng',davLimit=2700000;
function webDAVConfig(directory,username,secret){
 const raw=directory.trim(),user=username.trim();
 const controls=/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;
 if(!user||!secret.trim()||user.includes(':')||controls.test(user+secret)||
    user.length>256||secret.length>512)throw Error('login');
 try{
   if(!/^https:\/\/[^/]/i.test(raw)||/[\\?#\s]/.test(raw)||raw.split('/')[2].includes('@')||controls.test(raw))throw Error();
   const url=new URL(raw),decoded=decodeURIComponent(raw);
   if(url.protocol!=='https:'||url.username||url.password||!url.hostname||url.port==='0'||
      controls.test(decoded)||/[\\?#]/.test(decoded)||/%(?:2f|5c|25)/i.test(raw)||
      decoded.split('/').some(p=>p==='.'||p==='..')||decoded.includes(secret))throw Error();
   url.pathname=url.pathname.replace(/\/+$/,'')+'/'+syncFile;
   if(url.href.length>2048)throw Error();
   return {url:url.href,auth:to64(encoder.encode(user+':'+secret))};
 }catch{throw Error('address')}
}
// An update needs the strong validator returned by the file GET. A weak
// tag, Last-Modified, or a missing header never permits replacing a file.
function davTag(value){
 return typeof value==='string'&&/^"[\x21\x23-\x7e]{1,254}"$/.test(value)?value:'';
}
function createDAVClient(config,transport,signal){
 async function request(match='',box=''){
   if(signal.aborted)throw Error('cancel');
   // An empty body always means GET. An optional strong tag on a GET
   // validates the last completed check without downloading the file again.
   const probe=!!match&&!box;
   const task=new AbortController(),stop=()=>task.abort();
   signal.addEventListener('abort',stop,{once:true});
   const timer=setTimeout(stop,30000);
   let result;
   try{
     result=await transport({...config,match,box},task.signal);
   }catch{
     throw Error(signal.aborted?'cancel':box?'writeUnknown':task.signal.aborted?'timeout':'network');
   }finally{
     clearTimeout(timer);signal.removeEventListener('abort',stop);
   }
   if(signal.aborted)throw Error('cancel');
   if(task.signal.aborted)throw Error(box?'writeUnknown':'timeout');
   const status=Number(result?.status);
   if(status===304&&probe)return {unchanged:true};
   if([401,403].includes(status))throw Error('denied');
   if(status>=300&&status<400)throw Error('redirect');
   if(status===412||status===428)throw Error('remoteChanged');
   if(status===413)throw Error('oversize');
   if(status===409||status===405||(box&&status===404))throw Error('folder');
   if(status===429)throw Error('rate');
   if(status===507)throw Error('quota');
   if(box){
     if(![200,201,204].includes(status))throw Error('writeUnknown');
     return;
   }
   if(status===404)return {exists:false,box:'',tag:'*'};
   if(status!==200)throw Error('network');
   if(typeof result.box!=='string'||!result.box)throw Error('cloudFormat');
   if(result.box.length>davLimit)throw Error('oversize');
   try{sealedParts(result.box,true)}catch{throw Error('cloudFormat')}
   return {exists:true,box:result.box,tag:davTag(result.tag)};
 }
 async function apply(snapshot,data,guard){
   if(data&&!snapshot.tag)throw Error('readonly');
   if(data)sealedParts(data,true);
   // Check a second time even with If-Match, including on a receive-only run.
   await guard();
   const latest=await request();
   if(latest.box!==snapshot.box||latest.tag!==snapshot.tag)throw Error('remoteChanged');
   await guard();
   if(!data)return latest;
   await request(snapshot.tag,data);
   try{
     const verified=await request();
     if(verified.box!==data)throw Error('mismatch');
     return verified;
   }catch{throw Error('writeUnknown')}
 }
 return {read:tag=>request(davTag(tag)),apply};
}
