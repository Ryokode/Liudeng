const views=()=>([
 {id:'night',name:tr('雨夜窗边'),motion:tr('细雨'),caption:tr('雨在窗上，写了又擦。'),alt:tr('月光洒在窗台和蜷着的白猫身上，桌上有一盏橘色的小灯')},
 {id:'dawn',name:tr('晨光海边'),motion:tr('飞鸟'),caption:tr('白帆把晨光缝进海里。'),alt:tr('晨光下的海面有白帆，远处是灯塔，猫在窗边睡着了')},
 {id:'dusk',name:english?'Evening train':'黄昏列车',motion:english?'Breeze':'晚风',caption:tr('黄昏买了一张靠窗的票。'),alt:english?'An orange train crossing a bay beneath a peach sky':'橘色列车穿过晚霞下的海湾，水面映着落日'},
 {id:'summer',name:english?'Summer fields':'夏日乡间',motion:english?'Birds':'飞鸟',caption:english?'A small road winds through the rice fields.':'田埂尽头，云又长高了一点。',alt:english?'Green paddies below a bank of summer clouds':'白云、稻田与电线杆，远处一座小屋'},
 {id:'city',name:english?'Midnight city':'深夜都市',motion:english?'Traffic':'车流',caption:english?'A bus crosses the last pool of light.':'最后一班车驶过天桥。',alt:english?'Crescent moon over neon rooftops and a passing bus':'弯月下的霓虹街区与高架上的巴士'},
 {id:'snow',name:tr('雪夜小屋'),motion:tr('细雪'),caption:tr('雪藏起了路，灯还记得。'),alt:tr('雪山前有亮灯的小木屋，白猫蜷在台灯旁')}
]);
function syncSeason(date){
 const season=['frost','blossom','summer','autumn'][Math.floor(((date.getMonth()+1)%12)/3)];
 $('scene').dataset.season=appearance.view==='auto'?season:'';
}
function landscape(scene){
 $('scene').dataset.view=scene.id;
 updateDaylight(new Date());
 syncSeason(new Date());syncSoundscape();
 $('caption').textContent=scene.caption;
 $('roomTitle').textContent=scene.alt;
 document.querySelector('.artViewport').setAttribute('aria-label',scene.alt);
 $('rain').querySelector('span').textContent=scene.motion;
 $('rain').title=tr('切换')+scene.motion;
 $('changeView').setAttribute('aria-label',tr('切换窗景，当前为')+scene.name);
 $('changeView').title=scene.name+tr(' · 切换窗景');fitArt();
}
function sceneForHour(hour){
 return hour<6||hour>=20?'night':hour<16?'dawn':'dusk';
}
function activeView(){
 return views().find(v=>v.id===(appearance.view==='auto'?sceneForHour(time):appearance.view));
}
function syncRoomSwitches(){
 if($('lampSwitch'))$('lampSwitch').checked=!appearance.lampOff;
 if($('weatherSwitch'))$('weatherSwitch').checked=!appearance.dry;
 for(const b of all('[data-landscape]'))press(b,b.dataset.landscape===appearance.view);
}
function landscapeTiles(close){
 const panel=el('div','landscapes');
 for(const view of [...views(),{id:'auto',name:english?'By time':'随时间'}]){
   const b=button(view.name,()=>{
     setAppearance('view',view.id);landscape(activeView());syncRoomSwitches();
     if(close)dismiss();
   },'viewTile '+view.id);
   const swatch=el('span','swatch');swatch.setAttribute('aria-hidden','true');
   b.dataset.landscape=view.id;b.prepend(swatch);
   press(b,appearance.view===view.id);panel.append(b);
 }
 return panel;
}
click('changeView',()=>{
 modal(tr('换一扇窗'),landscapeTiles(true),brightnessControl('quick-'),motionControl('quick-'),
    el('small','',english?'By time adds seasonal details. Sea from 06:00, train from 16:00, rain from 20:00. Sound stays off until you start it.':'随时间模式带有四季点缀。早上 6 点看海，下午 4 点看列车，晚上 8 点看雨。换景不会自动播放声音。'));
 bottom(layoutButton(),button(tr('返回'),dismiss,'secondary'));
});
// Wake only at the next local hour. Re-evaluate after the device sleeps or the date changes.
let clockTask;
function refreshClock(){
 clearTimeout(clockTask);
 if(document.hidden||hostAsleep||veil.open)return;
 const date=new Date(),oldDay=$('roomDate').dateTime;
 time=date.getHours();
 const today=localDay(date),greeting=tr(time<5?'夜深了':time<11?'早上好':time<14?'中午好':time<18?'下午好':'晚上好');
 $('timeTag').textContent=greeting;
 $('roomDate').dateTime=today;
 $('roomDate').textContent=greeting+'  ·  '+dateLabel(today,{weekday:'short',month:'short',day:'numeric'});
 if(oldDay&&oldDay!==today){
   if(selectedDay===oldDay)selectedDay=today;
   if(current==='calendar')renderCalendar();
 }
 if(!oldDay||$('scene').dataset.view!==activeView().id)landscape(activeView());
 syncSeason(date);
 if(appearance.theme==='clock'&&currentPalette()!==document.documentElement.dataset.palette)applyAppearance();
 const minute=date.getMinutes();
 updateDaylight(date);
 if(watching){
   $('quietClock').dateTime=date.toISOString();
   $('quietClock').textContent=String(time).padStart(2,'0')+':'+String(minute).padStart(2,'0')+' · '+dateLabel(today,{month:'short',day:'numeric',weekday:'short'});
 }
 $('minuteHand').setAttribute('transform','rotate('+minute*6+')');
 $('hourHand').setAttribute('transform','rotate('+((time%12)*30+minute/2)+')');
 const boundary=new Date(date);
 if(watching)boundary.setMinutes(minute+1,0,20);
 else boundary.setHours(time+1,0,0,20);
 clockTask=setTimeout(refreshClock,Math.max(1000,boundary-date));
}
new MutationObserver(refreshClock).observe(veil,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',refreshClock);
addEventListener('pageshow',refreshClock);
addEventListener('pagehide',()=>clearTimeout(clockTask));

function updateDaylight(date){
 const sun=(date.getHours()+date.getMinutes()/60-5.5)/14;
 const daylight=['dawn','dusk','summer'].includes($('scene').dataset.view);
 const panes=$('sunPanes');
 panes.setAttribute('opacity',daylight&&sun>0&&sun<1?String(.19*Math.sin(Math.PI*sun)):'0');
 panes.setAttribute('fill',sun>.7?'#ffb47a':'#fff0c6');
 panes.setAttribute('transform','translate(0 666) skewX('+Math.round(14-38*sun)+') translate(0 -666)');
}
