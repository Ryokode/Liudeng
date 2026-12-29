// Synthetic data only. Hold a real Web Lock so writes overlap deterministically.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({load,ev,waitFor,openCollection,wait})=>{
 const path='out/Windows/Liudeng.html';
 const tap=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const ok=()=>tap('#modalActions .primary');
 const write=()=>tap('[data-page=write]'),saved=()=>tap('[data-page=keeps]');
 const edit=text=>ev('letter.value='+JSON.stringify(text)+';letter.oninput()');
 const encrypted=()=>waitFor('draft.textContent==="已加密暂存"');
 const raw='localStorage.getItem("liudeng.draft.1.windows")';
 const unlock=async()=>{
   await tap('#draft');
   await ev('document.querySelectorAll("#content input").forEach(e=>e.value="test-only-draft")');
   await ok();
 };
 const hold=async()=>{
   await ev('navigator.locks.request("liudeng.draft.1.windows",()=>new Promise(r=>window.releaseWrite=r));void 0');
   await waitFor('typeof window.releaseWrite==="function"');
 };
 const pending=()=>waitFor('navigator.locks.query().then(q=>q.pending.some(x=>x.name==="liudeng.draft.1.windows"))');
 const release=()=>ev('window.releaseWrite();delete window.releaseWrite');
 const failWrites=()=>ev('window.realWrite=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException("fixture","QuotaExceededError")};void 0');
 const allowWrites=()=>ev('Storage.prototype.setItem=window.realWrite;delete window.realWrite');
 await load(path);await write();
 await edit('虚构信件一');await unlock();await encrypted();
 await hold();await edit('虚构信件二');await tap('#draft');await ok();
 await pending();await ok();
 assert.equal(await ev('draft.textContent'),'正在清除…');
 await edit('只留在纸上');await release();
 await waitFor('toast.textContent.includes("已清除")');
 assert.equal(await ev('letter.value'),'只留在纸上');
 const cleared=await ev(raw);
 await wait(620);assert.equal(await ev(raw),cleared);
 await load(path);await write();await unlock();await encrypted();
 assert.equal(await ev('letter.value'),'');
 // Freeze the debounce timer. Only a lifecycle flush can save these edits.
 await ev('window.realTimer=window.setTimeout;window.setTimeout=(f,ms,...args)=>realTimer(f,ms===550?60000:ms,...args);void 0');
 await edit('隐藏前的改动');
 await ev('Object.defineProperty(document,"hidden",{value:true,configurable:true});document.dispatchEvent(new Event("visibilitychange"));delete document.hidden');
 await encrypted();await tap('#returnRoom');
 await edit('离开前的改动');
 assert.equal(await ev('window.dispatchEvent(new Event("beforeunload",{cancelable:true}))'),false);
 await encrypted();await ev('window.setTimeout=realTimer;delete window.realTimer');
 await load(path);await write();await unlock();await waitFor('!!document.querySelector("#content .copy")');
 assert.equal(await ev('document.querySelector("#content .copy").textContent.trim()'),'离开前的改动');
 await ok();await encrypted();
 // A newer edit must survive a pagehide while the older write waits for a lock.
 await hold();await edit('较早版本');await pending();
 await ev('to.value="小雨";letter.value="最后一行🐈";letter.oninput();window.dispatchEvent(new Event("pagehide"))');
 assert.deepEqual(await ev('[letter.value,to.value,draft.textContent]'),['','','加密草稿']);
 const previous=await ev(raw);
 await release();await waitFor(raw+'!=='+JSON.stringify(previous));
 assert.ok(!await ev('/最后一行|小雨|test-only-draft/.test(JSON.stringify(localStorage))'));
 await load(path);await write();await unlock();await waitFor('!!document.querySelector("#content .copy")');
 assert.equal(await ev('document.querySelector("#content .copy").textContent'),'小雨\n最后一行🐈');
 await ok();await encrypted();
 // A competing window's revision wins even if a clear was already confirmed.
 await hold();await edit('其他编辑');await tap('#draft');await ok();await pending();await ok();
 await ev('localStorage.setItem("liudeng.draft.1.windows",'+JSON.stringify(cleared)+')');
 await release();await waitFor('toast.textContent.includes("清除失败")');
 assert.equal(await ev(raw),cleared);
 assert.equal(await ev('letter.value'),'其他编辑');
 await unlock();await encrypted();
 const paused=await ev(raw);
 await edit('暂停前未写入');await tap('#draft');await tap('#modalActions button');
 await ev('window.dispatchEvent(new Event("pagehide"))');await wait(620);
 assert.equal(await ev(raw),paused);
 console.log('OK blocked draft clear, late edits, final snapshot, privacy, conflicts and pause');

 await load(path);await openCollection();await write();
 const store=async text=>{
   await edit(text);await tap('#storeLetter');await ok();await waitFor('draftState.dataset.state==="saved"');
 };
 await ev('to.value="A🐈";to.oninput()');await store('正文');
 await saved();await tap('.tagNote');
 await ev('document.querySelector("#content input").value="原始标签"');await ok();await waitFor('!!document.querySelector(".tag")');
 await tap('#settings');await tap('#language');await write();
 await tap('#storeLetter');await ok();await saved();
 const count='document.querySelectorAll(".kept").length';
 assert.equal(await ev(count),1);
 assert.equal(await ev('document.querySelector(".kept .body").textContent'),'给 A🐈\n\n正文');
 assert.equal(await ev('draftState.dataset.state'),'saved');
 await tap('.resumeLetter');assert.equal(await ev('modal.open'),false);
 await store('不重复');await saved();
 await ev('retention.value="7";retention.onchange()');
 const select=async()=>{
   await tap('.batchToggle');await ev('document.querySelectorAll(".kept input").forEach(e=>e.click())');
 };
 await select();await tap('.batchDelete');await ok();await waitFor(count+'===0');
 await write();await store('正文');await saved();
 const bin=()=>tap('[data-view-key=bin]');
 await bin();await select();
 const restore=()=>tap('#organize .libraryRow:last-child button');
 await restore();
 assert.match(await ev('content.textContent'),/To restore: 1 .*Trash: 1/);
 await tap('#x');assert.equal(await ev(count),2);
 await restore();await failWrites();await ok();await waitFor('toast.textContent.includes("Reopen your collection")');
 await allowWrites();assert.equal(await ev(count),2);
 await restore();await ok();await waitFor(count+'===1');
 assert.equal(await ev('document.querySelector(".kept .body").textContent'),'给 A🐈\n\n正文');
 await tap('.restoreNote');assert.equal(await ev(count),1);
 await tap('#lockShelf');await openCollection();await saved();await tap('[data-view-key=all]');
 assert.equal(await ev(count),2);
 assert.ok(await ev('list.textContent.includes("不重复")'));
 await bin();assert.equal(await ev(count),1);
 assert.equal(await ev('document.querySelector(".tag").textContent'),'原始标签');
 console.log('OK bilingual letter identity, mixed restore preview, cancellation and durable partial restore');
}).catch(error=>{console.error(error);process.exitCode=1});
