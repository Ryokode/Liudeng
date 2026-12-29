const browser=require('./browser.cjs'),assert=require('node:assert/strict');
browser(async({openCollection,waitFor,ev,load,resize,fit,shot,wait})=>{
 const q=s=>'document.querySelector('+JSON.stringify(s)+')';
 const tap=s=>ev(q(s)+'.click()');
 const input=(s,v)=>ev('(()=>{const e='+q(s)+';e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))})()');
 const value=s=>ev(q(s)+'.value'),content=s=>ev(q(s)+'.textContent'),confirm=()=>tap('#modalActions .primary');
 await load('out/Windows/Liudeng.html');await openCollection();
 await resize(320,568);await tap('[data-page=keeps]');
 assert.ok(await ev('list.textContent.includes("还没有收藏")&&!list.textContent.includes("没有符合")'));
 assert.ok(await ev('organize.hidden&&filters.hidden&&searchBox.hidden'));
 assert.ok(await ev('[document.querySelector(".blank button"),document.getElementById("import")].every(b=>{const r=b.getBoundingClientRect();return r.width&&r.bottom<=home.getBoundingClientRect().bottom&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})'));
 await tap('#import');assert.ok(await ev('!!content.querySelector("input[type=file]")'));await tap('#x');
 await tap('.blank button');assert.equal(await ev('home.dataset.section'),'write');
 await resize(1024,750);await tap('[data-page=now]');
 await tap('#onlyWrite');await input('#message','回家了');await tap('#say');assert.equal(await ev('document.querySelectorAll(".entry").length'),1);
 await tap('#turnLetter');assert.equal(await value('#letter'),'回家了');
 const again=async()=>{await tap('[data-page=now]');await tap('#turnLetter')};
 const selections=()=>ev('Array.from(document.querySelectorAll(".letterLines input"),e=>e.checked)');
 await tap('[data-page=now]');
 await tap('#shortWords');await input('#message','回家了');await tap('#say');assert.equal(await ev('document.querySelectorAll(".entry").length'),3);
 await tap('#turnLetter');assert.deepEqual(await selections(),[false,true]);
 await tap('.letterLines input');await tap('#x');assert.equal(await value('#letter'),'回家了');
 await again();assert.deepEqual(await selections(),[false,true]);await confirm();
 assert.equal(await value('#letter'),'回家了\n\n回家了');
 await input('#letter','手动修改');await again();assert.deepEqual(await selections(),[false,false]);
 assert.ok(await ev('document.querySelector("#modalActions .primary").disabled'));
 await tap('.letterLines input');await confirm();assert.equal(await value('#letter'),'手动修改\n\n回家了');
 await tap('#shred');await confirm();await input('#letter','甲'.repeat(8995));await again();
 assert.deepEqual(await selections(),[true,true]);
 assert.ok(await ev('document.querySelector("#modalActions .primary").disabled&&content.textContent.includes("少选")'));
 await tap('.letterLines input');await confirm();assert.equal(await value('#letter'),'甲'.repeat(8995)+'\n\n回家了');
 await tap('[data-page=now]');await input('#message','今天有雨');await tap('#say');await tap('#turnLetter');
 assert.deepEqual(await selections(),[true,false,true]);await tap('#x');
 await tap('#end');await confirm();
 console.log('OK letter selection by entry, cancel, repeated words, manual edits, clear and exact length');
 await tap('[data-page=write]');await input('#to','自己 🐈');await input('#letter','明天也可以慢一点。\n回家路上有棵花树。');
 const selection=()=>ev('[letter.selectionStart,letter.selectionEnd,letter.selectionDirection,letter.value,to.value,JSON.stringify(localStorage)]');
 await ev('letter.focus();letter.setSelectionRange(2,8,"backward")');const original=await selection();
 await tap('#focusLetter');
 assert.ok(await ev('document.activeElement===letter&&!document.querySelector("nav").offsetWidth&&!to.offsetWidth&&!lead.offsetWidth&&draft.offsetWidth>0'));
 await tap('#coverLetter');assert.ok(await ev('curtain.open&&getComputedStyle(letter).visibility==="hidden"'));
 await tap('#returnRoom');
 const escape=ime=>ev('letter.dispatchEvent(new KeyboardEvent("keydown",{bubbles:true,key:"Escape",isComposing:'+ime+'}))');
 await escape(true);assert.ok(await ev('document.body.classList.contains("writingFocus")'));
 await escape(false);assert.ok(await ev('!document.body.classList.contains("writingFocus")&&!curtain.open'));
 assert.deepEqual(await selection(),original);
 await tap('#focusLetter');await tap('[data-page=calendar]');
 assert.ok(await ev('!document.body.classList.contains("writingFocus")&&home.dataset.section==="calendar"'));
 await tap('[data-page=write]');
 assert.match(await content('#draftState'),/未保存/);await tap('#storeLetter');await confirm();await waitFor('draftState.textContent.includes("已收藏")');assert.match(await content('#draftState'),/已收藏/);
 await input('#letter','正在改的草稿');assert.match(await content('#draftState'),/未保存/);
 await tap('[data-page=keeps]');
 assert.ok(await ev('!organize.hidden&&!filters.hidden&&!searchBox.hidden'));
 for(const [view,hint] of [['archive','没有归档'],['pinned','没有置顶'],['bin','回收站是空的']]){
   await tap('[data-view-key='+view+']');assert.ok((await content('#list')).includes(hint));
 }
 await tap('[data-view-key=all]');await input('#query','散步');
 assert.ok((await content('#list')).includes('没有符合'));await tap('.blank button');
 assert.equal(await value('#query'),'');
 await tap('.tagNote');await input('#content input','☕ 晚归');await confirm();await waitFor('!!document.querySelector(".tag")');
 await input('#query','晚归');assert.equal(await content('.tag'),'☕ 晚归');
 await input('#kindFilter','你');assert.equal(await ev('document.querySelectorAll(".kept").length'),0);
 await tap('#clearFilters');await input('#dayFilter','1999-01-02');assert.equal(await ev('document.querySelectorAll(".kept").length'),0);
 await tap('#clearFilters');await shot('tags',.58);
 await tap('.pinNote');await waitFor('document.querySelector(".pinNote")?.textContent==="取消置顶"');
 await tap('.archiveNote');await waitFor('!document.querySelector(".kept")');
 await tap('[data-view-key=active]');assert.match(await content('#list'),/都已归档/);
 await tap('.blank button');assert.equal(await content('.tag'),'☕ 晚归');
 await input('#retention','7');await tap('.batchToggle');await tap('.kept input');await tap('.batchDelete');await confirm();
 await waitFor('!document.querySelector(".kept")');assert.equal(await ev('backup.disabled'),true);
 await tap('[data-view-key=all]');assert.match(await content('#list'),/都在回收站/);
 await tap('.blank button');await tap('.restoreNote');await waitFor('!document.querySelector(".kept")');
 await tap('[data-view-key=pinned]');await tap('.archiveNote');await waitFor('document.querySelector(".archiveNote")?.textContent==="归档"');
 await tap('[data-view-key=active]');assert.equal(await content('.tag'),'☕ 晚归');
 await tap('.resumeLetter');await tap('#x');assert.equal(await value('#letter'),'正在改的草稿');
 await tap('.resumeLetter');await confirm();assert.equal(await value('#to'),'自己 🐈');assert.match(await value('#letter'),/^明天/);
 const draft=async()=>{
   await tap('#draft');await ev('document.querySelectorAll("#content input").forEach(e=>e.value="letter-fixture-only")');await confirm();
 };
 await draft();await waitFor('draft.textContent==="已加密暂存"');
 await tap('#focusLetter');await tap('#draft');assert.ok(await ev('modal.open'));
 await tap('#x');await tap('#focusLetter');assert.ok(await ev('draft.textContent==="已加密暂存"'));
 await tap('#draft');await tap('#modalActions button');
 await tap('[data-page=now]');await input('#message','新的一段');await tap('#say');await tap('#turnLetter');await confirm();
 await again();assert.deepEqual(await selections(),[false]);await tap('#x');
 await tap('[data-page=keeps]');await tap('.resumeLetter');await confirm();
 await again();assert.deepEqual(await selections(),[true]);await confirm();
 await draft();await waitFor('!!document.querySelector("#content .copy")');await confirm();
 await waitFor('draft.textContent==="已加密暂存"');await again();assert.deepEqual(await selections(),[true]);
 await tap('#x');await tap('#end');await confirm();
 await tap('#settings');await tap('button[data-font=larger]');await tap('#contrastSwitch');assert.ok(await ev('document.body.classList.contains("contrast")'));
 await tap('[data-page=now]');await shot('large',.62);
 for(const [w,h] of [[1440,900],[1040,680],[840,620],[760,550],[390,844],[320,680]]){
   await resize(w,h);await wait(30);
   for(const page of ['now','write','keeps','calendar','preferences']){
     await tap('[data-page='+page+']');await fit();
     const [outer,client]=await ev('[document.querySelector(".paper").scrollWidth,document.querySelector(".paper").clientWidth]');
     assert.ok(outer<=client+1,'panel width '+[page,w,h,outer,client].join(' '));
     if(page==='write'){
       await tap('#focusLetter');await fit();
       assert.ok(await ev('letter.clientHeight>=innerHeight*.48&&draft.getBoundingClientRect().bottom<=innerHeight&&focusLetter.getBoundingClientRect().top>=0&&home.scrollWidth<=innerWidth+1'),'focus layout '+[w,h]);
       await tap('#focusLetter');
     }
     if(page==='now' && w===840)await shot('narrow',.73);
     if(w===320&&page==='keeps')await shot('tags-small',.85);
   }
 }
 console.log('OK writing focus, privacy, selection, IME, draft status, tag, local date, restore, 5 pages x 6 sizes at maximum type');
}).catch(e=>{console.error(e.message.slice(0,320));process.exitCode=1});
