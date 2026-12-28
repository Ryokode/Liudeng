function updateVolume(){
 const level=Number($('volume').value)/100;
 $('volume').style.setProperty('--level',$('volume').value+'%');
 if(!volume||!audio)return;
 const now=audio.currentTime,gain=volume.gain,amplitude=.42*level*level;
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
// Preferences last for this window. No playback state is restored at launch.
let audio=null,volume=null,ambientVoice=null,catVoice=null,soundEpoch=0;
const sessionTracks={};
let selectedSound='rain',purrLevel=22,bedLevel=80,purring=false;
const soundLabel=id=>soundNames[id][english?1:0];
function mute(){
 ++soundEpoch;
 if(audio)audio.close().catch(()=>{});
 audio=volume=ambientVoice=catVoice=null;
 syncSoundButtons();
}
function syncSoundButtons(){
 const playing=!!volume,scene=$('scene'),audible=playing&&Number($('volume').value)>0;
 scene.dataset.ambience=selectedSound;
 scene.dataset.sounding=String(audible&&bedLevel>0);
 scene.dataset.purring=String(audible&&purring&&purrLevel>0);
 press($('sound'),playing);$('volume').hidden=!playing;
 $('sound').title=(playing?(english?'Mute':'静音'):(english?'Play':'播放'))+' · '+soundLabel(selectedSound);
 $('sound').setAttribute('aria-label',$('sound').title);
 if($('mixPlay')){
   $('mixPlay').textContent=playing?(english?'Mute':'静音'):(english?'Play':'播放');
   press($('mixPlay'),playing);
   for(const b of all('[data-track]'))press(b,b.dataset.track===selectedSound);
   const quiet=scene.dataset.sounding==='false'&&scene.dataset.purring==='false';
   const state=!playing?(english?'Off':'未播放'):quiet?(english?'Volume at zero':'音量为零'):(english?'Playing':'播放中');
   const name=bedLevel===0&&purring?(english?'Cat only':'只听小猫'):soundLabel(selectedSound);
   const status=state+' · '+name;
   if($('mixNow').textContent!==status)$('mixNow').textContent=status;
 }
}
function retire(voice){
 if(!voice)return;
 const now=audio.currentTime;
 voice.level.gain.setTargetAtTime(0,now,.11);
 voice.src.stop(now+.72);
}
function voiceFor(id,level){
 const src=audio.createBufferSource();
 src.buffer=soundTexture(audio,id);src.loop=true;
 const levelNode=new GainNode(audio,{gain:0});
 src.connect(levelNode).connect(volume);
 src.onended=()=>{src.disconnect();levelNode.disconnect()};
 let offset=0;
 if(id==='train'){
   const crossing=document.querySelector('.train')?.getAnimations?.().find(a=>a.animationName==='crossing');
   if(crossing)offset=(crossing.effect.getComputedTiming().progress||0)*30;
 }
 const start=audio.currentTime-offset;
 src.start(0,offset);
 levelNode.gain.setTargetAtTime(level,audio.currentTime,.16);
 return {id,src,level:levelNode,start};
}
// If motion resumes midway through a loop, join the current sound rather than restarting it.
const soundAnimations={catBreath:'cat',seaWash:'surf',tideLight:'surf',crossing:'train',trainLight:'train'};
$('scene').addEventListener('animationstart',event=>{
 const id=soundAnimations[event.animationName];
 const voice=id==='cat'?catVoice:ambientVoice;
 if(!id||!audio||voice?.id!==id)return;
 const animation=event.target.getAnimations?.().find(a=>a.animationName===event.animationName);
 if(!animation)return;
 const {duration,delay}=animation.effect.getTiming();
 const elapsed=(audio.currentTime-voice.start)*1000;
 animation.currentTime=(elapsed+duration+delay)%duration;
});
function syncSoundscape(){
 const view=$('scene').dataset.view;
 selectedSound=sessionTracks[view]||soundPairs[view][0];
 if(volume){
   try{
     if(ambientVoice?.id!==selectedSound){
       const next=voiceFor(selectedSound,bedLevel/100);
       retire(ambientVoice);ambientVoice=next;
     }else ambientVoice.level.gain.setTargetAtTime(bedLevel/100,audio.currentTime,.06);
     if(purring){
       if(!catVoice)catVoice=voiceFor('cat',purrLevel/100);
       else catVoice.level.gain.setTargetAtTime(purrLevel/100,audio.currentTime,.06);
     }else if(catVoice){retire(catVoice);catVoice=null}
   }catch{mute();toast(tr('当前窗口无法播放环境声'));return}
 }
 syncSoundButtons();
}
async function toggleSound(){
 if(audio)return mute();
 const epoch=++soundEpoch;
 try{
   const ctx=audio=new (window.AudioContext||window.webkitAudioContext)();
   await ctx.resume();
   if(epoch!==soundEpoch)return;
   if(document.hidden||veil.open)return mute();
   volume=ctx.createGain();volume.gain.value=0;volume.connect(ctx.destination);
   syncSoundscape();updateVolume();
 }catch{if(epoch===soundEpoch){mute();toast(tr('当前窗口无法播放环境声'))}}
}
click('sound',toggleSound);
$('volume').oninput=()=>{updateVolume();syncSoundButtons()};
function openMixer(){
 const grid=el('div','soundGrid'),status=el('p','mixNow');
 status.id='mixNow';status.setAttribute('aria-live','polite');
 for(const view of views()){
   const group=el('div','soundGroup '+view.id);
   group.setAttribute('role','group');group.setAttribute('aria-label',view.name);
   const heading=el('span','',view.name),swatch=el('span','swatch');
   swatch.setAttribute('aria-hidden','true');heading.prepend(swatch);group.append(heading);
   for(const id of soundPairs[view.id]){
     const b=button(soundLabel(id),()=>{
       sessionTracks[view.id]=id;
       if(activeView().id!==view.id)setAppearance('view',view.id);
       landscape(activeView());syncRoomSwitches();
     },'soundChoice');
     b.dataset.track=id;group.append(b);
   }
   grid.append(group);
 }
 const slider=(label,id,value,change)=>{
   const row=el('label','brightnessControl soundLevel'),control=el('input'),readout=el('span','',value+'%');
   control.type='range';control.min=0;control.max=100;control.id=id;control.value=value;control.setAttribute('aria-label',label);
   const paint=()=>{
     readout.textContent=control.value+'%';
     control.setAttribute('aria-valuetext',readout.textContent);
     control.style.setProperty('--level',readout.textContent);
   };
   paint();control.oninput=()=>{paint();change(Number(control.value))};
   row.append(el('span','',label),control,readout);return row;
 };
 const master=slider(english?'Volume':'总音量','mixVolume',$('volume').value,v=>{$('volume').value=v;updateVolume();syncSoundButtons()});
 const bed=slider(english?'Ambience':'窗边声音','mixBed',bedLevel,v=>{bedLevel=v;syncSoundscape()});
 const cat=slider(english?'Cat':'轻鼾音量','mixCat',purrLevel,v=>{purrLevel=v;syncSoundscape()});
 cat.hidden=!purring;
 const toggle=setting(english?'Soft cat snores':'小猫轻轻打鼾',purring,value=>{
   purring=value;cat.hidden=!value;syncSoundscape();
 },'purr');
 const play=button('',toggleSound,'primary');play.id='mixPlay';
 const panel=el('div','soundPanel');
 panel.append(status,grid,master,bed,toggle,cat,
   el('small','',english?'Sound and view change together. Set ambience to zero to hear just the cat.':'声音和窗景一起切换。把窗边声音调到零，就可以只听小猫。'));
 modal(english?'Window sounds':'窗边的声音',panel);
 bottom(button(english?'Done':'完成',dismiss,'secondary'),play);syncSoundButtons();
}
click('mix',openMixer);
