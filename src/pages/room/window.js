// Window controls. The room remains silent until a user enables sound.
let watching=false;
function watch(on){
 watching=on;
 if(android)RoomHost.fullscreen(on);
 document.body.classList.toggle('watch',on);press($('focus'),on);
 $('focus').title=on?tr('回到房间（Esc）'):tr('只看窗景');
 $('focus').setAttribute('aria-label',$('focus').title);
 $('focus').focus({preventScroll:true});fitArt();refreshClock();
}
click('focus',()=>watch(!watching));
let autoCover=true,coveredFocus=null;
const veil=$('curtain');
function conceal(){
 mute();
 if(veil.open)return;
 coveredFocus=document.activeElement;
 document.body.classList.add('covered');
 veil.showModal();
}
function reveal(){
 veil.close();document.body.classList.remove('covered');
 if(coveredFocus?.isConnected)coveredFocus.focus({preventScroll:true});
 coveredFocus=null;
}
veil.oncancel=e=>e.preventDefault();
click('cover',conceal);click('returnRoom',reveal);
addEventListener('keydown',e=>{
 if(e.isComposing||composing||e.repeat||veil.open)return;
 if((e.metaKey||e.ctrlKey)&&e.key==='.'){e.preventDefault();conceal();return}
 if(e.key!=='Escape'||$('modal').open||e.defaultPrevented)return;
 e.preventDefault();
 if(watching)watch(false);else conceal();
});
function fitArt(){
 const scene=$('scene'),art=scene.querySelector('.room');
 const r=scene.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const ratio=r.width/r.height;
 // Keep the sill and sleeping cat reachable when the window becomes very wide.
 const compact=ratio>1.05,shift=compact?Math.max(0,Math.min(495,Math.round(636-395/ratio))):0;
 if(watching){
   // The continuing walls and desk leave space for controls without losing the sky.
   const height=Math.max(850,Math.min(1360,560/ratio));
   const width=height*ratio;
   art.setAttribute('viewBox',[(720-width)/2,Math.min(30,(900-height)*.42),width,height].join(' '));
 }else art.setAttribute('viewBox',compact?'0 '+shift+' 720 '+720/ratio:'0 0 720 900');
 const a=scene.querySelector('.catBody').getBoundingClientRect();
 const l=Math.max(0,a.left-r.left),t=Math.max(0,a.top-r.top);
 const w=Math.min(r.width-l,a.width),h=Math.min(r.height-t,a.height);
 Object.assign($('cat').style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'});
 Object.assign($('heart').style,{left:l+.31*w+'px',top:t+'px'});
 $('cat').hidden=w<22||h<22;
}
new ResizeObserver(fitArt).observe($('scene'));fitArt();
const cats=['耳朵动了一下，又睡着了。','尾巴往爪子底下收了收。','它抬起头，看了你一眼。','小猫打了个哈欠，伸了伸爪子。'];
click('cat',()=>{
 const phrase=next(cats);
 $('caption').textContent=tr(phrase);
 const scene=$('scene');
 scene.removeAttribute('data-pet');void scene.offsetWidth;
 scene.dataset.pet=String(cats.indexOf(phrase));
 if(getComputedStyle($('caption')).display==='none')toast(tr(phrase));
 $('heart').classList.remove('rise');void $('heart').offsetWidth;$('heart').classList.add('rise');
});
$('scene').addEventListener('animationend',event=>{
 if(['earFlick','tuck','headLift','littleYawn'].includes(event.animationName))delete $('scene').dataset.pet;
});
for(const [id,cls] of [['light','lampOff'],['rain','dry']]){
 click(id,()=>{setAppearance(cls,isOn($(id)));if(current==='preferences')syncRoomSwitches()});
}
let audio=null,volume=null,source=null,soundEpoch=0;
function mute(){
 soundEpoch++;
 if(source){try{source.stop()}catch{}source.disconnect();source=null}
 if(audio){audio.close().catch(()=>{});audio=null}
 volume=null;press($('sound'),false);$('volume').hidden=true;
}
function updateVolume(){
 const level=Number($('volume').value)/100;
 $('volume').style.setProperty('--level',$('volume').value+'%');
 if(!volume||!audio)return;
 const now=audio.currentTime,gain=volume.gain,amplitude=.15*level*level;
 gain.cancelScheduledValues(now);
 const remain=rest?(rest.ends-Date.now())/1000:Infinity;
 const tail=12;
 const target=amplitude*Math.max(0,Math.min(1,remain/tail));
 gain.setTargetAtTime(target,now,.15);
 if(rest&&remain>0){
    const start=now+Math.max(Math.min(.55,remain*.15),remain-tail);
    gain.setValueAtTime(target,start);
    gain.linearRampToValueAtTime(0,now+remain);
 }
}
$('volume').oninput=updateVolume;
click('sound',async()=>{
 if(audio)return mute();
 const epoch=++soundEpoch;
 try{
   const ctx=audio=new (window.AudioContext||window.webkitAudioContext)();
   await ctx.resume();
   if(epoch!==soundEpoch)return;
   const buf=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate);
   for(let channel=0;channel<2;channel++){
     const data=buf.getChannelData(channel);
     let smooth=0,drip=0;
     for(let i=0;i<data.length;i++){
       const noise=Math.random()*2-1;
       smooth=.9*smooth+.1*noise;
       drip=(Math.random()<.00048 ? .4*Math.random():drip*.992);
       data[i]=.82*smooth+(.12+drip)*noise;
     }
   }
   const s=source=ctx.createBufferSource();s.buffer=buf;s.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=3800;
   volume=ctx.createGain();volume.gain.value=0;
   s.connect(filter).connect(volume).connect(ctx.destination);
   s.start();updateVolume();press($('sound'),true);$('volume').hidden=false;
 }catch{if(epoch===soundEpoch){mute();toast(tr('当前窗口无法播放雨声'))}}
});
document.addEventListener('visibilitychange',()=>{
 document.body.classList.toggle('sleeping',document.hidden);
 if(document.hidden){mute();if(autoCover)conceal()}
});
window.addEventListener('pagehide',()=>{
 stopDraft();toggleApi(false);forgetRemoval();if(rest)finishRest(false);mute();closeShelf();emptyLog();to.value='';letter.value='';$('query').value='';letterChanged();
 if($('modal').open)dismiss();
});
