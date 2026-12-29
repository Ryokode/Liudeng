// Browser integration with two isolated client profiles and a synthetic
// WebDAV peer. The browser harness blocks all external network traffic.
const run=require('./browser.cjs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {readFileSync}=require('node:fs'),{join}=require('node:path'),{webcrypto:crypto}=require('node:crypto');
const read=file=>readFileSync(join(__dirname,'../src',file+'.js'),'utf8');
const {seal,unseal}=vm.runInNewContext(['models/mood','models/collection','services/backup'].map(read).join('\n')+
 '\n({seal,unseal})',{crypto,TextEncoder,TextDecoder,Uint8Array,atob,btoa});
const login='room-fixture',password='app-password-only',syncPass='sync-fixture-secret';
const firstPass='mac-private-fixture',secondPass='phone-other-fixture';
const day='2026-04-23',mood={kind:'心情',text:day+' · 安心\n虚构心情',time:300,tag:'初始'};
const edit={...mood,text:day+' · 平常\n不同内容',tag:'更新'};
const trash={kind:'你',text:'回收站不可上传',time:30,expires:9000000000000};
const note={kind:'日历补记',time:51,text:day+'\n虚构的日历补记',archived:true};
const letter={kind:'未寄信',time:60,text:'给 ABC\n\n模拟信件',addr:3,pinned:true};
const item=n=>({kind:'你',text:'选择项 '+n,time:600+n});
const mock=String.raw`
window.peer={box:'',tag:'"v1"',read:0,writes:0,cancelled:0,invalid:false};
window.exchange=p=>{
  if(p.url!=='https://dav.example.invalid/demo/Liudeng-Sync.liudeng'||
     atob(p.auth)!=='room-fixture:app-password-only'||Object.values(p).some(s=>s.includes('sync-fixture-secret')))peer.invalid=true;
  if(peer.error)return {status:peer.error};
  if(!p.match){
    peer.read++;
    return peer.box?{status:200,tag:peer.tag,box:peer.box}:{status:404};
  }
  if(p.match!==(peer.box?peer.tag:'*'))return {status:412};
  if(!p.box||JSON.parse(p.box).format!=='liudeng-1'||/回收站|虚构|模拟|fixture|app-password/.test(p.box))peer.invalid=true;
  peer.writes++;peer.box=p.box;peer.tag='"next'+peer.writes+'"';return {status:peer.writes>1?204:201};
};
window.mockShelf='';
window.webkit={messageHandlers:{
 ldShelf:{postMessage:async p=>{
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
    o.referrerPolicy!=='no-referrer'||o.method!==(match?'PUT':'GET'))peer.invalid=true;
 const r=exchange({url,auth:o.headers.Authorization.slice(6),match,box:o.body||''});
 return new Response(r.box||null,{status:r.status,headers:r.tag?{ETag:r.tag}:{}});
};`;
run(async({call,ev,load,openCollection,resize,wait,waitFor,fit})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:mock});
 const tap=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const ok=()=>tap('#modalActions .primary');
 const field=(id,s)=>ev('document.getElementById('+JSON.stringify(id)+').value='+JSON.stringify(s)+';true');
 const see=q=>waitFor('!!document.querySelector('+JSON.stringify(q)+')');
 const connect=async()=>{
   await tap('#cloudSync');await tap('#content [data-value=other]');
   await field('davURL','https://dav.example.invalid/demo/');await field('davAccount',login);
   await field('davPassword',password);
 };
 const unlock=async()=>{
   await see('#davKey');await field('davKey',syncPass);
   if(await ev('!!document.querySelector("#davAgain")'))await field('davAgain',syncPass);
   await ok();await see('.syncSummary');
 };
 const noLeak=async()=>{
   assert.equal(await ev('peer.invalid'),false);
   assert.ok(await ev('!/fixture|app-password|虚构|回收站不可上传/.test(JSON.stringify(localStorage))'));
 };
 // Mac creates the first file. Cancel and retry, then test selective send.
 await load('out/client/mac.html');
 const local=await seal([mood,note,letter,trash,...Array.from({length:8},(_,i)=>item(i))],firstPass);
 await ev('mockShelf='+JSON.stringify(local)+';true');await openCollection(firstPass);await tap('#settings');
 assert.equal(await ev('peer.read'),0);
 await connect();await field('davURL','http://dav.example.invalid/dav/');await ok();
 assert.ok(await ev('syncStatus.textContent.includes("HTTPS")&&peer.read===0'));
 await tap('#x');await connect();await ok();await see('#davAgain');
 await field('davKey',password);await field('davAgain',password);await ok();
 assert.ok(await ev('syncStatus.textContent.includes("不同")&&peer.writes===0'));
 await unlock();await tap('#x');assert.equal(await ev('peer.writes'),0);
 await connect();await tap('#davRemember');await ok();await unlock();
 await tap('#content summary');await see('.syncList input');
 await tap('.syncList input');await tap('.syncSelection .between button:last-child');
 assert.ok(await ev('document.querySelector(".syncList").innerText.includes("选择项 7")&&syncSend.indeterminate'));
 await tap('.syncSelection .between button:first-child');await tap('.syncList input');
 await tap('.syncSelection .between button:last-child');await tap('.syncList label:last-child input');
 assert.equal(await ev('peer.writes'),0);
 await ok();await see('.syncOutcome');assert.equal(await ev('peer.writes'),1);await ok();
 const box=await ev('peer.box'),rows=await unseal(box,syncPass);
 assert.equal(rows.length,10);assert.ok(rows.every(x=>!x.expires&&x.text!==item(7).text));
 assert.equal(await ev('mockShelf'),local);await noLeak();
 await tap('#cloudSync');await see('#syncConfirm');await ev("peer.tag='\\\"outside\\\"'");await ok();
 await see('.syncOutcome');assert.equal(await ev('peer.writes'),1);await ok();
 await tap('#cloudSync');await see('#syncConfirm');await ev('peer.stale=true');await ok();
 await see('.syncOutcome');assert.equal(await ev('peer.writes'),1);await ok();
 await ev('peer.stale=false;peer.wait=true');await tap('#cloudSync');await waitFor('!!peer.release');
 await ev('ldWindow.blur();ldWindow.wake();peer.release();returnRoom.click()');await wait(80);
 assert.ok(await ev('!modal.open&&peer.cancelled===1&&peer.writes===1'));
 await tap('[data-page=keeps]');await tap('#lockShelf');await tap('#settings');
 assert.ok(await ev('!document.querySelector("#cloudForget")&&!document.querySelector("#content input")'));

 // Android opens that exact ciphertext with an independent local key.
 await resize(320,640);await load('out/client/android.html');
 const phone=await seal([edit,{...letter,pinned:false,tag:'手机标签'},item(90),{...item(1),expires:9000000000000}],secondPass);
 await ev('localStorage.setItem("liudeng.android.shelf.1",'+JSON.stringify(phone)+');peer.box='+JSON.stringify(box)+';true');
 await openCollection(secondPass);await tap('#settings');await connect();
 await fit();await tap('#davRemember');await ok();await see('#davKey');
 await field('davKey','wrong-passphrase');await ok();
 await waitFor('syncStatus.textContent.includes("不匹配")');
 assert.equal(await ev('peer.writes'),0);
 await unlock();await fit();
 assert.ok(await ev('content.innerText.includes("待核对 2 条")&&content.innerText.includes("跳过回收站 1 条")'));
 assert.equal(await ev('syncVersion.value'),'skip');
 for(let n=0;n<2;n++){
   const copy=await ev('!!syncVersion.querySelector("[value=both]")');
   await ev('syncVersion.value="'+(copy?'both':'here')+'";syncVersion.onchange()');
   if(n===0)await tap('.reviewNav button:last-child');
 }
 assert.ok(await ev('syncConfirm.innerText.includes("替换")&&peer.writes===0'));
 await ok();await see('.syncOutcome');await ok();await noLeak();
 const after=await unseal(await ev('localStorage.getItem("liudeng.android.shelf.1")'),secondPass);
 assert.equal(after.filter(r=>r.kind==='心情').length,2);
 assert.equal(after.filter(r=>r.expires).length,1);assert.ok(!after.some(r=>!r.expires&&r.text===item(1).text));
 assert.ok(after.some(r=>r.archived&&r.kind===note.kind));
 const updated=await ev('peer.box');
 const sent=await unseal(updated,syncPass);
 assert.ok(sent.some(r=>r.tag==='手机标签')&&sent.every(r=>!r.expires));
 await tap('#cloudSync');await see('.syncSummary');assert.equal(await ev('peer.writes'),1);
 assert.ok(await ev('!document.querySelector("#syncConfirm")'));
 await ok();await ev('peer.wait=true');await tap('#cloudSync');await ev('roomPause()');
 assert.ok(await ev('curtain.open&&!modal.open&&peer.cancelled===1'));await ev('returnRoom.click();peer.wait=false');
 await tap('#cloudForget');await tap('#language');await connect();await ok();await unlock();
 assert.ok(await ev('!/[一-龥]/.test(content.innerText)&&content.innerText.includes("No changes")'));
 await ok();
 // Portable clients are read-only without a strong ETag, including providers
 // that allow requests but do not expose the ETag through CORS.
 await resize(1100,760);await load('out/Windows/Liudeng.html');
 const portable=await seal([item(55)],firstPass);
 await ev('localStorage.setItem("liudeng.win.shelf.1",'+JSON.stringify(portable)+');peer.box='+JSON.stringify(updated)+';peer.tag="";true');
 await openCollection(firstPass);await tap('#settings');await connect();await ok();await unlock();
 assert.ok(await ev('content.innerText.includes("ETag")&&!document.querySelector("#syncSend")&&syncReceive.checked'));
 await ok();await see('.syncOutcome');await ok();await noLeak();
 assert.equal(await ev('peer.writes'),0);
 assert.equal((await unseal(await ev('localStorage.getItem("liudeng.win.shelf.1")'),firstPass)).length,sent.length+1);
 // A stale local revision is refused before a PUT. A storage failure after a
 // verified PUT must be identified separately from complete success.
 await load('out/client/mac.html');
 await ev('mockShelf='+JSON.stringify(await seal([item(92)],firstPass))+';peer.box='+JSON.stringify(box)+';peer.localFail=true;true');
 await openCollection(firstPass);await tap('#settings');await connect();await ok();await unlock();await ok();
 await see('.syncOutcome');assert.ok(await ev('peer.writes===1&&content.innerText.includes("本机未完成保存")'));
 assert.equal((await unseal(await ev('mockShelf'),firstPass)).length,1);await ok();
 // An idle lock must also close the account form. Its text input should
 // never extend the editing exception intended for unfinished writing.
 await connect();
 await ev('Date.now=()=>new Date().getTime()+3600000;dispatchEvent(new Event("focus"));true');
 assert.ok(await ev('!modal.open&&lockShelf.hidden&&!document.querySelector("#davPassword")'));
 console.log('OK WebDAV approval, Mac/Android data exchange, item selection, conflict handling, read-only mode, blur, lock and partial failure');
}).catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1});
