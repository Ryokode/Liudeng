const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async({ev,load,resize,wait,fit,shot})=>{
 const key=x=>'document.querySelector('+JSON.stringify(x)+')';
 const hit=x=>ev(key(x)+'.click()');
 const type=(s,v)=>ev('(()=>{const e='+key(s)+';e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("input"))})()');
 const value=s=>ev(key(s)+'.value');
 const content=s=>ev(key(s)+'.textContent');
 const within=async()=>assert.ok(await ev(key('#modal')+'.scrollWidth<='+key('#modal')+'.clientWidth+1'));
 await load('out/Windows/Liudeng.html');await hit('[data-page=write]');await hit('[data-letter=reach]');
 await hit('#practice');await shot('choose',.65);
 for(let n=1;n<=6;n++){
   await hit('.quickGrid button:nth-child('+n+')');
   const short=await value('#practiceLine');
   await hit('#content .between button');const long=await value('#practiceLine');
   assert.ok(short.length<long.length);await hit('#content .between button');assert.equal(await value('#practiceLine'),short);
   for(const path of ['yes','busy','silent','decline']){
      await hit('[data-path='+path+']');await within();
      assert.ok((await content('.practiceReply')).length>15);
      if(path==='silent'||path==='decline')assert.equal(await ev('document.querySelectorAll(".practiceReply .sample").length'),0);
      if(n===5&&path==='busy')await shot('practice',.75);
   }
   if(n<6)await hit('#modalActions button');
 }
 await type('#practiceLine','手写文字 · 顺便想问一句');
 assert.equal(await ev(key('#content .between button')+'.disabled'),true);
 await hit('#intoLetter');await wait(30);assert.equal(await value('#letter'),'手写文字 · 顺便想问一句');
 await type('#to','给自己的称呼');
 await hit('#practice');await hit('.quickGrid button:nth-child(2)');await hit('#intoLetter');
 await hit('#modalActions button:first-child');
 assert.equal(await value('#to'),'给自己的称呼');assert.equal(await value('#letter'),'手写文字 · 顺便想问一句');
 assert.equal(await ev(key('#modal')+'.open'),true);assert.ok(await value('#practiceLine'));await hit('#x');
 await resize(350,680);await fit();await hit('#practice');await hit('.quickGrid button:nth-child(3)');await hit('[data-path=yes]');
 await shot('practice-phone',.84);await within();await hit('#intoLetter');await hit('#modalActions .primary');
 assert.equal(await value('#to'),'给自己的称呼');
 assert.match(await value('#letter'),/^手写文字 · 顺便想问一句\n\n./u);
 assert.equal(await ev('localStorage.length'),0);
 console.log('OK six scenarios, 24 paths, editable wording, boundaries, cancelled append, confirmed append, no persistence');
}).catch(e=>{console.error(e.message.slice(0,420));process.exitCode=1});

