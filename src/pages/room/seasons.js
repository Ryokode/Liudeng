// A separate preference keeps older appearance records valid on every host.
// Never request location. Both automatic calendars use the device's civil month.
const seasonSet={
 blossom:['春','Spring','樱花','Cherry blossoms','brook','cherry','#fff0f3'],
 summer:['夏','Summer','绿荫与萤火','Leaves and fireflies','cicada','elm','#d2f19b'],
 autumn:['秋','Autumn','红枫','Maple leaves','reeds','maple','#ffb346'],
 frost:['冬','Winter','枝头积雪','Snow on the branches','snow','snowStar','#ffffff']
};
const seasonKey='Liudeng.seasons.1.'+document.documentElement.dataset.host;
let seasonMode='north',seasonAudio=false;
try{
 const record=macHost?window.ldSeasons:localStorage.getItem(seasonKey);
 if(typeof record==='string'&&/^(north|south|none|blossom|summer|autumn|frost)\|[01]$/.test(record)){
   const [preset,linked]=record.split('|');
   seasonMode=preset;seasonAudio=preset!=='none'&&linked==='1';
 }
}catch{}
async function saveSeason(){
 const box=seasonMode+'|'+Number(seasonAudio);
 try{
   if(macHost)await window.webkit.messageHandlers.ldShelf.postMessage({action:'seasons',box});
   else localStorage.setItem(seasonKey,box);
 }catch{toast(english?'Season changed for this window only.':'本次季节选择只在当前窗口生效')}
}
function seasonFor(date){
 if(seasonMode==='none')return '';
 if(Object.hasOwn(seasonSet,seasonMode))return seasonMode;
 const month=(date.getMonth()+(seasonMode==='south'?7:1))%12;
 return ['frost','blossom','summer','autumn'][Math.floor(month/3)];
}
function seasonSound(){
 const spec=seasonSet[$('scene').dataset.season];
 return seasonAudio&&spec?spec[4]:'';
}
// An explicit rain track takes precedence over snowfall on the city window.
function winterNight(){
 return $('scene').dataset.view==='night'&&$('scene').dataset.season==='frost'&&(!sessionTracks.night||seasonAudio);
}
function syncSeason(date,force=false){
 const scene=$('scene'),id=seasonFor(date),view=activeView();
 if(!force&&scene.dataset.season===id)return;
 scene.dataset.season=id;
 const detail=seasonSet[id]?.[english?3:2];
 const alt=view.alt+(detail?' · '+detail:'');
 $('roomTitle').textContent=alt;
 document.querySelector('.artViewport').setAttribute('aria-label',alt);
 const snow=winterNight();
 scene.toggleAttribute('data-snow-night',snow);
 $('caption').textContent=snow?(english?'A little snow gathers on the sill.':'窗沿上，悄悄积了一层雪。'):view.caption;
 const label=snow?(english?'Snow':'落雪'):view.motion;
 $('rain').querySelector('span').textContent=label;
 $('rain').title=tr('切换')+label;
 syncSeasonControls();
 syncSoundscape();
}
function chooseSeason(next){
 seasonMode=next;
 if(next==='none')seasonAudio=false;
 syncSeason(new Date(),true);
 saveSeason();
}
function syncSeasonControls(){
 const id=$('scene').dataset.season;
 for(const group of all('.seasonPicker')){
   group.querySelector('select').value=Object.hasOwn(seasonSet,seasonMode)?'fixed':seasonMode;
   for(const b of group.querySelectorAll('[data-pick-season]')){
     press(b,id===b.dataset.pickSeason);
   }
   const control=group.querySelector('input');
   control.checked=seasonAudio;control.disabled=!id;
   const spec=seasonSet[id];
   group.querySelector('.seasonInfo').textContent=spec?
     spec[english?3:2]+' · '+soundLabel(spec[4]):(english?'No seasonal details':'不显示季节点缀');
 }
}
function seasonPanel(){
 const box=el('section','seasonPicker');
 const row=el('div','between'),title=el('strong','',english?'Seasons':'窗边四季');
 const mode=el('select','seasonMode');
 mode.setAttribute('aria-label',english?'Season setting':'季节切换方式');
 const options=[['north','随月份 · 北半球','Month · North'],['south','随月份 · 南半球','Month · South'],
   ['fixed','固定季节','Fixed season'],['none','关闭','Off']];
 for(const [id,zh,en] of options)mode.add(new Option(english?en:zh,id));
 mode.value=Object.hasOwn(seasonSet,seasonMode)?'fixed':seasonMode;
 mode.onchange=()=>chooseSeason(mode.value==='fixed'?seasonFor(new Date())||'blossom':mode.value);
 row.append(title,mode);
 const tiles=el('div','seasonTiles');
 tiles.setAttribute('role','group');
 tiles.setAttribute('aria-label',english?'Choose a fixed season':'选择固定季节');
 const current=seasonFor(new Date());
 for(const [id,spec] of Object.entries(seasonSet)){
   const b=button(spec[+english],()=>chooseSeason(id),'seasonChoice');
   const icon=glyph('leaf'),use=icon.querySelector('use');
   use.setAttribute('href','#'+spec[5]);use.setAttribute('color',spec[6]);
   icon.setAttribute('viewBox',id==='summer'?'-28 -51 56 56':id==='autumn'?'-34 -35 68 68':id==='frost'?'-10 -10 20 20':'-22 -22 44 44');
   icon.setAttribute('class','seasonIcon');
   const badge=el('span','seasonBadge');badge.append(icon);
   b.prepend(badge);b.dataset.pickSeason=id;press(b,id===current);tiles.append(b);
 }
 const footer=el('div','seasonOptions');
 const toggle=setting(english?'Seasonal sound':'声音随季节',seasonAudio,on=>{
   seasonAudio=on&&seasonMode!=='none';saveSeason();syncSeason(new Date(),true);
 });
 toggle.querySelector('input').disabled=!current;
 const spec=seasonSet[current];
 const info=el('small','seasonInfo',spec?spec[english?3:2]+' · '+soundLabel(spec[4]):(english?'No seasonal details':'不显示季节点缀'));
 footer.append(info,toggle);
 box.append(row,tiles,footer);
 return box;
}
