// The test profile is muted. Observe generated buffers and routing, never device input.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({call,ev,load,waitFor,resize,fit,wait,shot})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
   window.voices=[];
   const master=AudioContext.prototype.createGain;
   AudioContext.prototype.createGain=function(){
     const node=master.call(this),probe=this.createAnalyser();
     window.masterGain??=node.gain;
     node.connect(probe);
     window.rms=()=>{
       const data=new Float32Array(probe.fftSize);
       probe.getFloatTimeDomainData(data);
       return Math.sqrt(data.reduce((sum,v)=>sum+v*v,0)/data.length);
     };
     return node;
   };
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
     const data=this.buffer.getChannelData(0);
     let energy=0;
     for(let i=0;i<data.length;i+=32)energy+=data[i]*data[i];
     const v={energy,src:this,ended:false,began:this.context.currentTime-(args[1]||0)};
     this.addEventListener('ended',()=>v.ended=true);
     voices.push(v);return start.apply(this,args);
   };
 })()`});
 const hit=q=>ev('document.querySelector('+JSON.stringify(q)+').click()');
 const state=()=>ev('[scene.dataset.view,scene.dataset.ambience]');
 const motion=value=>call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value}]});
 const levels=async expected=>{
   assert.deepEqual(await ev('Array.from(document.querySelectorAll(".soundLevel input"),e=>[e.value,e.nextElementSibling.textContent,e.getAttribute("aria-valuetext"),e.style.getPropertyValue("--level")])'),
     expected.map(n=>[String(n),n+'%',n+'%',n+'%']));
 };
 const aligned=async(selector,index,seconds)=>{
   await wait(150);
   const delta=await ev(`(()=>{
     const animation=document.querySelector("${selector}").getAnimations()[0];
     const v=voices.at(${index});
     const visual=animation.effect.getComputedTiming().progress*${seconds};
     return Math.abs(visual-(v.src.context.currentTime-v.began)%${seconds});
   })()`);
   assert.ok(Math.min(delta,seconds-delta)<.35,selector+' out of sync by '+delta);
 };
 await load('out/Windows/Liudeng.html');await resize(360,740);
 await hit('#mix');await fit();
 const pairs={night:['rain','eaves'],dawn:['surf','breeze'],dusk:['train','reeds'],snow:['snow','hearth']};
 assert.equal(await ev('document.querySelectorAll("[data-track]").length'),12);
 await hit('[data-track="breeze"]');assert.deepEqual(await state(),['dawn','breeze']);
 await levels([24,80,22]);
 await hit('#purr');assert.equal(await ev('voices.length'),0);
 await hit('#mixPlay');await waitFor('voices.length===2');
 await waitFor('Math.abs(masterGain.value-.42*.24**2)<.0001');
 await ev('mixVolume.focus()');
 for(const type of ['rawKeyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
 await levels([25,80,22]);
 assert.equal(await ev('volume.value'),'25');
 await waitFor('Math.abs(masterGain.value-.42*.25**2)<.0001');
 await ev('mixVolume.value=24;mixVolume.oninput()');
 assert.equal(await ev('scene.dataset.purring'),'true');
 await aligned('.sleepcat',1,4.8);
 for(const [view,tracks] of Object.entries(pairs)){
   for(const id of tracks){
     await hit('[data-track="'+id+'"]');
     assert.deepEqual(await state(),[view,id]);
     await levels([24,80,22]);
     if(id==='surf')await aligned('.viewDawn .waterShine',-1,6);
     if(id==='train'){
       await aligned('.train',-1,30);
       await motion('reduce');await waitFor('document.body.classList.contains("reduced")');
       assert.equal(await ev('document.querySelector(".train").getAnimations().length'),0);
       await motion('no-preference');await waitFor('!document.body.classList.contains("reduced")');
       await aligned('.train',-1,30);
     }
     assert.equal(await ev('document.querySelector("[data-track][aria-pressed=true]").dataset.track'),id);
   }
 }
 assert.equal(await ev('voices.length'),10);
 assert.ok(await ev('voices.every(v=>v.src.loop&&Number.isFinite(v.energy)&&v.energy>0)'));
 await ev('mixBed.value="0";mixBed.oninput()');
 assert.deepEqual(await ev('[scene.dataset.sounding,scene.dataset.purring]'),['false','true']);
 await waitFor('voices.filter(v=>!v.ended).length===1');
 await waitFor('rms()>0.00001');
 await ev('mixCat.value="0";mixCat.oninput()');
 await waitFor('voices.every(v=>v.ended)&&rms()<0.000001');
 await ev('mixCat.value="22";mixCat.oninput()');
 await waitFor('voices.filter(v=>!v.ended).length===1&&rms()>0.00001');
 await hit('#purr');assert.equal(await ev('scene.dataset.purring'),'false');
 await waitFor('voices.every(v=>v.ended)&&rms()<0.000001');
 await ev('mixBed.value="60";mixBed.oninput()');await hit('#x');
 await hit('#changeView');await hit('[data-landscape=night]');
 assert.deepEqual(await state(),['night','eaves']);
 await wait(850);await hit('#cover');
 await waitFor('voices.every(v=>v.src.context.state==="closed")');
 assert.equal(await ev('sound.ariaPressed'),'false');
 await hit('#returnRoom');await hit('#settings');await hit('#language');
 await hit('[data-page=now]');await hit('#mix');
 assert.equal(await ev('document.getElementById("dialogTitle").textContent'),'Window sounds');
 for(const [w,h] of [[320,600],[390,800],[1280,810]]){
   await resize(w,h);await fit();
   assert.ok(await ev('content.scrollWidth<=content.clientWidth+1 && mixPlay.getBoundingClientRect().bottom<=innerHeight'));
 }
 await hit('#x');await load('out/Windows/Liudeng.html');
 await waitFor('voices.length===0');
 assert.deepEqual(await state(),['night',await ev('scene.dataset.season==="frost"?"snow":"rain"')]);
 assert.equal(await ev('sound.ariaPressed'),'false');
 await hit('#mix');await hit('#freeMix');await resize(320,640);await fit();
 assert.equal(await ev('document.querySelectorAll(".mixCustom input").length'),16);
 await ev('document.querySelectorAll(".mixCustom input").forEach(e=>{e.value=24;e.oninput()})');
 for(const value of ['dark','light']){
   await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value}]});
   await wait(80);await levels([...Array(17).fill(24),22]);
 }
 await hit('#saveMix');await hit('#mixPlay');
 await waitFor('voices.length===16');
 assert.ok(await ev('voices.every(v=>v.energy>0&&Number.isFinite(v.energy))'));
 await hit('#x');await hit('#changeView');await hit('[data-landscape=dawn]');
 assert.equal(await ev('voices.length'),16);
 await ev('volume.value=0;volume.oninput()');
 await waitFor('voices.every(v=>v.ended)');
 await hit('#mix');
 assert.equal(await ev('sound.ariaPressed'),'true');
 await ev('mixVolume.value=35;mixVolume.oninput()');
 await waitFor('voices.filter(v=>!v.ended).length===16&&rms()>0.00001');
 await hit('#x');
 await hit('#cover');await waitFor('voices.every(v=>v.src.context.state==="closed")');
 await load('out/Windows/Liudeng.html');await hit('#mix');await hit('#freeMix');await hit('#recallMix');
 assert.ok(await ev('Array.from(document.querySelectorAll(".mixCustom input")).every(e=>e.value==="24")&&voices.length===0'));
 require('node:fs').mkdirSync(require('node:path').join(__dirname,'build'),{recursive:true});
 await hit('#x');await resize(900,800);await hit('#focus');
 assert.ok(await ev('Array.from(quietTools.children).every(b=>getComputedStyle(b).position==="static")'));
 for(const [view,cls] of [['night','Night'],['dawn','Dawn'],['dusk','Dusk'],['snow','Snow'],['summer','Summer'],['city','City']]){
   await hit('#changeView');await hit('[data-landscape='+view+']');await wait(250);
   assert.equal(await ev('getComputedStyle(document.querySelector(".view'+cls+'")).display'),'inline');
   assert.ok(await ev('Array.from(scene.querySelectorAll(".view,.season")).filter(g=>getComputedStyle(g).display==="none").every(g=>g.getAnimations({subtree:true}).length===0)'));
   if(view==='city'){
     assert.ok(await ev('scene.querySelectorAll(".cityPulse rect").length>60'));
     assert.ok(await ev('scene.querySelectorAll(".cityPulse").length<=7'));
   }
   if(view==='summer'||view==='city')await shot('build/'+view,.6);
 }
 await load('out/Windows/Liudeng.html');assert.deepEqual(await state(),['city','traffic']);
 console.log('OK independent 16-channel mixer, saved levels, silent restart');
 console.log('OK 8 local soundscapes, non-silent buffers, two-way scene selection, cat solo, privacy mute and English');
}).catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1});
