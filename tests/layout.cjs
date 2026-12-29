// This profile never opens a real collection.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({ev,call,load,resize,wait,fit})=>{
 const file='out/Windows/Liudeng.html',key='Liudeng.layout.1.windows';
 const tap=s=>ev('document.querySelector('+JSON.stringify(s)+').click()');
 const open=async()=>{await tap('#changeView');await tap('#modalActions .arrangeDesk')};
 const box=()=>ev('localStorage.getItem("'+key+'")');
 const move=dir=>tap('[data-move='+dir+']');
 const checkFit=async()=>{
   await fit();
   assert.ok(await ev('modal.clientWidth+1>=modal.scrollWidth&&new Set(Array.from(document.querySelectorAll("[id]"),e=>e.id)).size===document.querySelectorAll("[id]").length'));
 };
 await load(file);await open();await wait(280);
 assert.equal(await ev('document.querySelectorAll(".layoutArt [data-piece]").length'),6);
 assert.equal(await ev('document.querySelector(".layoutArt").getAnimations({subtree:true}).length'),0);
 const drag=async(touch=false)=>{
   const [x,y]=await ev('(()=>{const b=document.querySelector("[data-handle=lamp]").getBoundingClientRect();return [Math.round(b.left+b.width/2),Math.round(b.top+b.height/2)]})()');
   if(touch){
     await call('Emulation.setTouchEmulationEnabled',{enabled:true});
     for(const [type,d] of [['touchStart',0],['touchMove',30],['touchEnd',60]])
       await call('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+d,y}]});
   }else{
     for(const [type,d] of [['mousePressed',0],['mouseMoved',-30],['mouseReleased',-30]])
       await call('Input.dispatchMouseEvent',{type,x:x+d,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
   }
   await wait(120);
   assert.ok(await ev('document.querySelector(".layoutArt [data-piece=lamp]").getAttribute("transform")!=="translate(0 0)"'),'drag failed');
   await tap('#undoLayout');
   assert.equal(await ev('document.querySelector(".layoutArt [data-piece=lamp]").getAttribute("transform")'),'translate(0 0)');
 };
 await drag();await move('Right');await tap('[data-finish="2"]');await tap('#x');
 assert.equal(await box(),null);
 assert.equal(await ev('scene.querySelector(".deskGrain").getAttribute("fill")'),'none');
 await resize(320,638);await open();await wait(300);await checkFit();await drag(true);
 for(const part of ['plant','book','mug','journal','lamp']){
   await tap('[data-arrange='+part+']');await move('Left');await tap('#showPiece');
   assert.ok(await ev('document.querySelector("[data-move=Left]").disabled'));
   await tap('#showPiece');
 }
 await tap('[data-arrange=whale]');await tap('#showPiece');await move('Right');
 await ev('showPiece.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",shiftKey:true,bubbles:true}))');
 await tap('[data-finish="2"]');
 await tap('#resetLayout');await tap('#undoLayout');await tap('#saveLayout');
 assert.equal(await box(),'2,168,550,1,584,518,1,270,678,1,190,764,1,493,774,1,380,799,1');
 await load(file);
 assert.deepEqual(await ev('[scene.querySelector(".deskGrain").getAttribute("fill"),scene.querySelector("[data-piece=whale]").getAttribute("display")]'),['url(#walnutGrain)','inline']);
 await tap('#settings');await tap('#language');await tap('#settingsBody .arrangeDesk');
 for(const [w,h] of [[320,630],[390,844],[760,530],[1120,800]]){await resize(w,h);await checkFit()}
 assert.ok(await ev('!/[一-龥]/.test(modal.innerText)'));
 await tap('#resetLayout');await tap('#saveLayout');
 const original=await box();
 assert.equal(original,'0,174,550,1,590,518,1,276,678,1,196,764,1,499,774,1,350,799,0');
 await ev('localStorage.setItem("'+key+'",'+JSON.stringify(original.replace('174','999'))+')');
 await load(file);assert.equal(await ev('scene.querySelector("[data-piece=lamp]").getAttribute("transform")'),'translate(0 0)');
 assert.equal(await ev('performance.getEntriesByType("resource").length'),0);
 console.log('OK desk, mouse and touch drag, arrows, undo, reset, crop, privacy, reload and bounds');
}).catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1});
