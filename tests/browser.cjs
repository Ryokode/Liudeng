// Only the temporary Chrome instance created here is addressed. No listening port.
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
function resolveBrowser(){
 const options=[
   process.env.LIUDENG_CHROMIUM,
   '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
   '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
   '/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'
 ];
 if(process.platform==='win32'){
   for(const directory of [process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean)){
     options.push(path.join(directory,'Microsoft','Edge','Application','msedge.exe'));
     options.push(path.join(directory,'Google','Chrome','Application','chrome.exe'));
   }
 }
 const found=options.find(p=>p&&path.isAbsolute(p)&&fs.existsSync(p)&&fs.statSync(p).isFile());
 if(!found)throw Error('Set LIUDENG_CHROMIUM to the local Chrome or Edge executable.');
 return found;
}
async function browser(run) {
 const user=fs.mkdtempSync(path.join(os.tmpdir(),'ld-local-test-'));
 const args=[
   // Only disposable macOS test profiles should use Chrome's in-memory Keychain.
   ...(process.platform==='darwin'?['--use-mock-keychain']:[]),
   '--headless','--remote-debugging-pipe','--user-data-dir='+user,'--no-first-run','--no-default-browser-check',
   '--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-breakpad',
   '--host-resolver-rules=MAP * ~NOTFOUND','--mute-audio','--autoplay-policy=no-user-gesture-required','about:blank'
 ];
 // Fail before Chrome starts if a future launcher change drops isolation.
 if(process.platform==='darwin')assert.ok(args.includes('--use-mock-keychain'),'Missing test Keychain isolation');
 const p=spawn(resolveBrowser(),args,{stdio:['ignore','ignore','pipe','pipe','pipe']});
 let errors=[],stderr='',buffer='',counter=0,sessionId, pending=new Map();
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 p.stderr.on('data',v=>stderr=(stderr+v).slice(-1800));
 p.stdio[4].setEncoding('utf8');
 p.stdio[4].on('data',s=>{
   buffer+=s;
   for(let i;(i=buffer.indexOf('\0'))>=0;){
    const m=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);
    // Reload cases intentionally discard synthetic unsaved text in this isolated profile.
    if(m.method==='Page.javascriptDialogOpening'&&m.params.type==='beforeunload'){
      call('Page.handleJavaScriptDialog',{accept:true},m.sessionId).catch(e=>errors.push(e.message));
    }
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push(m.params.entry.text);
    const target=pending.get(m.id);
    if(target){pending.delete(m.id);m.error?target.reject(Error(m.error.message)):target.resolve(m.result)}
   }
 });
 const exited=new Promise(resolve=>p.once('exit',()=>{
   for(const t of pending.values())t.reject(Error('Chrome exited: '+stderr));pending.clear();resolve();
 }));
 function call(method,params={},sid=sessionId){
   const id=++counter;
   return new Promise((resolve,reject)=>{
    if(p.exitCode!==null||p.signalCode)return reject(Error('Chrome closed: '+stderr));
    pending.set(id,{resolve,reject});p.stdio[3].write(JSON.stringify({id,method,params,sessionId:sid??undefined})+'\0');
   });
 }
 async function ev(expression){
   const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});
   if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
   return r.result.value;
 }
 const resize=async(width,height=900)=>{await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await wait(50)};
 async function load(file){
   const [f,frag]=file.split('#'),target=path.resolve(root,f);
   assert.ok(target.startsWith(root+path.sep)&&fs.existsSync(target));
   const url=pathToFileURL(target).href+(frag?'#'+frag:'');
   await call('Page.navigate',{url});
   for(let n=0;n<100;n++){
    try{if(await ev('document.readyState==="complete" && location.href==='+JSON.stringify(url)))break}catch{}
    await wait(30);
    if(n===99)throw Error('navigation failed: '+file);
   }
   await wait(65);
 }
 async function shot(name,scale=.8){
   const v=await ev('[innerWidth,innerHeight,scrollX,scrollY]');
   const cap=await call('Page.captureScreenshot',{format:'png',clip:{x:v[2],y:v[3],width:v[0],height:v[1],scale}});
   fs.writeFileSync(path.join(__dirname,name+'.png'),Buffer.from(cap.data,'base64'));
 }
 async function fit(){
   const x=await ev('[document.documentElement.scrollWidth,innerWidth]');
   assert.ok(x[0]<=x[1]+1,'page overflow '+x);
 }
 // Exercise the same encrypted collection flow as the packaged desktop client.
 const waitFor=async expression=>{
   for(let i=0;i<160;i++){
     if(await ev(expression))return;
     await wait(35);
   }
   throw Error('Timed out waiting for '+expression);
 };
 const openCollection=async(password='fixture-only-passphrase')=>{
   const previous=await ev('home.dataset.section');
   await ev('document.querySelector("[data-page=keeps]").click();document.querySelector("#list .primary").click()');
   await waitFor('!!document.querySelector("#content input[type=password]")');
   await ev('document.querySelectorAll("#content input[type=password]").forEach(x=>x.value='+JSON.stringify(password)+');document.querySelector("#modalActions .primary").click()');
   await waitFor('!modal.open&&!lockShelf.hidden');
   await ev('document.querySelector("[data-page='+previous+']").click()');
 };
 // Simulate mobile timer suspension and verify pause explicitly drains the draft.
 const checkPausedDraft=async file=>{
   await ev('document.querySelector("[data-page=write]").click();draft.click()');
   await waitFor('!!document.querySelector("#content input[type=password]")');
   const unlock=()=>ev('document.querySelectorAll("#content input[type=password]").forEach(e=>e.value="mobile-fixture-only");document.querySelector("#modalActions .primary").click()');
   await unlock();await waitFor('draft.textContent==="已加密暂存"');
   await ev('(()=>{const later=window.setTimeout;try{window.setTimeout=f=>later(f,60000);letter.value="虚构移动草稿";letter.oninput()}finally{window.setTimeout=later}roomPause()})()');
   assert.ok(await ev('curtain.open'));
   await waitFor('draft.textContent==="已加密暂存"');
   assert.ok(!await ev('JSON.stringify(localStorage).includes("虚构移动草稿")'));
   await load(file);
   assert.equal(await ev('letter.value'),'');
   await ev('document.querySelector("[data-page=write]").click();draft.click()');
   await unlock();await waitFor('!!document.querySelector("#content .copy")');
   assert.equal(await ev('document.querySelector("#content .copy").textContent.trim()'),'虚构移动草稿');
 };
 const timeout=setTimeout(()=>p.kill(),105000);
 try {
   const {targetId}=await call('Target.createTarget',{url:'about:blank'});
   sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId;
   await call('Runtime.enable');await call('Page.enable');await call('Log.enable');
   // Keep test pages offline even for literal IPs. Export tests opt into a private directory.
   await call('Network.enable');
   await call('Network.setBlockedURLs',{urls:['http://*','https://*','ws://*','wss://*']});
   await call('Browser.setDownloadBehavior',{behavior:'deny'},null);
   await resize(1280);
   await run({call,ev,resize,load,shot,fit,wait,errors,waitFor,openCollection,checkPausedDraft});
   assert.deepEqual(errors,[]);
 }finally{
   if(p.exitCode===null&&!p.signalCode)await call('Browser.close',{},null).catch(()=>p.kill());
   await exited;clearTimeout(timeout);
   fs.rmSync(user,{recursive:true,force:true,maxRetries:3});
 }
}
module.exports=browser;
