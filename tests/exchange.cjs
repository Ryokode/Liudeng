// The password below is a public test fixture. It is never used by either release.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const password='本地互通样例-☕-only-test',sample='互通测试 · 这是一份虚构便签。☕\n下一行保留换行和标点。';
const folder=path.join(__dirname,'build');fs.mkdirSync(folder,{recursive:true});
const reading=process.argv.includes('receive'),windows=process.argv.includes('--windows');
run(async({ev,load,call,wait})=>{
 const q=x=>'document.querySelector('+JSON.stringify(x)+')';
 const hit=x=>ev(q(x)+'.click()');
 const enter=()=>ev('document.querySelectorAll("#content input[type=password]").forEach(t=>t.value='+JSON.stringify(password)+')');
 const until=async f=>{for(let i=0;i<120;i++){if(await f())return;await wait(35)}throw Error('timeout')};
 const ok=()=>hit('#modalActions .primary');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ld-cross-'));
 try{
   await load(windows?'out/Windows/Liudeng.html':'out/留灯.html');
   if(windows){
     await hit('[data-page=keeps]');await hit('#list .primary');
     await until(()=>ev('document.querySelectorAll("#content input[type=password]").length===2'));
     await enter();await ok();await until(()=>ev('!document.querySelector("#modal").open'));
   }
   if(!reading){
     await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:tmp},null);
     await hit('[data-page=write]');
     await ev('(()=>{const t='+q('#letter')+';t.value='+JSON.stringify(sample)+';t.oninput()})()');
     await hit('#storeLetter');await ok();await hit('[data-page=keeps]');
     await hit('#backup');await enter();await ok();
     await until(()=>fs.readdirSync(tmp).some(x=>x.endsWith('.liudeng')));
     const name=fs.readdirSync(tmp).find(x=>x.endsWith('.liudeng'));
     const source=fs.readFileSync(path.join(tmp,name),'utf8');assert.ok(!source.includes('虚构便签'));assert.ok(source.length<2000);
     fs.writeFileSync(path.join(folder,'web-fixture.liudeng'),source,{mode:0o600});
     console.log('OK '+(windows?'Windows portable':'browser')+' export created');
   }else{
     const report=fs.readFileSync(path.join(folder,'exchange-test.log'),'utf8');
     assert.ok(report.includes('OK file load'));
     const encoded=report.split('\n').find(x=>x.startsWith('LD_EXCHANGE_DATA '))?.slice('LD_EXCHANGE_DATA '.length);
     assert.ok(encoded,'no test export');
     const file=path.join(tmp,'mac-test.liudeng');
     fs.writeFileSync(file,Buffer.from(encoded,'base64'));
     await hit('[data-page=keeps]');await hit('#import');
     const {root}=await call('DOM.getDocument');
     const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'#content input[type=file]'});
     await call('DOM.setFileInputFiles',{nodeId,files:[file]});
     await enter();await ok();
     await until(()=>ev(q('#dialogTitle')+'.textContent.includes("合并")'));
     assert.equal(await ev('document.querySelectorAll(".kept").length'),0);
     await ok();
     const contents=await ev('Array.from(document.querySelectorAll(".kept .body")).map(el=>el.textContent)');
     assert.deepEqual(contents.sort(),[sample,'自测用字句 · 雨停了🌙'].sort());
     console.log('OK Mac import into '+(windows?'Windows portable':'Web')+', exact Unicode, explicit preview and merge');
   }
 }finally{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3})}
}).catch(e=>{console.error(e.message.slice(0,300));process.exitCode=1});
