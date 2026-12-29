// The HTTP adapter is replaced with an in-memory peer. Real Web Crypto and
// collection validation still run, including the file exchanged across devices.
const assert=require('node:assert/strict'),vm=require('node:vm');
const path=require('node:path'),fs=require('node:fs'),{webcrypto:crypto}=require('node:crypto');
const src=['models/mood','models/collection','models/sync','services/backup','services/sync','services/autoprofile'];
const code=src.map(file=>fs.readFileSync(path.join(__dirname,'../src/'+file+'.js'),'utf8')).join('\n');
const api=vm.runInNewContext(code+'\n({planSync,webDAVConfig,createDAVClient,davTag,seal,readSealed,backupKey,prepareAuto,sealAuto,openAuto,syncBaseline,automaticSelection})',
 {crypto,URL,TextEncoder,TextDecoder,AbortController,Uint8Array,atob,btoa,setTimeout,clearTimeout});
const {planSync,webDAVConfig,createDAVClient,davTag,seal,readSealed}=api;
const day='2026-10-13',row=(text,time=1)=>({text,time,kind:'你'});
const a=row('A'),b=row('B',2),trash={...row('hidden',3),expires:1900000000000};
const mood={text:day+' · 安心\nFirst',kind:'心情',time:44,tag:'one'};
const other={...mood,text:day+' · 开心\nEdit',tag:'two'};
const note={kind:'日历补记',time:55,text:day+'\nnote'};
const letter={kind:'未寄信',time:60,text:'给 ABC\n\n内容',addr:3};
const pass='fixture-cloud-phrase',secret='fixture-app-password',user='test-account';
const server='https://dav.example.invalid/dav';
const target=webDAVConfig(server,user,secret);
async function checkQueue(){
 let now=1000000,online=true,timer=null,run=0,status,fail='',hold;
 const create=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/services/autoqueue.js'),'utf8')+'\ncreateAutoQueue',{
   Date:{now:()=>now},AbortController,
   setTimeout(fn,delay){assert.equal(timer,null);return timer={fn,delay}},
   clearTimeout(id){if(timer===id)timer=null}
 });
 function fire(){
   const {fn,delay}=timer;timer=null;now+=delay;
   return fn();
 }
 const options={eligible:()=>online,report:s=>status=s,execute:async signal=>{
   run++;
   if(fail==='hold')await new Promise(resolve=>{hold={signal,resolve}});
   else if(fail)throw Error(fail);
   return 0;
 }};
 const q=create(options);
 assert.equal(timer.delay,1500);
 online=false;q.wake();assert.equal(timer,null);
 online=true;q.wake(true);await fire();
 assert.equal(timer.delay,120000);
 q.edited();now+=3200;q.edited();assert.equal(timer.delay,4000);
 fail='hold';const running=fire();
 q.wake(true);assert.equal(timer,null);
 q.edited();assert.ok(hold.signal.aborted);assert.equal(timer,null);
 hold.resolve();await running;
 assert.equal(timer.delay,4000);assert.equal(run,2);
 fail='network';
 for(const delay of [30000,120000,300000]){
   await fire();assert.equal(status,'retry');
   q.wake(true);q.edited();assert.equal(timer.delay,delay);
 }
 await fire();assert.equal(status,'stopped');assert.equal(timer,null);
 q.edited();q.wake();assert.equal(timer,null);
 for(const reason of ['denied','writeUnknown','missing','profile','readonly']){
   fail=reason;const next=create(options);await fire();next.wake(true);
   assert.equal(status,'stopped');assert.equal(timer,null);
 }
 fail='hold';const last=create({...options,justChecked:true});
 assert.equal(timer.delay,120000);
 const pending=fire();last.stop();hold.resolve();await pending;
 assert.equal(timer,null);assert.ok(hold.signal.aborted);
}
async function checkAuto(local,cloud){
 const baseline=api.syncBaseline(local,cloud);
 const next=planSync([...local.filter(r=>r!==trash),row('added here',78),row('ambiguous',80)],
   [...cloud,row('remote addition',79),row('same timestamp',80)]);
 const selection=api.automaticSelection(next,baseline);
 const automatic=next.resolve(selection);
 assert.equal(automatic.incoming,1);assert.equal(automatic.outgoing,1);
 assert.equal(automatic.pushed+automatic.pulled,0);
 assert.equal(selection.pending,next.uploads.length+next.downloads.length+next.conflicts.length-2);
 assert.ok(automatic.remote.some(r=>r.time===78)&&automatic.local.some(r=>r.time===79));
 assert.ok(!automatic.remote.some(r=>r.time===1)&&!automatic.local.some(r=>r.time===3));
 assert.equal(planSync([a],[]).resolve(api.automaticSelection(planSync([a],[]),[1])).outgoing,0);
 const absent=api.syncBaseline([],[],api.syncBaseline([],[a]));
 const restoredFromStale=planSync([],[a]);
 assert.equal(restoredFromStale.resolve(api.automaticSelection(restoredFromStale,absent)).incoming,0);
 const history=api.syncBaseline([a],[],Array.from({length:4000},(_,i)=>i+2));
 assert.equal(history.length,4000);assert.equal(history[0],1);
 assert.equal(history[1],3);assert.equal(history.at(-1),4001);
 const collision=planSync([a,mood,trash],[a,other,row('ambiguous common',a.time),row('ambiguous edit',mood.time),row('ambiguous trash',trash.time)]);
 assert.equal(collision.resolve(api.automaticSelection(collision,[])).incoming,0);
 const saved=await readSealed(await seal(local,'fixture local password'),'fixture local password');
 const remoteFile=await seal(cloud,pass);
 const cloudKey=(await readSealed(remoteFile,pass)).salt;
 const link=await api.prepareAuto(saved.key,target,pass,cloudKey);
 assert.equal(link.keys.key.extractable,false);
 const encrypted=await api.sealAuto(saved.key,link,baseline);
 assert.equal(JSON.parse(encrypted).format,'liudeng-auto-1');
 for(const word of [target.url,target.auth,pass,secret,user,'fixture',JSON.stringify(baseline)])assert.ok(!encrypted.includes(word));
 const restored=await api.openAuto(saved.key,encrypted);
 assert.deepEqual(restored.config,target);assert.deepEqual(restored.seen,baseline);
 assert.equal(restored.keys.key.extractable,false);
 assert.equal((await readSealed(remoteFile,null,{strict:true,cached:restored.keys})).items.length,cloud.length);
 await assert.rejects(api.openAuto(link.keys.key,encrypted));
 await assert.rejects(api.openAuto(saved.key,remoteFile));
 await assert.rejects(readSealed(encrypted,pass));
 const edited=JSON.parse(encrypted);
 edited.data=(edited.data[0]==='A'?'B':'A')+edited.data.slice(1);
 await assert.rejects(api.openAuto(saved.key,JSON.stringify(edited)));
 const times=Array.from({length:4000},(_,i)=>8000000000000+i);
 const bigProfile=await api.sealAuto(saved.key,link,times);
 assert.equal((await api.openAuto(saved.key,bigProfile)).seen.length,4000);
 await assert.rejects(api.openAuto(saved.key,await api.sealAuto(saved.key,link,[-5])));
 await assert.rejects(api.openAuto(saved.key,await api.sealAuto(saved.key,{...link,config:{...target,url:'http://example.invalid/Liudeng-Sync.liudeng'}},[])));
}
async function test(){
 await checkQueue();
 assert.equal(target.url,server+'/Liudeng-Sync.liudeng');
 assert.equal(atob(target.auth),user+':'+secret);
 assert.equal(webDAVConfig(server+'/我的目录/',user,secret).url,server+'/'+encodeURIComponent('我的目录')+'/Liudeng-Sync.liudeng');
 for(const invalid of ['http://example.invalid','https://user:pass@example.invalid','https://@example.invalid',
   server+'/../other',server+'/%2e.',server+'/bad%2fpath',server+'?token=demo',server+'#test',
   server+'/:'+secret,server+'/%0a','https://example.invalid\\path',server+'/%252e%252e']){
   assert.throws(()=>webDAVConfig(invalid,user,secret),/address/);
 }
 for(const invalid of ['',':','demo:demo','demo\nx'])assert.throws(()=>webDAVConfig(server,invalid,secret),/login/);
 assert.throws(()=>webDAVConfig(server,user,' '),/login/);
 for(const tag of ['','*','W/"v1"','"bad"\nBad: yes','"a","b"','"'+'a'.repeat(255)+'"'])assert.equal(davTag(tag),'');
 assert.equal(davTag('"a1"'),'"a1"');
 const local=[a,{...b,archived:true},mood,trash,note,letter];
 const cloud=[row('new',17),other,{...b,pinned:true},{...letter,text:'To ABC\n\n内容',time:111},row('hidden',3)];
 await checkAuto(local,cloud);
 const plan=planSync(local,cloud);
 assert.equal(plan.common,1);assert.equal(plan.skipped,1);
 assert.equal(plan.conflicts.length,2);
 assert.equal(plan.uploads.length,2);assert.equal(plan.downloads.length,1);
 const safe=plan.resolve();
 assert.equal(safe.local.length,7);assert.equal(safe.remote.length,7);
 assert.ok(safe.local.some(x=>x.expires)&&safe.remote.every(x=>!x.expires));
 assert.ok(safe.local.some(x=>x.archived)&&safe.remote.some(x=>x.pinned));
 assert.equal(safe.pushed+safe.pulled,0);
 const choices=plan.conflicts.map(c=>c.canCopy?'both':'there');
 const both=plan.resolve({choices});
 assert.equal(both.pulled,1);assert.equal(both.pushed,0);
 assert.equal(both.local.filter(x=>x.kind==='心情').length,2);
 assert.equal(both.remote.filter(x=>x.kind==='心情').length,2);
 const stable=planSync(both.local,both.remote);
 assert.equal(stable.downloads.length+stable.uploads.length+stable.conflicts.length,0);
 assert.equal(plan.resolve({receive:false,send:new Set([0])}).outgoing,1);
 assert.equal(plan.resolve({receive:new Set(),send:false}).incoming,0);
 assert.equal(planSync([note],[{...note,text:day+'\nrevised'}]).conflicts.length,1);
 assert.equal(planSync([mood],[other]).resolve({choices:['here']}).remote[0].text,mood.text);
 assert.equal(planSync([mood],[other]).resolve({choices:['there']}).local[0].text,other.text);
 assert.throws(()=>planSync([a],[{...a,tag:'x'}]).resolve({choices:['both']}),/ambiguous/);
 assert.throws(()=>planSync([a],[trash]),/cloudFormat/);
 const full=Array.from({length:2000},(_,i)=>row('item '+i,i));
 assert.throws(()=>planSync(full,[a]).resolve(),/length/);
 assert.equal(planSync(full,[a]).resolve({receive:false,send:false}).local.length,2000);
 const large=Array.from({length:1000},(_,i)=>row('x'.repeat(900)+i,i));
 assert.throws(()=>planSync(large,large.map(r=>({...r,text:'other'+r.text}))).resolve(),/capacity/);
 const dense=full.map(row=>({...row,text:row.text+'z'.repeat(849)}));
 const padded=1800000-Buffer.byteLength(JSON.stringify(dense));
 assert.ok(padded>=0);
 for(let i=0;i<padded;i++)dense[i%dense.length].text+='z';
 const maximum=await seal(dense,pass);
 assert.ok(maximum.length>2400000&&maximum.length<2700000);
 const maxRows=(await readSealed(maximum,pass,{strict:true})).items;
 assert.equal(maxRows.length,2000);
 assert.equal(Buffer.byteLength(JSON.stringify(maxRows)),1800000);
 assert.equal(planSync(dense,maxRows).common,2000);

 let box='',version=0,writes=0,mode='';
 const peer=async p=>{
   assert.equal(p.url,target.url);assert.equal(p.auth,target.auth);
   if(!p.box){
     if(p.match==='"v'+version+'"'&&box)return {status:304};
     return box?{status:200,box,tag:'"v'+version+'"'}:{status:404};
   }
   if(mode==='race')return {status:412};
   assert.ok(p.box&&!p.box.includes(pass)&&!p.box.includes(secret)&&!p.box.includes('First'));
   if(p.match!==(box?'"v'+version+'"':'*'))return {status:412};
   writes++;version++;box=mode==='lost'?'unverified':p.box;
   return {status:version===1?201:204};
 };
 const connect=(transport=peer,controller=new AbortController())=>createDAVClient(target,transport,controller.signal);
 const mac=connect(),phone=connect(),guard=()=>{};
 const encrypted=await seal([mood,a],pass),initial=await mac.read();
 assert.equal(writes,0);assert.equal(initial.exists,false);
 await mac.apply(initial,encrypted,guard);
 assert.equal(writes,1);
 await assert.rejects(phone.apply(initial,encrypted,guard),/remoteChanged/);
 const state=await phone.read();
 assert.equal((await phone.read(state.tag)).unchanged,true);
 assert.equal((await phone.read('"old"')).box,encrypted);
 await assert.rejects(connect(async()=>({status:304})).read(),/redirect/);
 assert.equal(writes,1);
 const opened=await readSealed(state.box,pass,{strict:true});
 assert.equal(opened.key.extractable,false);
 assert.equal(opened.items[0].text,mood.text);
 await assert.rejects(readSealed(state.box,'wrong-phrase',{strict:true}));
 await assert.rejects(readSealed(await seal([trash],pass),pass,{strict:true}),/cloudFormat/);
 await assert.rejects(readSealed(JSON.stringify({...JSON.parse(state.box),unknown:true}),pass,{strict:true}),/format/);
 for(const bad of ['<html>Unexpected server sign-in form</html>','{}','wrong data',JSON.stringify({...JSON.parse(state.box),iv:''})]){
   await assert.rejects(connect(async()=>({status:200,box:bad})).read(),/cloudFormat/);
 }
 assert.equal((await readSealed(state.box,null,{strict:true,cached:opened})).items.length,2);
 const merged=planSync([note],opened.items).resolve();
 assert.equal(merged.outgoing,1);assert.equal(merged.incoming,2);
 const second=await seal(merged.remote,pass);
 await phone.apply(state,second,guard);
 const fresh=await mac.read();await mac.apply(fresh,'',guard);
 assert.equal(writes,2);
 await assert.rejects(readSealed(fresh.box,null,{strict:true,cached:opened}),/keyChanged/);
 await assert.rejects(mac.apply(fresh,second,()=>{throw Error('locked')}),/locked/);
 let seen=0;
 await assert.rejects(mac.apply(fresh,second,async()=>{if(++seen===2)throw Error('changed')}),/changed/);
 await assert.rejects(mac.apply({...fresh,tag:''},second,guard),/readonly/);
 mode='race';await assert.rejects(mac.apply(fresh,second,guard),/remoteChanged/);
 assert.equal(writes,2);
 mode='lost';await assert.rejects(mac.apply(fresh,second,guard),/writeUnknown/);
 for(const [status,error] of [[0,'network'],[302,'redirect'],[401,'denied'],[403,'denied'],[413,'oversize'],[429,'rate'],[507,'quota']]){
   await assert.rejects(connect(async()=>({status})).read(),new RegExp(error));
 }
 const controller=new AbortController();
 const stalled=connect((p,signal)=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error()))),controller);
 const pending=stalled.read();controller.abort();await assert.rejects(pending,/cancel/);
 console.log('OK WebDAV file checks, encrypted round trip, selective merge, conflicts, trash, capacity, stale revisions, abort and failed verification');
}
test().catch(error=>{console.error(error.stack.slice(0,450));process.exitCode=1});
