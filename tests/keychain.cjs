// Test-only Keychain bridge. No system password store or network is used.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const {mock,firstPass,secondPass,seal,item,login,password,syncPass}=require('./davfixture.cjs');
const fixture=String.raw`
window.calls=[];window.slots=new Map();window.copies={draft:'',note:'',backup:''};
const savedBridge=webkit.messageHandlers.ldShelf.postMessage;
webkit.messageHandlers.ldShelf.postMessage=async p=>{
 if(p.action==='export'){if(window.rejectExport)return 'cancel';copies.backup=p.box;return 'saved'}
 for(const name of ['draft','note']){
   if(p.action===name+'Read')return copies[name];
   if(p.action===name+'Write'){copies[name]=p.box;return 'saved'}
 }
 return savedBridge(p)
};
webkit.messageHandlers.ldPassphrase={postMessage:async p=>{
 if(!p.action){calls.push('cancel');return {status:'cancelled'}}
 if(!['saved','write','letter','sync','backup'].includes(p.slot))throw Error('unexpected scope');
 calls.push(p.action+'-'+p.slot);
 if(window.refuse)return {status:'cancelled'};
 if(p.action==='remember'){slots.set(p.slot,{value:p.value,salt:p.salt});return {status:'saved'}}
 if(p.action==='forget'){slots.delete(p.slot);return {status:'removed'}}
 if(p.value||p.action!=='unlock')throw Error('unexpected data');
 if(window.blockNext){blockNext=false;await new Promise(r=>window.releaseReply=r)}
 const row=slots.get(p.slot);
 if(!row||row.salt!==p.salt)return {status:'missing'};
 const data=new TextEncoder().encode(row.value);
 const seed=await crypto.subtle.importKey('raw',data,'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,
   salt:Uint8Array.from(atob(row.salt),x=>x.charCodeAt(0))},seed,256);
 return {status:'key',key:btoa(String.fromCharCode(...new Uint8Array(bits)))}
}};
window.chooseBackup=box=>{
 const files=new DataTransfer();
 files.items.add(new File([box],'fiction.liudeng',{type:'application/octet-stream'}));
 document.querySelector('#content input[type=file]').files=files.files;
};`;
run(async({call,load,ev,wait,waitFor,fit,resize})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:mock+fixture});
 const tap=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
 const ok=()=>tap('#modalActions .primary');
 const enter=s=>ev('document.querySelectorAll("#content input[type=password]").forEach(x=>x.value='+JSON.stringify(s)+')');
 const see=s=>waitFor('!!document.querySelector('+JSON.stringify(s)+')');
 const untilDone=()=>waitFor('!modal.open');
 const use=async()=>{await see('#useKeychain');await tap('#useKeychain')};
 const remember=async()=>{await see('#rememberKeychain');assert.ok(await ev('!rememberKeychain.checked'));await tap('#rememberKeychain')};
 const unlock=async()=>{await tap('[data-page=keeps]');await tap('#list .primary');await see('#content input[type=password]')};
 const set=(id,t)=>ev('document.getElementById("'+id+'").value='+JSON.stringify(t)+';true');
 const put=async text=>{await set('message',text);await ev('message.oninput()')};
 await load('out/client/mac.html');await resize(900,560);await tap('#settings');
 await see('#manageKeychain');assert.deepEqual(await ev('calls'),[]);
 await unlock();await remember();await enter(firstPass);await tap('#x');
 assert.deepEqual(await ev('calls'),[]);
 await unlock();await enter(firstPass);await remember();await ok();await untilDone();
 assert.deepEqual(await ev('calls'),['remember-saved']);
 await tap('#lockShelf');await unlock();await remember();await enter('wrong-password');await ok();
 await waitFor('content.innerText.includes("不匹配")');
 assert.equal(await ev('calls.length'),1);
 await ev('window.refuse=true');await use();await waitFor('phraseStatus.textContent.includes("取消")');
 assert.ok(await ev('modal.open&&lockShelf.hidden'));
 await ev('refuse=false;window.blockNext=true');await use();await waitFor('!!window.releaseReply');
 await tap('#x');await ev('releaseReply()');await wait(200);
 assert.ok(await ev('calls.includes("cancel")&&lockShelf.hidden&&!modal.open'));
 await unlock();await use();await untilDone();
 assert.equal(await ev('calls.filter(x=>x==="remember-saved").length'),1);
 // Independent input and letter slots unlock with different secrets.
 await tap('[data-page=now]');await put('输入框中的虚构内容');await tap('#noteDraft');
 await enter(secondPass);await remember();await ok();await waitFor('slots.has("write")');
 await put('');await tap('#noteDraft');await use();await see('#content .copy');
 assert.ok(await ev('content.innerText.includes("输入框中的虚构内容")'));await tap('#x');
 await tap('[data-page=write]');await set('letter','信纸虚构内容');await ev('letter.oninput()');
 await tap('#draft');await enter('fixture-letter-only');await remember();await ok();await waitFor('slots.has("letter")&&!modal.open');
 await waitFor('draft.textContent==="已加密暂存"');
 await tap('#draft');await tap('#modalActions button:first-child');await tap('#draft');await use();
 await see('#content .copy');assert.ok(await ev('content.innerText.includes("信纸虚构内容")'));await tap('#x');
 // A cancelled export must not replace the last saved password.
 await tap('[data-page=now]');await tap('#homeFaces [data-feeling="1"]');await tap('#saveMood');await untilDone();
 await tap('[data-page=keeps]');await ev('window.rejectExport=true');
 await tap('#backup');await enter('fixture-export-only');await remember();await ok();await untilDone();
 assert.equal(await ev('slots.has("backup")'),false);
 await ev('rejectExport=false');await tap('#backup');await enter('fixture-export-only');await remember();await ok();await untilDone();
 await tap('#settings');await tap('#verifyBackup');await use();
 assert.ok(await ev('phraseStatus.textContent.includes("选择")&&!document.querySelector("#rememberKeychain")'));
 const foreign=await seal([item(2)],'different-fixture');
 await ev('chooseBackup('+JSON.stringify(foreign)+')');await use();
 await waitFor('phraseStatus.textContent.includes("没有匹配")');
 await ev('chooseBackup(copies.backup)');await use();await waitFor('dialogTitle.textContent.includes("备份可以读取")');
 await tap('#x');
 // Create a cloud file only after preview. Do not persist the WebDAV
 // credential, or a sync passphrase for a cancelled new file.
 const connect=async automatic=>{
   if(automatic){await tap('#autoSync');await ok()}else await tap('#cloudSync');
   await tap('#content [data-value=other]');await set('davURL','https://dav.example.invalid/demo/');
   await set('davAccount',login);await set('davPassword',password);
   assert.equal(await ev('!!document.getElementById("rememberKeychain")'),false);
   await ok();await see('#davKey');
 };
 await connect(false);await enter(syncPass);await remember();await ok();await see('#syncConfirm');await tap('#x');
 assert.ok(await ev('!slots.has("sync")&&!peer.writes'));
 await connect(false);await enter(syncPass);await remember();await ok();await see('#syncConfirm');await ok();await see('.syncOutcome');await ok();
 assert.ok(await ev('slots.size===5&&peer.writes===1&&slots.get("sync").value==="'+syncPass+'"'));
 await connect(true);await use();await see('#syncConfirm');await ok();await see('.syncOutcome');await ok();
 assert.ok(await ev('autoSync.checked&&mockProfile&&!peer.invalid'));
 await tap('[data-page=keeps]');await tap('#lockShelf');await unlock();
 const checks=await ev('calls.length');
 await use();await untilDone();await tap('#settings');await waitFor('autoStatus.textContent.includes("上次检查")');
 assert.equal(await ev('calls.length'),checks+1);
 assert.ok(await ev('!/(fixture|app-password|虚构)/.test(JSON.stringify(localStorage)+JSON.stringify(sessionStorage)+mockProfile+mockShelf+peer.box+JSON.stringify(copies))'));
 await tap('#autoSync');await waitFor('!autoSync.checked');await tap('#manageKeychain');
 await fit();await tap('[data-phrase=sync]');await ev('refuse=true');await ok();
 await waitFor('content.innerText.includes("未能移除")');assert.ok(await ev('slots.size===5'));
 await ev('refuse=false');await ok();await untilDone();
 assert.ok(await ev('slots.size===4&&!slots.has("sync")&&slots.has("saved")'));
 await tap('#language');await tap('#manageKeychain');await fit();
 assert.ok(await ev('!/[\u4e00-\u9fff]/.test(content.innerText)&&dialogTitle.textContent.includes("Keychain")'));
 await tap('#x');await tap('[data-page=keeps]');await tap('#lockShelf');await unlock();await fit();
 assert.ok(await ev('useKeychain.innerText.includes("Keychain")&&!rememberKeychain.checked'));
 await load('out/client/android.html');await tap('#settings');
 assert.ok(await ev('!document.getElementById("manageKeychain")&&!calls.length'));
 console.log('OK five optional Mac Keychain slots, cancellation, manual fallback, backup binding, cloud creation, automatic unlock and scoped deletion');
}).catch(e=>{console.error(e.stack.slice(0,670));process.exitCode=1});
