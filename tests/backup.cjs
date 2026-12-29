// Use only a private temporary profile, generated keys and disposable test notes.
const browser=require('./browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
browser(async({openCollection,waitFor,call,ev,load,wait,resize,errors})=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ld-backup-test-'));
 const pwd=crypto.randomBytes(24).toString('base64');
 const testText='收藏临时测试 A != <svg onload=...> ☔️';
 const check=async(fn)=>{for(let i=0;i<120;i++){if(await fn())return;await wait(45)}throw Error('Timeout: '+fn.toString().slice(0,160))};
 const hit=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const ok=()=>hit('#modalActions .primary');
 const count=()=>ev('document.querySelectorAll(".kept").length');
 const enter=s=>ev('document.querySelectorAll("#content input[type=password]").forEach(f=>f.value='+JSON.stringify(s)+')');
 const upload=async file=>{
    const {root}=await call('DOM.getDocument');
    const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'#content input[type=file]'});
    await call('DOM.setFileInputFiles',{nodeId,files:[file]});
 };
 try{
   await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir},null);
   await load('out/Windows/Liudeng.html');await openCollection();await hit('[data-page=write]');
   await ev('(()=>{const t=document.querySelector("#letter");t.value='+JSON.stringify(testText)+';t.oninput()})()');
   await hit('#storeLetter');await ok();await waitFor('draftState.textContent.includes("已收藏")');await hit('[data-page=keeps]');
   assert.equal(await count(),1);
   const backup=async n=>{
     await hit('#backup');await enter(pwd);await ok();
     // The browser can create the final path before the last bytes arrive.
     let source;
     await check(()=>{
       source=fs.readdirSync(dir).find(s=>s.endsWith('.liudeng')&&!s.startsWith('saved'));
       if(!source)return false;
       try{return JSON.parse(fs.readFileSync(path.join(dir,source),'utf8')).format==='liudeng-1'}
       catch{return false}
     });
     await waitFor('!modal.open');
     const out=path.join(dir,'saved'+n+'.liudeng');fs.renameSync(path.join(dir,source),out);
     return out;
   };
   const f=await backup(1),g=await backup(2);
   const data=fs.readFileSync(f,'utf8'),other=fs.readFileSync(g,'utf8');
   assert.ok(!data.includes('收藏临时测试'));assert.notEqual(data,other);
   assert.notEqual(JSON.parse(data).iv,JSON.parse(other).iv);assert.notEqual(JSON.parse(data).salt,JSON.parse(other).salt);
   await hit('.deleteNote');await ok();await check(async()=>await count()===0);assert.equal(await count(),0);
   await hit('#import');await upload(f);await enter(pwd+'?');await ok();
   const failed=()=>ev('document.querySelector("#content p[role=alert]")?.textContent?.includes("未导入")');
   await check(failed);assert.equal(await count(),0);await hit('#x');
   const broken=path.join(dir,'saved-invalid.liudeng');fs.writeFileSync(broken,'{}');
   await hit('#import');await upload(broken);await enter(pwd);await ok();await check(failed);assert.equal(await count(),0);await hit('#x');
   await hit('#import');await upload(f);await enter(pwd);await ok();
   await check(()=>ev('document.querySelector("#dialogTitle").textContent.includes("合并")'));assert.equal(await count(),0);await ok();await check(async()=>await count()===1);assert.equal(await count(),1);
   assert.equal(await ev('document.querySelector(".kept .body").textContent'),testText);
   await hit('#import');await upload(g);await enter(pwd);await ok();
   await check(()=>ev('!document.querySelector("#modal").open'));assert.equal(await count(),1);
   // A synthetic liudeng-1 file generated independently of the client.
   const fixture=rows=>{
     const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12);
     const key=crypto.pbkdf2Sync(pwd,salt,600000,32,'sha256');
     const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
     const bytes=Buffer.concat([cipher.update(JSON.stringify(rows)),cipher.final(),cipher.getAuthTag()]);
     return JSON.stringify({format:'liudeng-1',salt:salt.toString('base64'),iv:iv.toString('base64'),data:bytes.toString('base64')});
   };
   const rows=Array.from({length:401},(_,time)=>({time,kind:'你',text:'fixture-'+time+'!'}));
   const large=path.join(dir,'saved-large.liudeng');
   fs.writeFileSync(large,fixture(rows));
   await hit('#import');await upload(large);await enter(pwd);await ok();
   await waitFor('dialogTitle.textContent.includes("401")');await ok();
   await waitFor('document.querySelectorAll(".kept").length===50');
   await hit('#list > button');assert.equal(await count(),100);
   const tag=async value=>{
     await hit('#list .kept:nth-child(80) .tagNote');
     await ev('document.querySelector("#content input").value='+JSON.stringify(value));await ok();
     await waitFor('!modal.open');
   };
   for(const [w,h] of [[1280,810],[390,844]]){
     await resize(w,h);await wait(150);
     const y=await ev('(()=>{const b=list.children[79].querySelector(".tagNote");b.scrollIntoView({block:"center"});b.focus({preventScroll:true});return b.getBoundingClientRect().top})()');
     const text=await ev('list.children[79].querySelector(".body").textContent');
     await tag('散步-'+w);await wait(80);
     assert.equal(await count(),100);
     assert.equal(await ev('document.activeElement.closest(".kept")?.querySelector(".body").textContent'),text);
     assert.ok(Math.abs(await ev('document.activeElement.getBoundingClientRect().top')-y)<2);
     await hit('#list .kept:nth-child(80) .pinNote');
     await waitFor('document.activeElement===list.firstElementChild.querySelector(".pinNote")');
     assert.equal(await ev('list.firstElementChild.querySelector(".body").textContent'),text);
     assert.ok(await ev('document.activeElement.getBoundingClientRect().bottom<innerHeight'));
     await hit('.pinNote');await waitFor('document.activeElement===list.children[79]?.querySelector(".pinNote")');
     assert.equal(await count(),100);
     const before=await ev('(()=>{const b=list.children[79].querySelector(".deleteNote");b.scrollIntoView({block:"center"});return b.getBoundingClientRect().top})()');
     await hit('#list .kept:nth-child(80) .deleteNote');await ok();await waitFor('!undo.hidden');
     assert.ok(await ev('list.contains(undo)&&document.activeElement===undo'));
     assert.ok(Math.abs(await ev('undo.getBoundingClientRect().top')-before)<2);
     await hit('#undo');await waitFor('undo.hidden');
     assert.equal(await ev('document.activeElement.closest(".kept")?.querySelector(".body").textContent'),text);
     assert.ok(Math.abs(await ev('document.activeElement.getBoundingClientRect().top')-before)<2);
     assert.ok(await ev('archiveActions.contains(undo)&&!list.querySelector(".savedUndo")'));
     assert.equal(await count(),100);
   }
   await ev('query.value="散步-390";query.oninput()');assert.equal(await count(),1);
   await hit('.tagNote');await ev('document.querySelector("#content input").value="傍晚"');await ok();
   await waitFor('!!document.querySelector(".savedMoved button")');assert.equal(await count(),0);
   await hit('.savedMoved button');
   assert.equal(await ev('document.activeElement.closest(".kept")?.querySelector(".tag").textContent'),'傍晚');
   assert.equal(await count(),100);
   await ev('query.value="fixture-";query.oninput()');assert.equal(await count(),50);
   await hit('.batchToggle');await hit('.kept input');
   assert.ok(await ev('organize.textContent.includes("切换筛选会清空选择")'));
   await ev('query.value="fixture";query.oninput()');assert.ok(!await ev('document.querySelector(".kept input:checked")'));
   await hit('.batchToggle');
   await hit('.deleteNote');await ok();await waitFor('list.contains(undo)');
   await ev('query.value="fixture-0!";query.oninput()');
   assert.ok(await ev('archiveActions.contains(undo)&&!undo.hidden&&!list.querySelector(".savedUndo")'));
   await hit('#undo');await waitFor('undo.hidden');
   assert.equal(await ev('query.value'),'fixture-0!');
   console.log('OK row 80, scroll and focus after tagging, pin, unpin, inline undo, filtered edit and batch reset');
   assert.equal(await count(),1);
   assert.equal(await ev('document.querySelector(".kept .body").textContent'),'fixture-0!');
   await ev('retention.value="30";retention.onchange()');
   await hit('.deleteNote');await ok();await waitFor('!document.querySelector(".kept")');
   assert.ok(await ev('undo.hidden'));
   const clean=JSON.parse(fs.readFileSync(await backup(3),'utf8'));
   const decode=x=>Buffer.from(x,'base64'),payload=decode(clean.data);
   const unpack=crypto.createDecipheriv('aes-256-gcm',crypto.pbkdf2Sync(pwd,decode(clean.salt),600000,32,'sha256'),decode(clean.iv));
   unpack.setAuthTag(payload.subarray(-16));
   const exported=JSON.parse(Buffer.concat([unpack.update(payload.subarray(0,-16)),unpack.final()]));
   assert.equal(exported.length,401);assert.ok(!exported.some(r=>r.expires||r.text==='fixture-0!'));
   await hit('[data-view-key=bin]');await hit('.deleteNote');await ok();await waitFor('!document.querySelector(".kept")');
   await hit('#settings');assert.ok(await ev('preferences.textContent.includes("已请求导出")&&preferences.textContent.includes("尚未确认")'));
   // Export a real check-in, edit it in place, then try every restore choice.
   await hit('[data-page=now]');await hit('#homeFaces [data-feeling="2"]');
   await ev('moodNote.value="傍晚散步 <svg>"');await hit('#saveMood');await waitFor('!modal.open');
   await hit('[data-page=keeps]');await hit('#clearFilters');
   const checkin=await backup(4);await waitFor('!modal.open');
   const edit=async()=>{
     await hit('[data-page=calendar]');await hit('.editMood');
     await hit('#content [data-feeling="1"]');await ev('moodNote.value="天放晴了"');
     await hit('#saveMood');await waitFor('!modal.open');await hit('[data-page=keeps]');
   };
   const review=async()=>{
     await hit('#import');await upload(checkin);await enter(pwd);await ok();
     await waitFor('!!document.querySelector("#moodVersion")');
     assert.ok(await ev('content.textContent.includes("天放晴了")&&content.textContent.includes("傍晚散步 <svg>")&&!content.querySelector(".copy svg")'));
     assert.equal(await ev('moodVersion.value'),'local');
     assert.ok(await ev('moodVersion.getBoundingClientRect().bottom<=modalActions.getBoundingClientRect().top'));
   };
   const checkins=async n=>{
     await hit('[data-page=calendar]');
     assert.equal(await ev('document.querySelectorAll(".moodRow").length'),n);
     assert.equal(await ev('Array.from(document.querySelectorAll(".totals b"),b=>+b.textContent).reduce((a,b)=>a+b,0)'),n);
     await hit('[data-page=keeps]');
   };
   await resize(320,568);await edit();
   const original=await ev('localStorage.getItem("liudeng.win.shelf.1")');
   await review();await ev('moodVersion.value="both";moodVersion.onchange()');await hit('#x');
   await review();await ok();await waitFor('toast.textContent==="已保留本机记录"');
   assert.equal(await ev('localStorage.getItem("liudeng.win.shelf.1")'),original);await checkins(1);
   await review();await ev('moodVersion.value="backup";moodVersion.onchange()');await ok();
   await waitFor('list.textContent.includes("傍晚散步")&&!list.textContent.includes("天放晴了")');await checkins(1);
   await edit();await review();await ev('moodVersion.value="both";moodVersion.onchange()');await ok();
   await waitFor('list.textContent.includes("傍晚散步")&&list.textContent.includes("天放晴了")');await checkins(2);
   await hit('#import');await upload(checkin);await enter(pwd);await ok();await waitFor('!modal.open');await checkins(2);
   const seed=async records=>{
     await hit('[data-page=keeps]');await hit('#lockShelf');
     await ev('window.beforeSave='+JSON.stringify(fixture(records))+';localStorage.setItem("liudeng.win.shelf.1",beforeSave)');
     await openCollection(pwd);await hit('[data-page=write]');
   };
   const pair=[1,2].map(time=>({time,kind:'心情',text:'2026-01-10 · 安心\n本机'+time}));
   const earlier=path.join(dir,'saved-pair.liudeng');
   fs.writeFileSync(earlier,fixture(pair.map(r=>({...r,text:r.text.replace('本机','备份')}))));
   await seed(pair);await hit('[data-page=keeps]');await hit('#import');await upload(earlier);await enter(pwd);await ok();
   await waitFor('!!document.querySelector("#moodVersion")');
   await ev('moodVersion.value="backup";moodVersion.onchange()');await hit('.reviewNav button:last-child');
   assert.equal(await ev('moodVersion.value'),'local');
   await ev('moodVersion.value="both";moodVersion.onchange()');
   assert.ok(await ev('versionHelp.innerText.includes("计入心情日历")'));
   await hit('.reviewNav button:first-child');assert.equal(await ev('moodVersion.value'),'backup');await ok();
   await waitFor('document.querySelectorAll(".kept").length===3');
   assert.deepEqual(await ev('Array.from(list.querySelectorAll(".body"),e=>e.textContent.slice(-3)).sort()'),['备份1','备份2','本机2']);
   const variants=path.join(dir,'saved-variants.liudeng');
   fs.writeFileSync(variants,fixture([pair[0],{...pair[0],text:pair[0].text+'改'}]));
   await seed([pair[0]]);await hit('[data-page=keeps]');
   const importVariants=async()=>{
     await hit('#import');await upload(variants);await enter(pwd);await ok();
   };
   await importVariants();await waitFor('!!document.querySelector("#moodVersion")');
   assert.deepEqual(await ev('Array.from(moodVersion.options,o=>o.value)'),['local','both']);
   await ev('moodVersion.value="both";moodVersion.onchange()');await ok();await waitFor('document.querySelectorAll(".kept").length===2');
   const bothVersions=await ev('localStorage.getItem("liudeng.win.shelf.1")');
   await importVariants();await waitFor('!modal.open');
   assert.equal(await ev('localStorage.getItem("liudeng.win.shelf.1")'),bothVersions);
   const unchanged=()=>ev('letter.value==="星".repeat(9000)&&beforeSave===localStorage.getItem("liudeng.win.shelf.1")');
   const long=Array.from({length:66},(_,i)=>({kind:'未寄信',addr:0,text:'星'.repeat(8996)+String(i).padStart(4,'0'),time:1800000000000+i}));
   assert.equal(Buffer.byteLength(JSON.stringify(long)),1785499);
   await seed(long);await ev('letter.value="星".repeat(9000);letter.oninput()');
   await hit('#storeLetter');
   assert.ok(await ev('content.innerText.includes("容量不足")&&content.innerText.includes("信纸")'));
   await hit('#modalActions button');
   assert.ok(await ev('capacityDetails.innerText.includes("66 / 2000")&&capacityDetails.innerText.includes("1813 / 1800 KB")'));
   await ok();assert.ok(await unchanged());
   await seed(Array.from({length:2000},(_,time)=>({kind:'你',text:'test-'+time,time})));
   await hit('#storeLetter');assert.ok(await ev('content.innerText.includes("2000 条上限")'));await ok();
   await hit('[data-page=now]');await hit('#homeFaces button');await ev('moodNote.value="没有消失"');await hit('#saveMood');
   await waitFor('document.querySelector(".moodError").textContent.includes("2000 条上限")');
   assert.equal(await ev('moodNote.value'),'没有消失');await hit('#x');assert.ok(await unchanged());
   await seed(rows.slice(0,400));await hit('#storeLetter');
   assert.ok(await ev('content.textContent.includes("预计保存后 401 / 2000")'));await hit('#x');
   await hit('#storeLetter');await ev('localStorage.setItem("liudeng.win.shelf.1",'+JSON.stringify(data)+')');await ok();
   await waitFor('toast.textContent.includes("收藏已发生变化")');
   assert.equal(await ev('localStorage.getItem("liudeng.win.shelf.1")'),data);
   assert.equal(await ev('letter.value.length'),9000);
   console.log('OK byte limit at letter 67, count limit at 2000, retained text and concurrent changes');
   assert.deepEqual(errors,[]);
   console.log('OK edited check-ins, cancel, keep local, replace, keep both and repeat import');
   console.log('OK two exports, local browser download, different files, incorrect password, invalid backup, confirmed merge, exact Unicode, deduplication');
 }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
}).catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1});
