// The presence of a sealed profile is the only persistent opt-in. Locking
// always drops the live connection. No host or account appears while locked.
let autoSession=null,autoStored=false,autoLoading=true,autoClearing=false,autoIssue='';
let autoEpoch=0,cloudInBackground=false;
function stopAuto(){
 autoEpoch++;
 autoSession?.queue.stop();
 if(autoSession)knownCloud=null;
 autoSession=null;
}
function backgroundCloud(){cloudInBackground=true;pauseCloud()}
function foregroundCloud(){cloudInBackground=false;checkIdleLock();resumeAuto(true)}
function resumeAuto(resumed=false){
 autoSession?.queue.wake(resumed);
 paintAuto();
}
function autoAvailable(session){
 return autoSession===session&&shelf===session.owner&&Date.now()<idleDeadline&&!activeCloud&&
   !cloudInBackground&&!document.hidden&&!document.body.classList.contains('sleeping')&&
   !veil.open&&!$('modal').open&&navigator.onLine!==false;
}
function autoDescription(){
 const say=syncLabel,s=autoSession;
 if(autoClearing)return say('正在清除本机连接…','Removing saved connection…');
 if(autoLoading)return say('正在读取本机设置…','Reading device settings…');
 if(autoIssue==='clear')return say('同步已暂停。清除失败，请再次关闭开关，重启后可能恢复。','Paused. Removal failed. Turn off again or sync may resume on restart.');
 if(autoIssue)return say('无法读取本机连接，自动同步已暂停。请关闭后重新设置。','Cannot read the saved connection. Turn off and set up again.');
 if(!autoStored)return knownCloud
   ?say('仅本次解锁 · ','Until lock · ')+new URL(knownCloud.config.url).host
   :say('WebDAV / 坚果云 · 当前仅手动同步','WebDAV / Nutstore · Manual sync only');
 if(!s)return say('已开启 · 解锁收藏夹后自动同步','On · Resumes when you unlock Saved');
 const host=new URL(s.link.config.url).host;
 if(s.state==='stopped')return say('已暂停 · ','Paused · ')+syncError(Error(s.reason))+
   say(' 点「云同步」核对，或断开后重新设置。',' Review Cloud sync or disconnect and set up again.');
 if(navigator.onLine===false)return say('离线 · 联网后自动继续','Offline · Resumes when online');
 if(s.state==='retry')return say('连接暂时不可用，稍后自动重试','Connection unavailable. Will retry shortly.');
 if(s.state==='busy')return say('正在同步 · ','Syncing · ')+host;
 const status=s.last?say('上次检查 ','Last checked ')+new Date(s.last).toLocaleTimeString(english?'en-GB':'zh-CN',{hour:'2-digit',minute:'2-digit'}):
   say('等待同步','Waiting to sync');
 const pending=s.pending?(english?' · Review '+s.pending+' in Cloud sync':' · '+s.pending+' 条差异待核对，点「云同步」查看'):'';
 return host+' · '+status+pending;
}
function paintAuto(){
 const toggle=$('autoSync'),note=$('autoStatus');
 if(!toggle||!note)return;
 toggle.checked=autoStored;
 toggle.disabled=autoLoading||autoClearing;
 const message=autoDescription();
 if(note.textContent!==message)note.textContent=message;
}
async function loadAuto(owner=null){
 if(autoClearing||autoIssue==='clear')return;
 const epoch=++autoEpoch;
 const valid=()=>epoch===autoEpoch&&(!owner||owner===shelf);
 autoLoading=true;paintAuto();
 try{
   const box=await nativeRequest('autoRead');
   if(!valid())return;
   if(typeof box!=='string')throw Error('profile');
   autoStored=!!box;autoIssue='';
   if(!autoStored||!owner)return;
   const {seen,...link}=await openAuto(owner.key,box);
   if(valid())startAuto(owner,link,seen);
 }catch(error){
   if(valid()){
     if(error?.message==='profileTooLarge')autoStored=true;
     autoIssue='profile';
   }
 }finally{
   if(valid()){autoLoading=false;paintAuto()}
 }
}
async function turnOffAuto(){
 if(autoClearing)return;
 const refocus=['autoSync','cloudForget'].includes(document.activeElement?.id);
 autoClearing=true;
 forgetCloud();paintAuto();
 try{
   if(await nativeRequest('autoClear')!=='saved')throw Error('clear');
   autoIssue='';autoStored=false;
   toast(syncLabel('自动同步已关闭，本机连接已清除。','Auto-sync off. Saved connection removed.'));
 }catch{
   autoStored=true;autoIssue='clear';
 }finally{
   autoClearing=false;
   if(current==='preferences'){
     renderSettings();
     if(refocus)$('autoSync')?.focus({preventScroll:true});
   }
 }
}
function chooseAuto(on){
 paintAuto();
 if(autoLoading||autoClearing)return;
 if(!on)return turnOffAuto();
 const details=el('div','syncPane');details.id='autoConsent';
 const section=(icon,title,description)=>{
   const row=el('div'),heading=el('strong','settingTitle',title);
   heading.prepend(glyph(icon));row.append(heading,el('p','',description));return row;
 };
 details.append(
   section('lock',syncLabel('在本机加密保存连接','Store an encrypted connection'),
     syncLabel('用收藏夹密钥加密保存网盘地址、账号、应用密码和同步密钥。能解锁本机收藏夹的人也能使用此连接。',
       'Your Saved key protects the server address, account, app password and sync key. Anyone who can unlock Saved here can use the connection.')),
   section('cloud',syncLabel('解锁后同步新增记录','Sync new entries after unlock'),
     syncLabel('首次由你核对。以后在前台自动收发新收藏（含时光信）、心情和日历补记。草稿和回收站不上传，删除和版本差异由你处理。',
       'Review the first sync. Then new entries, time letters, moods and notes sync in the foreground. Drafts and trash stay local. You handle deletions and conflicts.')),
   syncHint('锁定或离开应用时暂停。关闭开关会清除本机连接，保留两端数据。已发出的请求可能完成。',
     'Locking or leaving pauses sync. Turning off removes the connection and keeps both copies. Requests already sent may finish.'));
 confirmAction(syncLabel('开启自动同步？','Enable auto-sync?'),details,syncLabel('继续设置','Continue setup'),()=>{
   const setup=()=>openCloud(true);
   if(shelf)setup();else unlockShelf(setup);
 });
}
function startAuto(owner,link,seen,tag='',pending=0){
 autoSession?.queue.stop();
 autoStored=true;autoIssue='';
 knownCloud=link;
 const s=autoSession={owner,link,seen,pending,tag,last:tag?Date.now():0,state:'waiting'};
 s.queue=createAutoQueue({
   justChecked:!!tag,eligible:()=>autoAvailable(s),execute:signal=>runAuto(s,signal),
   report(state,info){
     if(s!==autoSession)return;
     Object.assign(s,{state},info);paintAuto();
     if(state==='stopped'&&current!=='preferences'&&autoAvailable(s))
       toast(syncLabel('自动同步已暂停，请在设置中查看原因。','Auto-sync paused. Check Settings for details.'));
   }
 });
 paintAuto();
}
async function saveAuto(owner,link,seen,guard){
 const box=await sealAuto(owner.key,link,seen);
 guard();
 let result;
 try{result=await nativeRequest('autoWrite',box,guard)}catch{throw Error('profile')}
 if(result!=='saved')throw Error(result==='changed'?'changed':'profile');
}
async function runAuto(s,signal){
 const {owner,link}=s,{config,keys}=link;
 let original=owner.items;
 function guard(saving=false){
   if(signal.aborted||!autoAvailable(s))throw Error('busy');
   if((shelfBusy&&!saving)||owner.items!==original)throw Error('busy');
 }
 async function currentVersion(){
   guard();
   if(await nativeRequest('autoCurrent')!=='current')throw Error('changed');
   guard();
 }
 await currentVersion();
 const client=createDAVClient(config,davTransport,signal);
 const snapshot=await client.read(s.tag);
 guard();
 if(snapshot.unchanged)return s.pending;
 if(!snapshot.exists)throw Error('missing');
 if(!snapshot.tag)throw Error('readonly');
 let remote;
 try{remote=(await readSealed(snapshot.box,null,{strict:true,cached:keys})).items}
 catch{throw Error('cloudFormat')}
 guard();
 const plan=planSync(original,remote);
 const selection=automaticSelection(plan,s.seen);
 const result=plan.resolve(selection);
 let tag=snapshot.tag;
 if(result.outgoing||result.incoming){
   const data=result.outgoing?await sealWithKey(result.remote,keys.key,keys.salt):'';
   const verified=await client.apply(snapshot,data,currentVersion);
   if(!verified.tag)throw Error('readonly');
   tag=verified.tag;
   await currentVersion();
 }
 guard();
 if(result.incoming){
   s.applying=true;
   try{await collection.save(result.local,()=>guard(true))}
   catch(error){throw error.message==='busy'?error:Error(result.outgoing?'partial':'localSave')}
   finally{s.applying=false}
   original=owner.items;
 }
 // Only advance after the receiving device has actually committed its copy.
 // A cancelled or failed download must still be eligible on the next run.
 const seen=syncBaseline(result.local,result.remote,s.seen);
 if(seen.length!==s.seen.length||seen.some((n,i)=>s.seen[i]!==n)){
   await saveAuto(owner,link,seen,guard);
   s.seen=seen;
 }
 guard();s.tag=tag;
 return selection.pending;
}
function initAuto(){
 if(macHost&&typeof window.ldHasAutoProfile==='boolean'){
   autoStored=window.ldHasAutoProfile;autoLoading=false;
 }else loadAuto();
 collection.subscribe(()=>{
   if(!autoSession||autoSession.applying)return;
   autoSession.tag='';
   if(!activeCloud)autoSession.queue.edited();
 });
 // Do not read or replace records underneath an editor or a manual preview.
 new MutationObserver(()=>resumeAuto()).observe($('modal'),{attributes:true,attributeFilter:['open']});
 window.addEventListener('online',()=>resumeAuto(true));
 window.addEventListener('offline',()=>resumeAuto());
 if(windows){
   window.addEventListener('blur',backgroundCloud);
   window.addEventListener('focus',foregroundCloud);
   window.addEventListener('storage',event=>{
     if(event.key!==autoStoreKey&&event.key!==null)return;
     forgetCloud();
     loadAuto().then(()=>{
       if(shelf&&autoStored)autoIssue='profile';
       if(current==='preferences')renderSettings();
     });
   });
 }
}
