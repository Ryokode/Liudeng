// Real page, real encrypted records and a synthetic WebDAV peer. Network
// access is denied by the test harness even if a mock were to be bypassed.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const {seal,unseal,revise,login,password,syncPass,firstPass,secondPass,mood,edit,trash,item,mock}=require('./davfixture.cjs');
run(async({call,ev,load,openCollection,resize,wait,waitFor,fit})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:mock});
 const tap=selector=>ev('document.querySelector('+JSON.stringify(selector)+').click()');
 const ok=()=>tap('#modalActions .primary');
 const field=(id,value)=>ev('document.getElementById("'+id+'").value='+JSON.stringify(value)+';true');
 const see=id=>waitFor('!!document.getElementById("'+id+'")');
 const lock=async()=>{await tap('[data-page=keeps]');await tap('#lockShelf');await tap('#settings')};
 const open=async(localPass=firstPass)=>{await openCollection(localPass);await tap('#settings')};
 const setup=async()=>{
   await tap('#autoSync');await see('autoConsent');
   assert.ok(await ev('!autoSync.checked&&autoConsent.textContent.includes("加密保存")&&autoConsent.textContent.includes("应用密码")'));
   await ok();await see('davAccount');
   assert.ok(await ev('!document.querySelector("#davRemember")'));
   await tap('#content [data-value=other]');
   await field('davURL','https://dav.example.invalid/demo/');await field('davAccount',login);
   await field('davPassword',password);await ok();await see('davKey');
   await field('davKey',syncPass);
   if(await ev('!!document.getElementById("davAgain")'))await field('davAgain',syncPass);
   await ok();await see('syncConfirm');
 };
 const finish=async()=>{await ok();await waitFor('!!document.querySelector(".syncOutcome")');await ok()};
 const key='liudeng.android.shelf.1',profile=key+'.auto.1';
 const get=name=>ev('localStorage.getItem("'+name+'")');
 const put=(name,b)=>ev('localStorage.setItem("'+name+'",'+JSON.stringify(b)+')');
 const peer=b=>ev('peer.box='+JSON.stringify(b)+';true');
 const phone='out/client/android.html';
 const local=await seal([item(1),mood,trash],firstPass);
 await resize(320,640);await load(phone);await put(key,local);await open();
 assert.ok(await ev('!autoSync.checked&&!autoSync.disabled&&peer.attempts===0'));
 await tap('#autoSync');await fit();await tap('#x');
 assert.equal(await get(profile),null);
 assert.ok(await ev('!autoSync.checked&&peer.attempts===0'));
 await setup();await fit();await tap('#x');
 assert.equal(await get(profile),null);
 assert.ok(await ev('!autoSync.checked&&peer.writes===0'));
 await setup();
 await tap('#content summary');await waitFor('!!document.querySelector(".syncList input")');
 await tap('.syncList input');await finish();
 assert.ok(await ev('autoSync.checked&&peer.writes===1&&!peer.invalid'));
 const first=await ev('peer.box'),encrypted=await get(profile);
 assert.equal(JSON.parse(encrypted).format,'liudeng-auto-1');
 assert.deepEqual(JSON.parse(JSON.stringify(await unseal(first,syncPass))),[mood]);
 assert.equal(await get(key),local);
 assert.ok(!/fixture|app-password|虚构|example.invalid|选择项/.test(await ev('JSON.stringify(localStorage)+JSON.stringify(sessionStorage)')));
 assert.ok(!encrypted.includes(btoa(login+':'+password)));
 // The same device relaunches. No connection, provider details or background
 // upload before unlock. Another device has added a row and edited a mood.
 await load(phone);await tap('#settings');
 await peer(await revise(first,()=>[edit,item(88)]));
 assert.ok(await ev('autoSync.checked&&!settingsBody.innerText.includes("example.invalid")&&peer.attempts===0'));
 await tap('#cloudSync');await waitFor('!!document.querySelector("#content input[type=password]")');
 await ev('document.querySelector("#content input[type=password]").value="wrong-fixture-pass"');await ok();
 await waitFor('content.innerText.includes("不匹配")');await tap('#x');
 assert.equal(await ev('peer.attempts'),0);
 await open();
 await ev('roomPause()');await wait(1700);
 assert.ok(await ev('curtain.open&&peer.attempts===0'));
 await ev('roomResume()');await wait(150);
 assert.equal(await ev('peer.attempts'),0);
 await tap('#returnRoom');
 await waitFor('peer.read>=2&&autoStatus.textContent.includes("上次检查")');
 const accepted=await unseal(await get(key),firstPass);
 assert.ok(accepted.some(x=>x.text===item(88).text)&&accepted.some(x=>x.text===mood.text));
 assert.ok(!accepted.some(x=>x.text===edit.text));
 assert.ok(await ev('peer.writes===0&&autoStatus.textContent.includes("2 条差异")'));
 // A manual review uses safe defaults, including the previously skipped row.
 await tap('#cloudSync');await see('syncSend');
 assert.ok(await ev('!syncSend.checked&&syncVersion.value==="skip"'));
 await finish();
 const before=await ev('peer.attempts');
 const add=async text=>{
   await tap('[data-page=now]');await tap('#homeFaces [data-feeling="4"]');
   assert.ok(await ev('content.textContent.includes("自动同步已开启")&&!content.textContent.includes("不会联网发送")'));
   await field('moodNote',text);await tap('#saveMood');await waitFor('!modal.open');
 };
 await add('虚构新增甲');await wait(80);await add('虚构新增乙');await tap('#settings');
 assert.equal(await ev('peer.attempts'),before);
 await waitFor('peer.writes===1&&autoStatus.innerText.includes("上次检查")');
 const sent=await unseal(await ev('peer.box'),syncPass);
 assert.equal(sent.filter(e=>e.text.includes('虚构新增')).length,2);
 assert.ok(sent.some(x=>x.text===edit.text)&&!sent.some(x=>x.text===item(1).text||x.expires));
 assert.equal(await ev('peer.attempts'),before+4);
 // Simulate two minutes of suspended foreground time. Offline, background
 // and the privacy shield must each prevent a request. Only a conditional
 // GET is needed when both sides are unchanged.
 const base=await ev('peer.attempts');
 await ev('window.epoch=Date.now; Date.now=()=>epoch()+121000;Object.defineProperty(navigator,"onLine",{configurable:true,value:false});dispatchEvent(new Event("offline"))');
 await ev('roomPause();delete navigator.onLine;dispatchEvent(new Event("online"));true');
 await wait(125);assert.equal(await ev('peer.attempts'),base);
 await ev('roomResume()');await wait(125);assert.equal(await ev('peer.attempts'),base);
 await ev('returnRoom.click()');await waitFor('peer.hits===1');
 assert.equal(await ev('peer.attempts'),base+1);
 const safeProfile=await get(profile),saved=await get(key),previous=await ev('peer.box');
 await lock();await ev('peer.wait=true;delete peer.complete');await open();
 await waitFor('typeof peer.complete==="function"');
 await tap('#autoSync');await waitFor('!autoSync.checked&&!autoSync.disabled');
 assert.equal(await get(profile),null);
 await ev('peer.complete()');await wait(150);
 assert.ok(await ev('peer.cancelled===1&&!peer.invalid&&!document.getElementById("cloudForget")'));
 assert.equal(await get(key),saved);assert.equal(await ev('peer.box'),previous);
 await lock();await open();const afterOff=await ev('peer.attempts');await wait(1650);
 assert.equal(await ev('peer.attempts'),afterOff);
 // A damaged connection is never used or silently overwritten. The switch
 // still clears it, even when Saved is locked.
 const damaged=JSON.parse(safeProfile);
 damaged.data=(damaged.data[0]==='A'?'B':'A')+damaged.data.slice(1);
 await put(profile,JSON.stringify(damaged));await load(phone);await open();
 assert.ok(await ev('autoSync.checked&&autoStatus.textContent.includes("无法读取")&&peer.attempts===0'));
 await lock();await tap('#autoSync');await waitFor('!autoSync.checked');
 assert.equal(await get(profile),null);
 await put(profile,'x'.repeat(131073));await load(phone);await open();
 assert.ok(await ev('autoSync.checked&&autoStatus.textContent.includes("无法读取")&&peer.attempts===0'));
 await tap('#autoSync');await waitFor('!autoSync.checked&&!autoSync.disabled');
 assert.equal(await get(profile),null);assert.equal(await get(key),saved);
 // Do not silently recreate a missing file, retry a denied password or
 // proceed with a weak ETag. Manual cloud sync remains separately available.
 for(const [mode,message] of [['missing','未找到'],['denied','无权限'],['readonly','ETag']]){
   await put(profile,safeProfile);await load(phone);await peer(mode==='missing'?'':previous);
   if(mode==='denied')await ev('peer.error=401');
   if(mode==='readonly')await ev('peer.tag=""');
   await open();await waitFor('autoStatus.textContent.includes("已暂停")');
   assert.ok((await ev('autoStatus.textContent')).includes(message));
   await ev('roomPause();roomResume();returnRoom.click();window.dispatchEvent(new Event("online"))');
   assert.ok(await ev('peer.attempts===1&&peer.writes===0'));
   await tap('#cloudForget');await waitFor('!autoSync.checked');
   assert.equal(await get(profile),null);
 }
 // A saved connection can also be activated when both copies match.
 await resize(1280,800);await load('out/client/mac.html');
 await ev('mockShelf='+JSON.stringify(await seal([mood],secondPass))+';true');await peer(first);await open(secondPass);
 await setup();await finish();
 assert.ok(await ev('autoSync.checked&&!!mockProfile&&peer.writes===0'));
 // A stale window must not transmit a login after another window disconnects.
 const beforeStale=await ev('peer.stale=true;peer.attempts');
 await tap('#cloudSync');await waitFor('!!document.querySelector(".syncOutcome")');
 assert.ok(await ev('content.innerText.includes("已发生变化")'));
 assert.equal(await ev('peer.attempts'),beforeStale);
 await ok();await ev('peer.stale=false');
 // Use the actual Android ciphertext in the Mac bridge and return a new
 // encrypted entry to Android. A failed local save must be retried on unlock.
 const profileBeforeFailure=await ev('mockProfile');
 await peer(previous);await lock();await ev('peer.localFail=true');await open(secondPass);
 await waitFor('autoStatus.innerText.includes("本机保存失败")');
 assert.equal(await ev('mockProfile'),profileBeforeFailure);
 assert.equal((await unseal(await ev('mockShelf'),secondPass)).length,1);
 await lock();await ev('peer.localFail=false');await open(secondPass);
 await waitFor('autoStatus.innerText.includes("上次检查")');
 const macRows=await unseal(await ev('mockShelf'),secondPass);
 assert.equal(macRows.filter(r=>r.text.includes('虚构新增')).length,2);
 assert.equal(macRows.filter(r=>r.text===mood.text).length,1);
 assert.ok(!macRows.some(r=>r.text===edit.text));
 await add('虚构电脑新增');await tap('#settings');
 await waitFor('peer.writes===1&&autoStatus.innerText.includes("上次检查")');
 const fromMac=await ev('peer.box');
 assert.ok((await unseal(fromMac,syncPass)).some(r=>r.text.includes('虚构电脑新增')));
 await ev('peer.clearFail=true');await tap('#autoSync');
 await waitFor('autoStatus.innerText.includes("清除失败")');
 assert.ok(await ev('autoSync.checked&&!!mockProfile'));
 await ev('peer.clearFail=false');await tap('#autoSync');await waitFor('!autoSync.checked');
 assert.equal(await ev('mockProfile'),'');
 await load(phone);await put(key,saved);await put(profile,safeProfile);await peer(fromMac);await open();
 await waitFor('autoStatus.innerText.includes("上次检查")');
 const returned=await unseal(await get(key),firstPass);
 assert.equal(returned.filter(r=>r.text.includes('虚构电脑新增')).length,1);
 assert.equal(returned.filter(r=>r.text===item(1).text).length,1);
 assert.equal(await ev('peer.writes'),0);
 await tap('#autoSync');await waitFor('!autoSync.checked');
 await load('out/client/mac.html');
 await ev('mockShelf='+JSON.stringify(await seal([mood],firstPass))+';peer.profileFail=true;true');
 await peer(first);await open();await setup();await finish();
 assert.ok(await ev('!autoSync.checked&&!mockProfile&&peer.writes===0'));
 await tap('#language');await tap('#autoSync');await fit();
 assert.ok(await ev('autoConsent.textContent.includes("encrypt")&&!/[一-龥]/.test(autoConsent.textContent)'));
 // An empty first device can opt in before saving its first entry.
 await load('out/Windows/Liudeng.html');
 await open();await setup();
 assert.ok(await ev('!syncConfirm.disabled&&syncConfirm.innerText.includes("空文件")&&!peer.writes'));
 await finish();
 assert.ok(await ev('autoSync.checked&&peer.writes===1&&!peer.invalid'));
 assert.equal((await unseal(await ev('peer.box'),syncPass)).length,0);
 await tap('#autoSync');await waitFor('!autoSync.checked');
 console.log('OK opt-in, encrypted profile, safe preview, unlock/relaunch, two-way additions, pause, exclusions, lock, cancellation, storage errors and disconnect');
}).catch(error=>{console.error(error.stack.slice(0,820));process.exitCode=1});
