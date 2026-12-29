// Window controls. The room remains silent until a user enables sound.
let watching=false;
function watch(on){
 watching=on;updateQuietMode();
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
 pauseCloud();
 releaseScreen();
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
 resumeAuto(true);
}
veil.oncancel=e=>e.preventDefault();
click('cover',conceal);click('returnRoom',reveal);
addEventListener('keydown',e=>{
 if(e.isComposing||composing||e.repeat||veil.open)return;
 if((e.metaKey||e.ctrlKey)&&e.key==='.'){e.preventDefault();conceal();return}
 if(e.key!=='Escape'||$('modal').open||e.defaultPrevented)return;
 e.preventDefault();
 if(watching)watch(false);
 else if(writingFocus)focusOnLetter(false);
 else conceal();
});
function fitArt(){
 const scene=$('scene'),art=scene.querySelector('.room');
 const r=scene.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const ratio=r.width/r.height;
 // Keep the sill and sleeping cat reachable when the window becomes very wide.
 const compact=ratio>1.05;
 art.classList.toggle('wideCrop',compact);
 if(watching){
   // The continuing walls and desk leave space for controls without losing the sky.
   const height=Math.max(850,Math.min(1360,560/ratio));
   const width=height*ratio;
   art.setAttribute('viewBox',[(720-width)/2,Math.min(30,(900-height)*.42),width,height].join(' '));
 }else if(compact){
   // Include the horizon above the cat and leave the lower strip for controls.
   const height=Math.max(620,720/ratio),width=height*ratio;
   art.setAttribute('viewBox',[(720-width)/2,900-height,width,height].join(' '));
 }else art.setAttribute('viewBox','0 0 720 900');
 const a=scene.querySelector('.catBody').getBoundingClientRect();
 const l=Math.max(0,a.left-r.left),t=Math.max(0,a.top-r.top);
 const w=Math.min(r.width-l,a.width),h=Math.min(r.height-t,a.height);
 Object.assign($('cat').style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'});
 Object.assign($('heart').style,{left:l+.31*w+'px',top:t+'px'});
 $('cat').hidden=w<22||h<22;
}
new ResizeObserver(fitArt).observe($('scene'));fitArt();
const cats=['耳朵动了一下，又睡着了。','尾巴往爪子底下收了收。','它抬起头，看了你一眼。','小猫打了个哈欠，伸了伸爪子。',
 '它翻了个身，露出粉粉的肉垫。','它转过头，望了会儿窗外。','两只前爪伸了个长长的懒腰。'];
const keyboardPets=[0,1,2,3,4,5,6,3];
let keyboardIndex=0,lastPet=-1;
function petAt(event){
 if(!event.detail)return keyboardPets[keyboardIndex++%keyboardPets.length];
 const r=$('cat').getBoundingClientRect();
 const x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
 if(x<.46){
   if(y>.75)return 6;
   if(y<.37)return 0;
   return lastPet===5?2:5;
 }
 if(y>.71)return 1;
 return lastPet===4?3:4;
}
const yawn=catYawn($('scene'));
function canMoveCat(){
 const flags=document.body.classList;
 return !roomOutOfView&&!document.hidden&&!veil.open&&!flags.contains('reduced')&&!flags.contains('sleeping');
}
click('cat',event=>{
 lastPet=petAt(event);
 const phrase=cats[lastPet];
 $('caption').textContent=tr(phrase);
 const scene=$('scene');
 yawn.reset();delete scene.dataset.pose;delete scene.dataset.pet;void scene.offsetWidth;
 if(canMoveCat()){
   scene.dataset.pet=String(lastPet);
   if(scene.dataset.pet==='3')yawn.start();
 }
 scheduleCat();
 if(getComputedStyle($('caption')).display==='none')toast(tr(phrase));
 $('heart').classList.remove('rise');void $('heart').offsetWidth;$('heart').classList.add('rise');
});
$('scene').addEventListener('animationend',event=>{
 const scene=$('scene');
 if(['earFlick','tuck','headLift',null,'bellyTurn','peekOutside','longReach'][scene.dataset.pet]===event.animationName)delete scene.dataset.pet;
});
for(const [id,cls] of [['light','lampOff'],['rain','dry']]){
 click(id,()=>{setAppearance(cls,isOn($(id)));if(current==='preferences')syncRoomSwitches()});
}
// Host pause and WebView visibility may arrive in either order.
let hostAsleep=false;
function roomSleep(paused){
 hostAsleep=paused;
 document.body.classList.toggle('sleeping',hostAsleep||document.hidden);
 if(paused)releaseScreen();
 revealControls();refreshClock();
}
document.addEventListener('visibilitychange',()=>{
 document.body.classList.toggle('sleeping',hostAsleep||document.hidden);
 if(document.hidden){pauseCloud();flushDraft();mute();if(autoCover)conceal()}
 else resumeAuto(true);
});
window.addEventListener('pagehide',()=>{
 yawn.reset();clearTimeout(catTimer);
 stopDraft({flush:true});toggleApi(false);forgetRemoval();if(rest)finishRest(false);mute();closeShelf();emptyLog();to.value='';letter.value='';$('query').value='';letterChanged();
 if($('modal').open)dismiss();
});

let quietTimer,showQuietClock=false,screenLease=null,leaseGeneration=0;
function revealControls(){
 clearTimeout(quietTimer);document.body.classList.remove('quietIdle');
 if(watching&&!document.hidden&&!document.body.classList.contains('sleeping')&&!$('modal').open&&!veil.open)
   quietTimer=setTimeout(()=>document.body.classList.add('quietIdle'),3000);
}
// Restart the idle countdown when a dialog closes, without polling while it is open.
const quietDialogs=new MutationObserver(revealControls);
for(const dialog of [veil,$('modal')])quietDialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',revealControls);
function releaseScreen(){
 leaseGeneration++;
 if(screenLease)screenLease.release().catch(()=>{});
 screenLease=null;
 if($('stayAwake'))press($('stayAwake'),false);
}
function updateQuietMode(){
 const tools=$('quietTools');
 tools.replaceChildren();tools.hidden=!watching;
 $('quietClock').hidden=!watching||!showQuietClock;
 revealControls();
 if(!watching){
   releaseScreen();
   if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});
   return;
 }
 const clock=button(english?'Clock':'时钟',()=>{
   showQuietClock=!showQuietClock;$('quietClock').hidden=!showQuietClock;press(clock,showQuietClock);
 },'sceneButton');
 clock.id='toggleClock';press(clock,showQuietClock);tools.append(clock);
 if(navigator.wakeLock){
   const awake=button(english?'Keep awake':'保持常亮',async()=>{
     if(screenLease)return releaseScreen();
     const token=++leaseGeneration;
     try{
       const lease=await navigator.wakeLock.request('screen');
       if(token!==leaseGeneration||document.hidden||!watching||veil.open){await lease.release();return}
       screenLease=lease;press(awake,true);
       lease.addEventListener('release',()=>{if(screenLease===lease){screenLease=null;press(awake,false)}});
     }catch{toast(english?'Screen wake lock unavailable':'当前设备无法保持常亮')}
   },'sceneButton');
   awake.id='stayAwake';press(awake,false);tools.append(awake);
 }
 if(document.fullscreenEnabled&&!android)tools.append(button(english?'Full screen':'全屏',async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{toast(english?'Full screen unavailable':'当前无法进入全屏')}
 },'sceneButton'));
}
for(const name of ['pointermove','pointerdown','focusin','keydown'])document.addEventListener(name,()=>{if(watching)revealControls()},{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseScreen()});
veil.addEventListener('focusin',releaseScreen);

