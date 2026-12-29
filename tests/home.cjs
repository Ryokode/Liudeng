// Android page with a simulated host, touch input and a local-only network stub.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({load,resize,call,ev,wait,waitFor,fit})=>{
 const hit=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const now=()=>hit('[data-page=now]');
 const touch=async q=>{
   const point=await ev(`(()=>{
     const e=document.querySelector(${JSON.stringify(q)}),r=e.getBoundingClientRect();
     const x=r.left+r.width/2,y=r.top+r.height/2;
     return r.width&&r.height&&e.contains(document.elementFromPoint(x,y))?{x,y}:null;
   })()`);
   assert.ok(point,'Not reachable by touch: '+q);
   await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(65);
 };
 await call('Emulation.setTouchEmulationEnabled',{enabled:true});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   window.RoomHost={night:()=>false,protectedRoom:()=>false,setEnglish:()=>{},fullscreen:on=>window.full=on};
   window.sent=[];
   window.fetch=async(url,options)=>{
     sent.push(JSON.parse(options.body).messages);
     return {ok:true,json:async()=>({choices:[{message:{content:"fixture response"}}]})};
   };`});
 await resize(320,568);await load('out/client/android.html');
 assert.deepEqual(await ev('[document.documentElement.lang,onlyWrite.ariaPressed,localStorage.length]'),['zh-CN','true',0]);
 const visible='message.getBoundingClientRect().top>=home.getBoundingClientRect().top&&say.getBoundingClientRect().bottom<=home.getBoundingClientRect().bottom';
 for(const lang of ['zh-CN','en']){
   if(lang==='en'){await hit('#settings');await hit('#language');await now()}
   for(const font of ['regular','larger']){
     await hit('#settings');await hit('[data-font='+font+']');await now();
     for(const [w,h] of [[320,568],[360,640],[375,667],[360,800],[390,844],[412,915]]){
       await resize(w,h);await fit();
       const key=[lang,font,w,h].join(' ');
       assert.deepEqual(await ev('[document.documentElement.lang,document.body.dataset.size,home.scrollTop]'),[lang,font,0],key);
       assert.ok(await ev(visible+'&&homeFaces.getBoundingClientRect().bottom<=home.getBoundingClientRect().bottom'),key);
       assert.ok(await ev('home.scrollWidth<=home.clientWidth+1&&replyPicker.offsetWidth&&readMore.offsetWidth&&replyModes.hidden&&starters.hidden&&!empty.offsetWidth'),key);
       assert.ok(await ev('message.compareDocumentPosition(findLine)&Node.DOCUMENT_POSITION_FOLLOWING'),key);
     }
   }
 }
 console.log('OK 24 phone layouts with visible input, submit, prompts toggle and mood strip');
 await hit('#settings');await hit('#language');await hit('[data-font=regular]');await now();
 await resize(320,568);await wait(250);
 await ev('message.value="草稿还在";message.oninput();message.setSelectionRange(1,3)');
 await touch('#quietView');assert.ok(await ev('full&&roomBack()&&!full&&message.value==="草稿还在"'));
 await touch('#findLine');assert.ok(await ev('findLine.ariaExpanded==="true"&&!starters.hidden'));
 await touch('[data-mode=listen]');await touch('#refresh');await touch('#noWords');
 assert.ok(await ev('modal.open&&roomBack()&&!modal.open&&roomBack()&&starters.hidden'));
 await touch('#replyPicker');assert.ok(await ev('replyPicker.ariaExpanded==="true"&&!replyModes.hidden'));
 await touch('#shortWords');assert.ok(await ev('replyModes.hidden&&replyPicker.textContent.includes("短句")'));
 await touch('#replyPicker');await touch('#online');assert.ok(await ev('modal.open&&roomBack()&&shortWords.ariaPressed==="true"'));
 await touch('#replyPicker');await touch('#onlyWrite');
 await hit('[data-page=write]');await now();
 await resize(1024,720);assert.ok(await ev('replyPicker.hidden&&!replyModes.hidden&&empty.contains(quietView)&&empty.offsetWidth'));
 await resize(390,844);assert.deepEqual(await ev('[message.value,message.selectionStart,message.selectionEnd,sent.length]'),['草稿还在',1,3,0]);
 await touch('#say');await waitFor('entries.children.length===1&&readMore.hidden');
 await ev('message.focus();message.value="继续写";message.oninput()');
 for(const [w,h] of [[320,568],[320,435],[700,390],[390,844]]){
   await resize(w,h);await wait(100);await fit();await waitFor(visible);
   assert.equal(await ev('message.value'),'继续写');
 }
 await hit('#end');await hit('#modalActions .primary');
 assert.ok(await ev('!readMore.hidden&&starters.hidden&&!message.value&&!entries.children.length'));
 await hit('#replyPicker');await hit('#online');
 await ev('document.querySelectorAll("#content input").forEach((e,i)=>e.value=["https://example.invalid/v1","local-test","fixture-key"][i])');
 await hit('#modalActions .primary');assert.equal(await ev('sent.length'),0);
 await hit('#modalActions .primary');
 assert.ok(await ev('ioNote.innerText.includes("local-test")&&infoText.innerText.includes("example.invalid")&&infoText.innerText.includes("6")&&say.innerText.includes("联网发送")'));
 await hit('#settings');await hit('#language');await now();
 assert.ok(await ev('replyPicker.textContent.includes("Online")&&infoText.innerText.includes("example.invalid")&&infoText.innerText.includes("6")'));
 await ev('message.value="One new message";message.oninput()');await touch('#say');
 await waitFor('!!entries.querySelector(".api")');
 assert.deepEqual(await ev('sent'),[[{role:'user',content:'One new message'}]]);
 await hit('#replyPicker');await hit('#onlyWrite');
 assert.ok(await ev('replyPicker.textContent.includes("Write")&&!infoText.innerText.includes("example.invalid")&&!ioNote.innerText.includes("local-test")'));
 console.log('OK touch, prompts, quiet view, back, draft selection, rotation, mock online consent and language');
}).catch(error=>{console.error(error.stack.slice(0,650));process.exitCode=1});
