const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({ev,load,resize,fit})=>{
 const tap=selector=>ev('document.querySelector('+JSON.stringify(selector)+').click()');
 const ok=()=>tap('#modalActions .primary');
 const clean=async()=>assert.deepEqual(await ev(`[...document.querySelectorAll('body *')].filter(e=>e.id!=='language'&&e.offsetWidth&&e.offsetHeight).flatMap(e=>[e.placeholder,e.title,e.getAttribute('aria-label'),...Array.from(e.childNodes,n=>n.nodeType===3?n.data:'')]).filter(t=>t&&/[一-龥]/.test(t))`),[]);
 const page='out/Windows/Liudeng.html';
 await load(page);
 assert.equal(await ev('document.documentElement.lang'),'zh-CN');
 await tap('#settings');await tap('#language');await clean();await tap('[data-page=now]');
 for(const w of [320,390,1100,1320]){
   await resize(w,800);
   await tap('#company');
   for(const key of ['meal','home','first','share','night','quiet']){
     await tap('[data-company='+key+']');await clean();await fit();
     assert.ok(await ev('content.scrollWidth<=content.clientWidth+1'));
   }
   await tap('#x');
   const direction=w>=1180?'ArrowDown':'ArrowRight';
   await ev(`document.querySelector('[data-page=now]').dispatchEvent(new KeyboardEvent('keydown',{key:'${direction}'}))`);
   assert.equal(await ev("document.querySelector('nav [aria-current]').dataset.page"),'write');
   assert.equal(await ev("document.activeElement.dataset.page"),'write');
   for(const name of ['write','keeps','calendar','preferences','now']){
     await tap('[data-page='+name+']');await clean();await fit();
   }
 }
 for(const id of ['restOpen','changeView','noWords','online']){
   await tap('#'+id);await clean();await tap('#x');
 }
 await load(page);
 assert.equal(await ev('document.documentElement.lang'),'en');
 await ev('message.value="I always text first";message.oninput();say.click()');
 assert.match(await ev('entries.lastElementChild.textContent'),/phone|first words|reach out/);
 await ev('message.value="yeah";message.oninput();say.click()');
 assert.match(await ev('entries.lastElementChild.textContent'),/phone|first words|reach out/);
 await ev('message.value="Hello";message.oninput();say.click()');
 await clean();
 await ev('message.value="保存原文";message.oninput();letter.value="收藏";letter.oninput()');
 await tap('#settings');await tap('#language');await tap('[data-page=now]');
 assert.deepEqual(await ev('[message.value,letter.value,document.documentElement.lang]'),['保存原文','收藏','zh-CN']);
 await tap('#online');
 await ev(`window.calls=0;window.fetch=async (url,o)=>{
   calls++;
   if(o.redirect!=='error'||o.cache!=='no-store'||o.credentials!=='omit'||o.referrerPolicy!=='no-referrer'||o.body.includes("dummy-credential")||o.headers.Authorization!=="Bearer dummy-credential")window.bad=true;
   return {ok:true,json:async()=>({choices:[{message:{content:"echo dummy-credential"}}]})};
 };document.querySelectorAll('#content input').forEach((f,i)=>f.value=['https://example.invalid?key=demo','example','dummy-credential'][i])`);
 for(const url of ['http://example.invalid','https://user:pw@example.invalid','https://example.invalid/#test','https://example.invalid?key=test','https://example.invalid/dummy-credential']){
   await ev('document.querySelector("#content input").value='+JSON.stringify(url));await ok();
   assert.ok(await ev('!!document.querySelector("#content input")'));
 }
 await ev('document.querySelector("#content input").value="https://example.invalid/v1"');await ok();await ok();
 await ev('say.click()');
 assert.deepEqual(await ev('[calls,!!window.bad,!!document.querySelector(".entry.api"),(document.body.innerText+JSON.stringify(localStorage)+JSON.stringify(sessionStorage)).includes("dummy-credential")]'),[1,false,false,false]);
 console.log('OK language switching, local content, layouts, URL restrictions, authorization isolation and echo rejection');
}).catch(e=>{console.error(e);process.exitCode=1});
