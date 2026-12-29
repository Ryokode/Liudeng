const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({ev,call,load,fit,resize,wait,shot,errors})=>{
 const real=process.argv.includes('--real');
 const q=s=>'document.querySelector('+JSON.stringify(s)+')';
 const hit=s=>ev(q(s)+'.click()');
 const clickView=async name=>{await hit('#changeView');await hit('[data-landscape='+name+']')};
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{
 const orig=AudioContext.prototype.createGain;
 globalThis.gains=[];
 AudioContext.prototype.createGain=function(){
   const g=orig.call(this);
   const a=this.createAnalyser();a.fftSize=1024;
   g.connect(a);
   globalThis.gains.push({g,a});
   return g;
 };
 window.measure=()=>{
   const obj=gains[gains.length-1];if(!obj)return [0,0,'off'];
   const signal=new Float32Array(1024);obj.a.getFloatTimeDomainData(signal);
   return [obj.g.gain.value,Math.sqrt(signal.reduce((a,b)=>a+b*b,0)/signal.length),obj.g.context.state]
 };
})()`});
 await load('out/Windows/Liudeng.html');await fit();
 await hit('#changeView');await shot('views',.55);await hit('#x');
 for(const v of ['dawn','dusk','snow','summer','city','night']){
  await clickView(v);await wait(70);await shot('room-'+v,.7);
  assert.equal(await ev('document.getElementById("scene").dataset.view'),v);
  assert.equal(await ev('gains.length'),0);
  assert.equal(await ev('Array.from(document.querySelectorAll(".view")).filter(el=>getComputedStyle(el).display!=="none").length'),1);
  await hit('#rain');await wait(20);
  assert.equal(await ev(q('#scene')+'.classList.contains("dry")'),true);await hit('#rain');
 }
 await hit('#restOpen');await shot('rest',.58);
 for(const bad of ['-1','0','61','1.5','']){
  await ev('(()=>{const n='+q('#restMinutes')+';n.value='+JSON.stringify(bad)+';n.oninput()})()');
  assert.ok(await ev(q('#startRest')+'.disabled'));
 }
 await hit('[data-min="1"]');await hit('#startRest');assert.equal(await ev('gains.length'),0);
 await hit('#restOpen');await hit('#restStop');await hit('#focus');
 await hit('#sound');await wait(700);
 const first=await ev('measure()');assert.ok(first[0]>0&&first[1]>0&&first[2]==='running');
 await hit('#restOpen');await hit('[data-min="1"]');await hit('#startRest');await wait(1000);
 const normal=await ev('measure()');
 if(real){
   await wait(53500);const fading=await ev('measure()');
   assert.ok(fading[0]>0&&fading[0]<normal[0]*.8);
   await wait(6500);
   const ended=await ev('measure()');
   assert.equal(ended[2],'closed');
   assert.equal(await ev(q('#sound')+'.ariaPressed'),'false');
   assert.match(await ev(q('#caption')+'.textContent'),/时间到了/);
   console.log('OK real timer, gain',normal[0].toFixed(5),'->',fading[0].toFixed(5),'-> closed, RMS',first[1].toFixed(6));
 }else{
   await hit('#restOpen');await hit('#restStop');assert.equal(await ev('measure()[2]'),'closed');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(await ev('Object.keys(localStorage)'),['Liudeng.look.1.windows']);
 assert.equal(await ev("localStorage.getItem('Liudeng.look.1.windows')"),'system|night|90|full|regular|0|0|0|0');
 console.log('OK 6 scenes, gesture only, no audio on scene change, interval bounds, rest stop, appearance preferences only');
}).catch(e=>{console.error(e.message.slice(0,310));process.exitCode=1});