// The cat reacts to time, the lamp and touch. Never inspect writing.
let catTimer,previousPose='';
let roomOutOfView=false;
// A phone can scroll the entire room out of sight while the page stays active.
// Resume on re-entry. CSS animationstart also rejoins any audible mix in progress.
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
 const entry=entries[entries.length-1];
 const away=!entry.isIntersecting||entry.intersectionRatio===0;
 if(away===roomOutOfView)return;
 roomOutOfView=away;
 const scene=entry.target;
 scene.toggleAttribute('data-away',away);
 scheduleCat();
},{threshold:[0,.001]}).observe($('scene'));
function scheduleCat(first=!previousPose){
 clearTimeout(catTimer);
 const scene=$('scene');
 if(!canMoveCat()){
   yawn.reset();delete scene.dataset.pet;delete scene.dataset.pose;return;
 }
 if(document.body.dataset.motion!=='full'||scene.classList.contains('lampOff')){
   if(scene.dataset.pose==='stretch')yawn.reset();
   delete scene.dataset.pose;return;
 }
 catTimer=setTimeout(()=>{
   if(!scene.dataset.pet&&canMoveCat()&&document.body.dataset.motion==='full'&&!scene.classList.contains('lampOff')){
     const choices=['listen','groom','look','stretch','curl','roll','window','reach'].filter(x=>x!==previousPose);
     previousPose=first?'look':choices[Math.floor(Math.random()*choices.length)];
     scene.dataset.pose=previousPose;
     if(previousPose==='stretch')yawn.start();
   }
   scheduleCat();
 },first?2400:25000+Math.random()*55000);
}
new MutationObserver(changes=>{
 if(changes.some(e=>e.attributeName==='data-motion'||['sleeping','reduced'].some(flag=>e.oldValue?.split(' ').includes(flag)!==document.body.classList.contains(flag))))scheduleCat();
}).observe(document.body,{attributes:true,attributeOldValue:true,attributeFilter:['data-motion','class']});
new MutationObserver(()=>scheduleCat()).observe($('scene'),{attributes:true,attributeFilter:['class']});
new MutationObserver(()=>scheduleCat()).observe(veil,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',()=>scheduleCat());
$('scene').addEventListener('animationend',e=>{
 if(['washFace','look','earFlick','tuck','bellyTurn','peekOutside','longReach'].includes(e.animationName))delete $('scene').dataset.pose;
});
scheduleCat(true);
