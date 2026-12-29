// Fictional, in-memory WebDAV service shared by the two offline UI suites.
const vm=require('node:vm');
const {readFileSync}=require('node:fs'),{join}=require('node:path'),{webcrypto:crypto}=require('node:crypto');
const read=file=>readFileSync(join(__dirname,'../src',file+'.js'),'utf8');
const {seal,unseal,readSealed,sealWithKey}=vm.runInNewContext(['models/mood','models/collection','services/backup'].map(read).join('\n')+
 '\n({seal,unseal,readSealed,sealWithKey})',{crypto,TextEncoder,TextDecoder,Uint8Array,atob,btoa});
const login='room-fixture',password='app-password-only',syncPass='sync-fixture-secret';
const firstPass='mac-private-fixture',secondPass='phone-other-fixture';
const day='2026-04-23',mood={kind:'心情',text:day+' · 安心\n虚构心情',time:300,tag:'初始'};
const edit={...mood,text:day+' · 平常\n不同内容',tag:'更新'};
const trash={kind:'你',text:'回收站不可上传',time:30,expires:9000000000000};
const note={kind:'日历补记',time:51,text:day+'\n虚构的日历补记',archived:true};
const letter={kind:'未寄信',time:60,text:'给 ABC\n\n模拟信件',addr:3,pinned:true};
const item=n=>({kind:'你',text:'选择项 '+n,time:600+n});
const mock=String.raw`
window.peer={box:'',tag:'"v1"',read:0,writes:0,cancelled:0,invalid:false,attempts:0};
window.exchange=p=>{
  peer.attempts++;
  if(p.url!=='https://dav.example.invalid/demo/Liudeng-Sync.liudeng'||
     atob(p.auth)!=='room-fixture:app-password-only'||Object.values(p).some(s=>s.includes('sync-fixture-secret')))peer.invalid=true;
  if(peer.error)return {status:peer.error};
  if(!p.box){
    peer.read++;
    if(p.match&&p.match===peer.tag&&peer.box){peer.hits=(peer.hits||0)+1;return {status:304}}
    return peer.box?{status:200,tag:peer.tag,box:peer.box}:{status:404};
  }
  if(p.match!==(peer.box?peer.tag:'*'))return {status:412};
  if(!p.box||JSON.parse(p.box).format!=='liudeng-1'||/回收站|虚构|模拟|fixture|app-password/.test(p.box))peer.invalid=true;
  peer.writes++;peer.box=p.box;peer.tag='"next'+peer.writes+'"';return {status:peer.writes>1?204:201};
};
window.mockShelf='';window.mockProfile='';
window.webkit={messageHandlers:{
 ldShelf:{postMessage:async p=>{
   if(p.action==='autoRead')return mockProfile;
   if(p.action==='autoWrite'){if(peer.profileFail)throw Error('fixture');mockProfile=p.box;return 'saved'}
   if(p.action==='autoClear'){if(peer.clearFail)throw Error('fixture');mockProfile='';return 'saved'}
   if(p.action==='autoCurrent')return peer.stale?'changed':'current';
   if(p.action==='read')return mockShelf;
   if(p.action==='current')return peer.stale?'changed':'current';
   if(p.action==='commit'){if(peer.localFail)throw Error('failed');mockShelf=p.box}
   return 'saved';
 }},
 ldSync:{postMessage:async p=>{
    if(!p.url){peer.cancelled++;return 'cancelled'}
    if(peer.wait)return new Promise(resolve=>peer.release=()=>resolve(exchange(p)));
    return exchange(p)
 }}
}};
window.RoomHost={night:()=>false,accent:()=>'',protectedRoom:()=>false,fullscreen(){},
 startCloud(id,url,auth,match,box){
   peer.complete=()=>{
     peer.reply=JSON.stringify(exchange({url,auth,match,box}));
     window.roomCloudDone?.('stale-token');window.roomCloudDone?.(id);
   };
   if(!peer.wait)setTimeout(peer.complete,2);
 },takeCloud(){return peer.reply},cancelCloud(){peer.cancelled++}
};
window.fetch=async(url,o)=>{
 const match=o.headers['If-None-Match']||o.headers['If-Match']||'';
 if(o.credentials!=='omit'||o.redirect!=='error'||o.cache!=='no-store'||
    o.referrerPolicy!=='no-referrer'||o.method!==(o.body?'PUT':'GET'))peer.invalid=true;
 const r=exchange({url,auth:o.headers.Authorization.slice(6),match,box:o.body||''});
 return new Response(r.box||null,{status:r.status,headers:r.tag?{ETag:r.tag}:{}});
};`;
async function revise(box,replace){
 const {items,key,salt}=await readSealed(box,syncPass);
 return sealWithKey(replace(items),key,salt);
}
module.exports={seal,unseal,revise,login,password,syncPass,firstPass,secondPass,mood,edit,trash,note,letter,item,mock};
