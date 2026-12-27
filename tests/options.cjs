const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({load,ev,wait})=>{
 const tap=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const ok=()=>tap('#modalActions .primary');
 const until=async expr=>{for(let i=0;i<100;i++){if(await ev(expr))return;await wait(40)}throw Error(expr)};
 const pass=()=>ev('document.querySelectorAll("#content input").forEach(e=>e.value="fictional-secret")');
 const path='out/留灯.html';
 await load(path);
 await ev(`window.sent=[];window.fetch=async(url,options)=>{
   sent.push([url,JSON.parse(options.body),options.redirect]);
   return {ok:true,json:async()=>({choices:[{message:{content:"<b>模拟</b>"}}]})}
 };message.value="虚构内容";message.oninput();say.click()`);
 assert.equal(await ev('document.querySelector(".askApi")===null'),true);
 await tap('#settings');
 await ev('stylePicker.value="quiet";stylePicker.onchange();document.querySelector("#content label:last-of-type input").click()');
 await ok();
 await ev('message.value="今天好累";message.oninput();say.click()');
 assert.equal(await ev('document.querySelectorAll(".reply .bubble")[1].textContent'),'嗯，你接着说');
 await tap('.askApi');
 await ev('document.querySelectorAll("#content input").forEach((e,i)=>e.value=["http://example.invalid","demo","fake-token"][i])');
 await ok();assert.ok(await ev('!!document.querySelector("#content input")'));
 await ev('document.querySelector("#content input").value="https://example.invalid/v1/chat/completions"');await ok();
 assert.equal(await ev('sent.length'),0);await ok();
 assert.deepEqual(await ev('sent'),[['https://example.invalid/v1/chat/completions',{model:'demo',messages:[{role:'user',content:'虚构内容'}]},'error']]);
 assert.equal(await ev('document.querySelector(".api .bubble").textContent'),'<b>模拟</b>');
 await tap('.user button');await ok();await tap('[data-page=keeps]');await tap('.deleteNote');await ok();
 await tap('#undo');assert.equal(await ev('document.querySelectorAll(".kept").length'),1);
 await tap('[data-page=write]');await tap('#draft');await pass();await ok();
 await until('draft.textContent==="已加密暂存"');
 await ev('letter.value="虚构信件🐈";letter.oninput()');await until('draft.textContent==="已加密暂存"');
 assert.equal(await ev('/虚构信件|fake-token|fictional-secret/.test(JSON.stringify(localStorage))'),false);
 await load(path);await tap('[data-page=write]');assert.equal(await ev('letter.value'),'');
 await tap('#draft');await pass();await ok();await until('dialogTitle.textContent.includes("恢复")');await ok();
 assert.equal(await ev('letter.value'),'虚构信件🐈');
 console.log('OK style, opt-in mock API, undo, encrypted draft reload');
}).catch(e=>{console.error(e.message);process.exitCode=1});
