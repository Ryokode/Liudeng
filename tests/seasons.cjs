// No location, no downloads. Exercise automatic dates and explicit overrides.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({ev,call,resize,load,fit,wait,waitFor})=>{
 const page='out/Windows/Liudeng.html';
 const tap=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const pick=id=>tap('#content [data-pick-season='+id+']');
 const phase=()=>ev('[scene.dataset.season,scene.dataset.ambience]');
 const mode=id=>ev('(()=>{const s=document.querySelector("#content .seasonMode");s.value="'+id+'";s.onchange()})()');
 const clock=m=>ev('window.month='+m+';dispatchEvent(new Event("pageshow"))');
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
  window.month=0;window.starts=0;
  const RealDate=Date,begin=AudioBufferSourceNode.prototype.start;
  window.Date=class extends RealDate{
    constructor(...args){if(args.length)super(...args);else super(2024,month,1,10)}
    static now(){return +new this()}
  };
  AudioBufferSourceNode.prototype.start=function(...args){starts++;return begin.apply(this,args)};
 `});
 await load(page);await tap('#changeView');
 assert.deepEqual(await phase(),['frost','snow']);
 assert.ok(await ev('caption.textContent.includes("雪")&&getComputedStyle(scene.querySelector(".rain")).display==="none"'));
 const year=['frost','frost','blossom','blossom','blossom','summer','summer','summer','autumn','autumn','autumn','frost'];
 for(const hemisphere of ['north','south']){
   await mode(hemisphere);
   for(let m=0;m<12;m++){
     await clock(m);
     const season=year[(m+(hemisphere==='south'?6:0))%12];
     assert.equal(await ev('scene.dataset.season'),season);
     assert.equal(await ev('Array.from(scene.querySelectorAll(".season")).filter(g=>getComputedStyle(g).display!=="none").length'),1);
     assert.ok(await ev('document.querySelector("#content [data-pick-season][aria-pressed=true]").dataset.pickSeason===scene.dataset.season'));
   }
 }
 await mode('none');assert.deepEqual(await phase(),['','rain']);
 assert.ok(await ev('document.querySelector("#content .seasonOptions input").disabled'));
 await pick('summer');await tap('#content .seasonOptions input');
 for(const [id,sound] of [['blossom','brook'],['autumn','reeds'],['frost','snow'],['summer','cicada']]){
   await pick(id);await clock(1);assert.deepEqual(await phase(),[id,sound]);
   assert.equal(await ev('document.querySelector("#content .seasonMode").value'),'fixed');
 }
 await tap('#content [data-landscape=dawn]');assert.deepEqual(await phase(),['summer','cicada']);
 assert.equal(await ev('starts'),0);
 await load(page);assert.deepEqual(await phase(),['summer','cicada']);
 assert.equal(await ev('sound.ariaPressed'),'false');
 await tap('#sound');await waitFor('starts===1');
 await tap('#changeView');await pick('autumn');
 await waitFor('starts===2');await tap('#x');await tap('#mix');await tap('#freeMix');
 const n=await ev('starts');await tap('#x');await tap('#changeView');await pick('frost');await tap('#x');
 assert.equal(await ev('starts'),n,'custom mix should remain intact');
 await tap('#mix');await tap('#freeMix');await tap('[data-track=rain]');
 assert.deepEqual(await phase(),['frost','rain']);
 assert.ok(await ev('!scene.hasAttribute("data-snow-night")&&getComputedStyle(scene.querySelector(".frost .seasonAir")).display==="none"'));
 await tap('#x');await tap('#cover');await waitFor('sound.ariaPressed==="false"');await tap('#returnRoom');
 await tap('#changeView');await pick('blossom');await tap('#x');
 await tap('#rain');await wait(220);
 assert.ok(await ev('!scene.querySelector(".blossom .seasonAir").getAnimations({subtree:true}).length'));
 await tap('#rain');
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await waitFor('!scene.querySelector(".blossom").getAnimations({subtree:true}).length');
 await tap('#settings');await tap('#language');await tap('[data-page=now]');await tap('#changeView');
 for(const [w,h] of [[320,568],[375,812],[768,550],[1280,840]]){
   await resize(w,h);await fit();
   assert.ok(await ev('modal.clientWidth+1>=modal.scrollWidth&&!/[一-龥]/.test(modal.innerText)'));
 }
 assert.ok(await ev('performance.getEntriesByType("resource").length===0'));
 await ev('localStorage.setItem("Liudeng.seasons.1.windows","fixed|injected")');
 await load(page);assert.deepEqual(await phase(),['frost','snow']);
 console.log('OK 24 monthly transitions, fixed seasons, disabled and static modes, no autoplay, custom sound, weather, language and persistence');
}).catch(e=>{console.error(e.stack);process.exitCode=1});
