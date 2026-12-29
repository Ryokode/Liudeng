function updateVolume(){
 const level=Number($('volume').value)/100;
 $('volume').style.setProperty('--level',$('volume').value+'%');
 if(volume&&outputEnabled!==(level>0))syncSoundscape();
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
let outputEnabled=false;
const sessionTracks={};
const mixIds=Object.keys(soundNames),layers=new Map();
const presetKey='liudeng.mix.1.'+document.documentElement.dataset.host;
let freeMix=false,mixLevels={},favoriteMix='';
try{favoriteMix=(macHost?window.ldMix:localStorage.getItem(presetKey))||''}catch{}
function blendLabel(){return freeMix?(english?'Custom mix':'自由混音'):soundLabel(selectedSound)}
function blendVoices(){
 const total=Object.values(mixLevels).reduce((a,b)=>a+b,0);
 for(const id of mixIds){
   const gain=outputEnabled?(mixLevels[id]||0)/Math.max(total,100):0;
   const voice=layers.get(id);
   if(!gain){if(voice){retire(voice);layers.delete(id)}}
   else if(voice)voice.level.gain.setTargetAtTime(gain,audio.currentTime,.09);
   else layers.set(id,voiceFor(id,gain));
 }
}
let selectedSound='rain',purrLevel=22,bedLevel=80,purring=false;
const soundLabel=id=>soundNames[id][english?1:0];
function mute(){
 ++soundEpoch;layers.clear();
 if(audio)audio.close().catch(()=>{});
 audio=volume=ambientVoice=catVoice=null;
 syncSoundButtons();
}
function syncSoundButtons(){
 const playing=!!volume,scene=$('scene'),audible=playing&&Number($('volume').value)>0;
 scene.dataset.ambience=selectedSound;
 scene.dataset.sounding=String(audible&&(freeMix?Object.values(mixLevels).some(Boolean):bedLevel>0));
 scene.dataset.purring=String(audible&&purring&&purrLevel>0);
 press($('sound'),playing);$('volume').hidden=!playing;
 $('sound').title=(playing?(english?'Mute':'静音'):(english?'Play':'播放'))+' · '+blendLabel();
 $('sound').setAttribute('aria-label',$('sound').title);
 if($('mixPlay')){
   $('mixPlay').textContent=playing?(english?'Mute':'静音'):(english?'Play':'播放');
   press($('mixPlay'),playing);
   for(const b of all('[data-track]'))press(b,!seasonSound()&&!winterNight()&&b.dataset.track===selectedSound);
   const quiet=scene.dataset.sounding==='false'&&scene.dataset.purring==='false';
   const state=!playing?(english?'Off':'未播放'):quiet?(english?'Volume at zero':'音量为零'):(english?'Playing':'播放中');
   const name=!freeMix&&bedLevel===0&&purring?(english?'Cat only':'只听小猫'):blendLabel();
   const follows=!freeMix&&seasonSound()&&bedLevel>0;
   const status=state+' · '+(follows?(english?'Season · ':'四季 · '):'')+name;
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
 selectedSound=(!freeMix&&seasonSound())||sessionTracks[view]||(winterNight()?'snow':soundPairs[view][0]);
 if(volume){
   try{
     // Keep the user's play intent and levels, but retire silent looping sources.
     outputEnabled=Number($('volume').value)>0;
     if(freeMix){
       retire(ambientVoice);ambientVoice=null;blendVoices();
     }else{
       for(const voice of layers.values())retire(voice);
       layers.clear();
       if(!outputEnabled||!bedLevel){
         retire(ambientVoice);ambientVoice=null;
       }else if(ambientVoice?.id!==selectedSound){
         const next=voiceFor(selectedSound,bedLevel/100);
         retire(ambientVoice);ambientVoice=next;
       }else ambientVoice.level.gain.setTargetAtTime(bedLevel/100,audio.currentTime,.06);
     }
     if(outputEnabled&&purring&&purrLevel){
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
   if(document.hidden||hostAsleep||veil.open)return mute();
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
       if(seasonAudio){seasonAudio=false;saveSeason();syncSeasonControls()}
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
 const custom=el('div','mixCustom');
 const presets=el('div','libraryRow');
 function refreshMix(){
   custom.replaceChildren(presets);
   for(const id of mixIds)custom.append(slider(soundLabel(id),'layer-'+id,mixLevels[id]||0,v=>{mixLevels[id]=v;syncSoundscape()}));
 }
 function loadMix(values){mixLevels=values;refreshMix();syncSoundscape()}
 const recall=button(english?'My mix':'我的组合',()=>{
   const values=favoriteMix.split(',').map(Number);
   if(values.length!==mixIds.length+1||values.some(v=>!Number.isInteger(v)||v<0||v>100))return;
   purrLevel=values.pop();purring=purrLevel>0;
   mixLevels=Object.fromEntries(mixIds.map((id,i)=>[id,values[i]]));
   openMixer();syncSoundscape();
 });
 recall.id='recallMix';recall.disabled=!favoriteMix;
 const save=button(english?'Save mix':'保存组合',async()=>{
   const box=[...mixIds.map(id=>mixLevels[id]||0),purring?purrLevel:0].join(',');
   try{
     if(macHost)await window.webkit.messageHandlers.ldShelf.postMessage({action:'mix',box});
     else localStorage.setItem(presetKey,box);
     favoriteMix=box;recall.disabled=false;toast(english?'Mix saved locally':'声音组合已保存在本机');
   }catch{toast(english?'Cannot save this mix':'无法保存组合')}
 });
 save.id='saveMix';
 presets.append(button(english?'Midnight':'城市凌晨',()=>loadMix({rain:58,traffic:21,thunder:12})),
   button(english?'Summer':'夏日海边',()=>loadMix({surf:50,chime:18,cicada:16})),
   button(english?'Reading':'夜读',()=>loadMix({hearth:48,page:21,fan:20})),save,recall);
 const independent=setting(english?'Mix independently of the view':'自由混音 · 不跟随窗景',freeMix,v=>{
   freeMix=v;if(v&&!Object.keys(mixLevels).length)mixLevels[selectedSound]=bedLevel;
   openMixer();syncSoundscape();
 },'freeMix');
 if(freeMix)refreshMix();
 panel.append(status,independent,freeMix?custom:grid,master,...(freeMix?[]:[bed]),toggle,cat,
   el('small','',freeMix?(english?'Custom levels take priority over seasonal sound.':'自由混音优先使用你调好的各轨音量。'):seasonSound()?(english?'Choose a track to switch from seasonal sound to the view.':'选择窗景声音会退出季节联动。'):english?'Sound and view change together. Set ambience to zero to hear just the cat.':'声音和窗景一起切换。把窗边声音调到零，就可以只听小猫。'));
 modal(english?'Window sounds':'窗边的声音',panel);
 bottom(button(english?'Done':'完成',dismiss,'secondary'),play);syncSoundButtons();
}
click('mix',openMixer);
