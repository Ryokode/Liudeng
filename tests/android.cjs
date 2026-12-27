// Run against the actual packaged page with a fake host and an isolated browser.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const dir=path.join(__dirname,'build');
fs.mkdirSync(dir,{recursive:true});
const apk=path.resolve(__dirname,process.argv.includes('--dev')?'../out/Liudeng-Android-dev.apk':'../out/Liudeng-Android-v1.1.0.apk');
const page=execFileSync('unzip',['-p',apk,'assets/index.html']);
fs.writeFileSync(path.join(dir,'android.html'),page);
run(async({load,call,ev,resize,fit,wait})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
 window.dark=true;window.RoomHost={
   night:()=>dark, protectedRoom:()=>false,fullscreen:on=>window.full=on,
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
   for(const name of ['now','write','keeps']){await tap('[data-page='+name+']');await fit()}
 }
 await resize(412,870);
 assert.equal(await ev('document.documentElement.classList.contains("roomNight")'),true);
 await ev('dark=false;roomTheme()');assert.equal(await ev('document.documentElement.classList.contains("roomNight")'),false);
 await tap('#focus');assert.equal(await ev('full'),true);await ev('roomBack()');assert.equal(await ev('full'),false);
 await tap('[data-page=now]');await ev('message.value="虚构安卓便签";message.oninput();say.click()');
 await tap('.user button');await until('document.querySelectorAll("#content input").length===2');
 await pass();await yes();await until('dialogTitle.textContent.includes("加入加密")');await yes();
 await until('document.querySelector(".user button").disabled');
 assert.ok(!await ev('JSON.stringify(localStorage).includes("虚构安卓便签")'));
 await tap('[data-page=keeps]');await tap('#backup');await pass();await yes();await until('!!window.box');
 const box=await ev('window.box');assert.equal(JSON.parse(box).format,'liudeng-1');
 assert.ok(!box.includes('虚构安卓便签'));
 await ev('roomPause()');assert.ok(await ev('curtain.open'));
 // Import into the desktop web page with the same password.
 await load('out/留灯.html');await tap('[data-page=keeps]');await tap('#import');
 await ev(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(box)}],"test.liudeng"));document.querySelector("#content input[type=file]").files=dt.files})()`);
 await pass();await yes();await until('dialogTitle.textContent.includes("合并")');await yes();
 assert.equal(await ev('document.querySelector(".kept .body").textContent'),'虚构安卓便签');
 console.log('OK APK page, phone layouts, themes, fullscreen, curtain, encrypted collection and Web import');
}).catch(e=>{console.error(e.message);process.exitCode=1});
