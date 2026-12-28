const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async({openCollection,waitFor,ev,load,resize,fit,shot,wait})=>{
 const q=s=>'document.querySelector('+JSON.stringify(s)+')';
 const tap=s=>ev(q(s)+'.click()');
 const input=(s,v)=>ev('(()=>{const e='+q(s)+';e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))})()');
 const value=s=>ev(q(s)+'.value'),content=s=>ev(q(s)+'.textContent'),confirm=()=>tap('#modalActions .primary');
 await load('out/Windows/Liudeng.html');await openCollection();
 await tap('#onlyWrite');await input('#message','回家了');await tap('#say');assert.equal(await ev('document.querySelectorAll(".entry").length'),1);
 await tap('#shortWords');await input('#message','回家了');await tap('#say');assert.equal(await ev('document.querySelectorAll(".entry").length'),3);
 await tap('#end');await confirm();
 await tap('[data-page=write]');await input('#to','自己 🐈');await input('#letter','明天也可以慢一点。\n回家路上有棵花树。');
 assert.match(await content('#draftState'),/未保存/);await tap('#storeLetter');await confirm();await waitFor('draftState.textContent.includes("已收藏")');assert.match(await content('#draftState'),/已收藏/);
 await input('#letter','正在改的草稿');assert.match(await content('#draftState'),/未保存/);
 await tap('[data-page=keeps]');await tap('.tagNote');await input('#content input','☕ 晚归');await confirm();await waitFor('!!document.querySelector(".tag")');
 await input('#query','晚归');assert.equal(await content('.tag'),'☕ 晚归');
 await input('#kindFilter','你');assert.equal(await ev('document.querySelectorAll(".kept").length'),0);
 await tap('#clearFilters');await input('#dayFilter','1999-01-02');assert.equal(await ev('document.querySelectorAll(".kept").length'),0);
 await tap('#clearFilters');await shot('tags',.58);
 await tap('.pinNote');await waitFor('document.querySelector(".pinNote")?.textContent==="取消置顶"');
 await tap('.archiveNote');await waitFor('!document.querySelector(".kept")');
 await tap('[data-view-key=archive]');assert.equal(await content('.tag'),'☕ 晚归');
 await input('#retention','7');await tap('.batchToggle');await tap('.kept input');await tap('.batchDelete');await confirm();
 await waitFor('!document.querySelector(".kept")');assert.equal(await ev('backup.disabled'),true);
 await tap('[data-view-key=bin]');await tap('.restoreNote');await waitFor('!document.querySelector(".kept")');
 await tap('[data-view-key=pinned]');await tap('.archiveNote');await waitFor('document.querySelector(".archiveNote")?.textContent==="归档"');
 await tap('[data-view-key=active]');assert.equal(await content('.tag'),'☕ 晚归');
 await tap('.resumeLetter');await tap('#x');assert.equal(await value('#letter'),'正在改的草稿');
 await tap('.resumeLetter');await confirm();assert.equal(await value('#to'),'自己 🐈');assert.match(await value('#letter'),/^明天/);
 await tap('#settings');await tap('button[data-font=larger]');await tap('#contrastSwitch');assert.ok(await ev('document.body.classList.contains("contrast")'));
 await tap('[data-page=now]');await shot('large',.62);
 for(const [w,h] of [[1440,900],[1040,680],[840,620],[760,550],[390,844],[320,680]]){
   await resize(w,h);await wait(30);
   for(const page of ['now','write','keeps','calendar','preferences']){
     await tap('[data-page='+page+']');await fit();
     const [outer,client]=await ev('[document.querySelector(".paper").scrollWidth,document.querySelector(".paper").clientWidth]');
     assert.ok(outer<=client+1,'panel width '+[page,w,h,outer,client].join(' '));
     if(page==='now' && w===840)await shot('narrow',.73);
     if(w===320&&page==='keeps')await shot('tags-small',.85);
   }
 }
 console.log('OK visible modes, draft status, tag, local date, reset filters, restore with consent, 5 pages x 6 sizes at maximum type');
}).catch(e=>{console.error(e.message.slice(0,320));process.exitCode=1});
