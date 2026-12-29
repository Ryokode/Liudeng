// Run against the actual packaged page with a fake host and an isolated browser.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const dir=path.join(__dirname,'build');
fs.mkdirSync(dir,{recursive:true});
const apk=path.resolve(__dirname,process.argv.includes('--dev')?'../out/Liudeng-Android-dev.apk':'../out/Liudeng-Android-v1.2.2.apk');
const page=execFileSync('unzip',['-p',apk,'assets/index.html']);
fs.writeFileSync(path.join(dir,'android.html'),page);
run(async({openCollection,waitFor,load,call,ev,resize,fit,wait,checkPausedDraft})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
 window.dark=true;window.RoomHost={
   night:()=>dark,accent:dark=>dark?"#ccffaa":"#116644", protectedRoom:()=>false,fullscreen:on=>window.full=on,
   save:data=>{window.box=data;window.roomSaved('saved')}
 };`});
 const tap=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
 const yes=()=>tap('#modalActions .primary');
 const until=async s=>{for(let i=0;i<120;i++){if(await ev(s))return;await wait(35)}throw Error(s)};
 const pass=()=>ev('document.querySelectorAll("#content input[type=password]").forEach(x=>x.value="sample-test-123")');
 await load('tests/build/android.html');
 assert.equal(await ev('document.documentElement.dataset.host'),'android');
 for(const [w,h] of [[320,640],[412,870],[870,412]]){
   await resize(w,h);
   for(const name of ['now','write','keeps','calendar','preferences']){await tap('[data-page='+name+']');await fit()}
 }
 await resize(412,870);
 assert.equal(await ev('document.documentElement.classList.contains("roomNight")'),true);
 await ev('dark=false;roomTheme()');assert.equal(await ev('document.documentElement.classList.contains("roomNight")'),false);
 await tap('#settings');await tap('#themePolicy [data-value=device]');
 assert.equal(await ev('getComputedStyle(document.documentElement).getPropertyValue("--blue")'),'#116644');
 await tap('#themePolicy [data-value=system]');await ev('roomBack()');
 await tap('#focus');assert.equal(await ev('full'),true);await ev('roomBack()');assert.equal(await ev('full'),false);
 await tap('[data-page=write]');await tap('#focusLetter');
 assert.ok(await ev('roomBack()&&home.dataset.section==="write"&&!document.body.classList.contains("writingFocus")'));
 assert.ok(await ev('roomBack()&&home.dataset.section==="now"'));
 await tap('[data-page=now]');await ev('message.value="虚构安卓便签";message.oninput();say.click()');
 await tap('.user button');await until('document.querySelectorAll("#content input").length===2');
 await pass();await yes();await until('dialogTitle.textContent.includes("加入加密")');await yes();
 await until('document.querySelector(".user button").disabled');
 await tap('#todayMood');await tap('#newMood');await tap('#content [data-feeling="1"]');
 await ev('moodNote.value="虚构心情测试"');await tap('#saveMood');await until('!!document.querySelector(".moodNote")');
 assert.ok(!await ev('/虚构安卓便签|虚构心情测试/.test(JSON.stringify(localStorage))'));
 await tap('[data-page=keeps]');await tap('#backup');await pass();await yes();await until('!!window.box');
 const box=await ev('window.box');assert.equal(JSON.parse(box).format,'liudeng-1');
 assert.ok(!/虚构安卓便签|虚构心情测试/.test(box));
 await checkPausedDraft('tests/build/android.html');
 // Import into a Windows client protected by a different local passphrase.
 await load('out/Windows/Liudeng.html');await openCollection();await tap('[data-page=keeps]');await tap('#import');
 await ev(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(box)}],"test.liudeng"));document.querySelector("#content input[type=file]").files=dt.files})()`);
 await pass();await yes();await until('dialogTitle.textContent.includes("合并")');await yes();
 await waitFor('document.querySelectorAll(".kept").length===2');
 assert.ok(await ev('[...document.querySelectorAll(".kept .body")].some(e=>e.textContent==="虚构安卓便签")'));
 await tap('#todayMood');
 assert.equal(await ev('document.querySelector(".moodNote").textContent'),'虚构心情测试');
 console.log('OK APK page, phone layouts, themes, fullscreen, curtain, encrypted notes and check-ins imported on Windows');
}).catch(e=>{console.error(e.message);process.exitCode=1});
