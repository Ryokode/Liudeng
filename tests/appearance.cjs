// Verify the local clock policy and user-controlled rendering, without relying on test machine time.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({ev,call,load,wait,resize,fit})=>{
 const tap=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const mobile=async()=>{await resize(320,682);await tap('[data-page=now]');await wait(300);await fit()};
 const clock=async(h,theme,view)=>{
   await ev('window.fakeHour='+h+';dispatchEvent(new Event("pageshow"))');
   assert.deepEqual(await ev('[document.documentElement.dataset.palette,scene.dataset.view]'),[theme,view]);
   assert.equal(await ev('Number(sunPanes.getAttribute("opacity"))>0'),h>=6&&h<20);
 };
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
  const ActualDate=Date;
  window.fakeHour=7;
  window.Date=class extends ActualDate{
    constructor(...args){if(args.length)super(...args);else super(2025,0,1,window.fakeHour)}
    static now(){return +new this()}
  };`});
 await load('out/Windows/Liudeng.html');await mobile();
 assert.equal(await ev('document.documentElement.dataset.host'),'windows');
 assert.ok(await ev('say.getBoundingClientRect().bottom<=document.querySelector("header").getBoundingClientRect().top'));
 await tap('#settings');
 assert.equal(await ev('modal.open||preferences.hidden'),false);
 assert.equal(await ev('document.querySelectorAll("[data-theme]").length'),7);
 for(const theme of ['spring','amber','sea','snow','night','oled','moss']){
    await tap('[data-theme='+theme+']');await fit();
    assert.deepEqual(await ev('[document.documentElement.dataset.palette,document.documentElement.style.colorScheme]'),
      [theme,['night','oled'].includes(theme)?'dark':'light']);
    assert.equal(await ev('document.querySelector("[data-theme][aria-pressed=true]").dataset.theme'),theme);
 }
 await tap('[data-landscape=dusk]');await tap('#motionOptions [data-value=off]');
 await tap('[data-font=large]');await tap('#contrastSwitch');
 await ev('brightness.value="30";brightness.oninput()');
 await load('out/Windows/Liudeng.html');
 assert.deepEqual(await ev('[scene.dataset.view,document.documentElement.dataset.palette,document.body.dataset.size,document.body.classList.contains("contrast"),scene.style.getPropertyValue("--brightness")]'),['dusk','moss','large',true,'0.3']);
 assert.equal(await ev('scene.getAnimations({subtree:true}).filter(t=>t.playState==="running").length'),0);
 await tap('#settings');await tap('#themePolicy [data-value=clock]');await tap('[data-landscape=auto]');
 await tap('#motionOptions [data-value=gentle]');await tap('[data-page=now]');
 for(const row of [[0,'night','night'],[6,'moss','dawn'],[11,'sea','dawn'],[16,'sea','dusk'],[17,'amber','dusk'],[20,'night','night']])await clock(...row);
 await tap('#changeView');await tap('#content [data-value=full]');await tap('#content [data-landscape=dusk]');
 assert.ok(await ev('getComputedStyle(document.querySelector(".train")).animationName==="crossing"'));
 // In the short home crop the horizon and the cat must both stay in frame.
 for(const [w,h] of [[320,682],[390,844],[768,1024]]){
   await resize(w,h);
   assert.ok(await ev(`(()=>{
     const box=scene.querySelector('.room').viewBox.baseVal;
     const pet=cat.getBoundingClientRect(),frame=scene.getBoundingClientRect();
     return box.y<=300 && box.y+box.height>=700 && pet.width>=44 &&
       pet.top>=frame.top && pet.bottom<=frame.bottom;
   })()`),'window crop '+w);
 }
 await tap('#cat');assert.ok(await ev('!!scene.dataset.pet'));
 // Sample the actual SVG timeline without sleeping through it or relying on
 // screenshot timing. A fourth tap must drive more than the mouth.
 const yawn=await ev(`(()=>{
   const q=s=>scene.querySelector(s),attr=(s,k='transform')=>q(s).getAttribute(k);
   const original=window.requestAnimationFrame,rest=q('.catBody').innerHTML;
   let tick;
   try{
     window.requestAnimationFrame=f=>{tick=f;return 9888};
     cat.click();cat.click();cat.click();
     const t=performance.now(),pose=ms=>{
       tick(t+ms);
       return [Number(attr('.yawn','opacity')),q('#yawnShape').getBBox().height,
         attr('.yawnHead'),attr('.closedEyes','d'),attr('.leftPaw'),attr('.rightPaw')];
     };
     const inhale=pose(600),open=pose(1870),settle=pose(3200);
     tick(t+4050);
     return [inhale[0]===0,open[0]===1&&open[1]>26,settle[0]===0,
       open.slice(2).every((v,i)=>v!==inhale[2+i]),open[4]!==open[5],
       !scene.dataset.pet&&rest===q('.catBody').innerHTML&&!attr('#yawnShape','d')];
   }finally{window.requestAnimationFrame=original}
 })()`);
 assert.ok(yawn.every(Boolean),'yawn phases '+yawn);
 await resize(1280,850);
 for(const [x,y,action,animation] of [[.22,.56,'5','peekOutside'],[.2,.88,'6','longReach'],[.65,.49,'4','bellyTurn']]){
   await ev('(()=>{const r=cat.getBoundingClientRect();cat.dispatchEvent(new MouseEvent("click",{detail:1,clientX:r.x+r.width*'+x+',clientY:r.y+r.height*'+y+'}))})()');
   assert.equal(await ev('scene.dataset.pet'),action);
   assert.ok(await ev('scene.getAnimations({subtree:true}).some(a=>a.animationName==="'+animation+'")'));
 }
 await tap('#cover');await wait(40);assert.ok(await ev('!scene.dataset.pose&&!scene.dataset.pet'));await tap('#returnRoom');
 assert.deepEqual(await ev('Array.from({length:4},()=>{cat.click();return scene.dataset.pet})'),['4','5','6','3']);
 await wait(160);
 assert.ok(await ev('scene.dataset.pet==="3"&&scene.querySelector(".yawnHead").hasAttribute("transform")'));
 await tap('#cat');
 assert.ok(await ev('scene.dataset.pet==="0"&&!scene.querySelector(".yawnHead").hasAttribute("transform")'));
 await ev('for(let i=0;i<3;i++)cat.click()');await wait(150);
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await wait(180);
 assert.ok(await ev('document.body.classList.contains("reduced")&&!scene.dataset.pet&&!scene.querySelector(".yawnHead").hasAttribute("transform")'));
 await ev('for(let i=0;i<4;i++)cat.click()');await wait(100);
 assert.ok(await ev('!scene.dataset.pet&&!scene.querySelector("#yawnShape").hasAttribute("d")'));
 await tap('#cat');
 assert.equal(await ev('scene.querySelector(".catBody").getAnimations({subtree:true}).length'),0);
 await tap('#settings');assert.ok(await ev('document.querySelector("#motionOptions [aria-pressed=true]").disabled'));
 await tap('[data-page=now]');await tap('#light');await tap('#rain');
 await resize(1366,850);await tap('#collapse');
 assert.ok(await ev('document.body.classList.contains("compactRail")'));
 await load('out/Windows/Liudeng.html');
 assert.ok(await ev('scene.classList.contains("dry")&&scene.classList.contains("lampOff")&&document.body.classList.contains("compactRail")'));
 assert.equal(await ev('performance.getEntriesByType("resource").length'),0);
 assert.deepEqual(await ev('Object.keys(localStorage)'),['Liudeng.look.1.windows']);
 console.log('OK seven palettes, clock boundaries, dimmer, motion policies, compact rail, offline persistence and short screen');
}).catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1});
