// Capture blank, offline pages only. Review the images before copying them to docs/images.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const run=require('./browser.cjs');
const gallery=path.join(__dirname,'build','gallery');
fs.mkdirSync(gallery,{recursive:true});
run(async({ev,call,resize,shot,wait,load,fit})=>{
 const tap=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const take=async(name,scale=.83)=>{
   await wait(450);await fit();
   assert.equal(await ev('message.value||letter.value||entries.textContent||localStorage.getItem("liudeng.win.shelf.1")||localStorage.getItem("liudeng.android.shelf.1")||""'),'');
   assert.equal(await ev('modal.open||curtain.open'),false);
   assert.equal(await ev('performance.getEntriesByType("resource").length'),0);
   await shot('build/gallery/'+name,scale);
 };
 await resize(1360,862);await load('out/Windows/Liudeng.html');
 for(const prefix of ['', 'en-']){
   if(prefix){await tap('#settings');await tap('#language')}
   assert.equal(await ev('document.documentElement.lang'),prefix?'en':'zh-CN');
   for(const [windowName,theme] of [['night','sea'],['dawn','moss'],['snow','snow'],['dusk','night'],['summer','moss'],['city','night']]){
     await tap('#settings');await tap('[data-theme='+theme+']');
     const season={night:'frost',dawn:'blossom',dusk:'autumn',summer:'summer',snow:'frost',city:'summer'}[windowName];
     await tap('#settingsBody [data-pick-season='+season+']');
     await tap('[data-landscape='+windowName+']');
     assert.equal(await ev('scene.dataset.season'),season);
     if(windowName==='dusk')await take(prefix+'settings');
     await tap('[data-page=now]');
     assert.equal(await ev('scene.dataset.view'),windowName);
     if(windowName==='dusk')await ev('document.querySelector(".train").getAnimations().forEach(a=>a.currentTime=0)');
     await take(prefix+windowName);
   }
   await tap('#settings');await tap('[data-theme=sea]');await tap('#settingsBody [data-pick-season=blossom]');
   await tap('[data-landscape=night]');await tap('[data-page=now]');
 }
 // Exercise the actual Android resource with an isolated host and emulated touch.
 await call('Emulation.setTouchEmulationEnabled',{enabled:true});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:
   'window.RoomHost={night:()=>false,protectedRoom:()=>false,setEnglish:()=>{},fullscreen:()=>{},accent:dark=>dark?"#bfdad6":"#206350"}'});
 await resize(390,844);await load('out/client/android.html');
 for(const prefix of ['', 'en-']){
   if(prefix){await tap('#settings');await tap('#language')}
   await tap('#settings');await tap('[data-theme=sea]');await tap('#settingsBody [data-pick-season=blossom]');
   await tap('[data-landscape=night]');await tap('[data-page=now]');
   await take(prefix+'phone',1);
   await tap('#todayMood');await take(prefix+'calendar',1);
   await tap('#settings');await tap('[data-theme=moss]');await take(prefix+'phone-settings',1);
 }
 console.log('Blank bilingual desktop and phone screenshots in tests/build/gallery');
}).catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
