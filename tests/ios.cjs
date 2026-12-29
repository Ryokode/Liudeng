// By default verify the packaged page. --page only needs the iOS HTML build.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const ipa='out/Liudeng-iOS-v1.2.2-no-sign.ipa';
const pageOnly=process.argv.includes('--page'),page=fs.readFileSync('out/client/ios.html');
if(!pageOnly)assert.deepEqual(page,execFileSync('unzip',['-p',ipa,'Payload/Liudeng.app/Room.html']));
fs.mkdirSync(path.join(__dirname,'build'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'build/ios.html'),page);
run(async({load,ev,call,openCollection,resize,fit,waitFor,shot,wait,checkPausedDraft})=>{
 const tap=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const ok=()=>tap('#modalActions .primary');
 const pass=()=>ev('document.querySelectorAll("#content input[type=password]").forEach(x=>x.value="fixture-backup-123")');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
 window.webkit={messageHandlers:{ldBackup:{postMessage:async data=>{window.box=data;return 'saved'}}}};`});
 await load('tests/build/ios.html');
 assert.deepEqual(await ev('[document.documentElement.dataset.host,document.documentElement.lang,onlyWrite.ariaPressed]'),['ios','zh-CN','true']);
 for(const [w,h] of [[375,667],[844,390],[768,1024],[1024,768],[390,844]]){
   await resize(w,h);
   for(const name of ['write','keeps','calendar','preferences','now']){await tap('[data-page='+name+']');await fit()}
 }
 await wait(400);await shot('build/ios-preview',1);
 assert.ok(await ev('replyPicker.offsetWidth&&replyModes.hidden&&starters.hidden&&say.getBoundingClientRect().bottom<=home.getBoundingClientRect().bottom'));
 await tap('#findLine');assert.ok(await ev('noWords.offsetWidth&&quietView.offsetWidth'));await tap('#findLine');
 await tap('#settings');await tap('#language');await load('tests/build/ios.html');
 assert.equal(await ev('document.documentElement.lang'),'en');
 await tap('#settings');await tap('#language');await tap('[data-page=now]');
 await openCollection();await ev('message.value="虚构海湾便签";message.oninput();say.click()');
 await tap('.user button');await ok();await waitFor('document.querySelector(".user button").disabled');
 assert.ok(await ev('!!localStorage.getItem("liudeng.ios.shelf.1")&&!JSON.stringify(localStorage).includes("虚构海湾便签")'));
 await tap('[data-page=keeps]');await tap('#backup');await pass();await ok();await waitFor('!!window.box');
 const box=await ev('window.box');assert.equal(JSON.parse(box).format,'liudeng-1');
 assert.ok(!box.includes('虚构海湾便签'));
 await checkPausedDraft('tests/build/ios.html');
 await load('out/Windows/Liudeng.html');await openCollection();await tap('[data-page=keeps]');await tap('#import');
 await ev(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(box)}],"test.liudeng"));document.querySelector("#content input[type=file]").files=dt.files})()`);
 await pass();await ok();await waitFor('dialogTitle.textContent.includes("合并")');await ok();
 await waitFor('document.querySelector(".kept .body")?.textContent==="虚构海湾便签"');
 console.log('OK iOS '+(pageOnly?'shared page':'packaged UI')+', language, layouts, shield callback and encrypted backup to Windows');
}).catch(e=>{console.error(e.message);process.exitCode=1});
