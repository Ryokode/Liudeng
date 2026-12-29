// Local appearance preferences only. The positional allowlist is shared with the Mac bridge.
// Values never contain writing, online configuration or arbitrary user input.
const palettes={
 sea:    ['雨后车站','After rain',  '#f0f5fa','#ffffff','#1a3150','#4f667e','#305d8c','#204975','#deebf9','#d4e0ee','#ffffff','#ffe2af','#edf2fc'],
 night:  ['留灯深夜','Midnight',   '#121b30','#1e2b45','#f2f5ff','#bfcee4','#ffd296','#ffe1b8','#324261','#3b4e6d','#362512','#634934','#2a314f'],
 spring: ['春日来信','Spring mail','#fff4f3','#fffcfb','#502c3d','#79505c','#974262','#76314b','#f9dfe5','#efd6d8','#ffffff','#ffe3b2','#f7e7ed'],
 amber:  ['秋日书房','Autumn',     '#faf1e3','#fffaf1','#462f26','#76553e','#8c4726','#713718','#f5e0c3','#e9d4ba','#ffffff','#ffd99b','#f9e8d8'],
 moss:   ['森林小屋','Woodland',   '#eef5ed','#fcfff9','#193f35','#49665c','#206350','#14463d','#d7ecdf','#cfe0d6','#ffffff','#fae3ae','#e8f0d6'],
 snow:   ['冬日晚雪','First snow', '#f4f4fc','#ffffff','#2a3153','#585e7b','#535993','#393f75','#e3e4fa','#dcdff1','#ffffff','#ffe2c8','#e8eefb'],
 oled:   ['纯黑夜间','OLED black', '#000000','#111214','#f1f1f2','#bec3ca','#c9dbff','#e1eaff','#22272f','#343841','#111b2e','#513f32','#151619']
};
const themeNames=()=>[
 ['system',english?'System':'跟随系统'],['clock',english?'Time of day':'随时间'],
 ...(hasDevicePalette()?[[ 'device',english?'Device colors':'系统取色']]:[]),
 ...Object.entries(palettes).map(([id,p])=>[id,p[english?1:0]])
];
const appearanceKey='Liudeng.look.1.'+document.documentElement.dataset.host;
const lookOptions={
 theme:['system','clock','device',...Object.keys(palettes)],
 view:['night','dawn','dusk','snow','summer','city','auto'],
 brightness:Array.from({length:10},(_,i)=>String(10*(i+1))),
 motion:['full','gentle','off'],
 size:['regular','large','larger']
};
const lookFlags=['contrast','compact','dry','lampOff'];
const appearance={theme:'system',view:'night',brightness:'90',motion:'full',size:'regular',contrast:false,compact:false,dry:false,lampOff:false};
try{
 const stored=macHost?window.ldLook:localStorage.getItem(appearanceKey);
 if(typeof stored==='string'){
   const fields=stored.split('|');
   for(const [name,values] of Object.entries(lookOptions)){
     const value=fields.shift();
     if(values.includes(value))appearance[name]=value;
   }
   for(const flag of lookFlags)appearance[flag]=fields.shift()==='1';
 }
}catch{}
function hasDevicePalette(){
 return android&&typeof RoomHost.accent==='function'&&RoomHost.accent(false)!=='';
}
const darkMedia=matchMedia('(prefers-color-scheme: dark)');
const stillMedia=matchMedia('(prefers-reduced-motion: reduce)');
function currentPalette(hour=new Date().getHours()){
 if(appearance.theme==='clock')return hour<6||hour>=20?'night':hour<11?'moss':hour<17?'sea':'amber';
 if(Object.hasOwn(palettes,appearance.theme))return appearance.theme;
 return (android?RoomHost.night():darkMedia.matches)?'night':'sea';
}
function applyAppearance(){
 const root=document.documentElement,body=document.body;
 const id=currentPalette(),dark=id==='night'||id==='oled';
 const colors=palettes[id].slice(2);
 if(appearance.theme==='device'&&hasDevicePalette()){
   const accent=RoomHost.accent(dark);
   if(/^#[0-9a-f]{6}$/i.test(accent)){
     colors[4]=colors[5]=accent;
     colors[8]=dark?'#101218':'#ffffff';
     // Use the same hue for selected tiles without changing the text color.
     colors[6]='color-mix(in srgb,'+accent+' 15%,'+colors[1]+')';
   }
 }
 const vars=['paper','surface','ink','muted','blue','blue2','tint','line','onAccent','warm','wash'];
 vars.forEach((name,i)=>root.style.setProperty('--'+name,colors[i]));
 root.classList.toggle('roomNight',dark);
 if(root.dataset.palette!==id&&android&&typeof RoomHost.paper==='function')RoomHost.paper(colors[0],dark);
 root.dataset.palette=id;root.style.colorScheme=dark?'dark':'light';
 body.classList.toggle('contrast',appearance.contrast);
 body.classList.toggle('reduced',stillMedia.matches||appearance.motion==='off');
 body.dataset.motion=appearance.motion;body.dataset.size=appearance.size;
 const scene=$('scene');
 scene.style.setProperty('--brightness',Number(appearance.brightness)/100);
 root.style.setProperty('--level',((Number(appearance.brightness)-10)/90*100)+'%');
 for(const [control,flag] of [['rain','dry'],['light','lampOff']]){
    press($(control),!appearance[flag]);scene.classList.toggle(flag,appearance[flag]);
 }
 for(const output of all('.brightnessValue'))output.textContent=appearance.brightness+'%';
 for(const slider of all('#brightness, #quick-brightness'))slider.value=appearance.brightness;
 for(const b of all('.motionChoices button')){
   press(b,b.dataset.value===(stillMedia.matches?'off':appearance.motion));b.disabled=stillMedia.matches;
 }
}
async function setAppearance(key,value){
 if(lookFlags.includes(key)?typeof value!=='boolean':!lookOptions[key]?.includes(value))return;
 appearance[key]=value;
 applyAppearance();
 const stored=[...Object.keys(lookOptions).map(k=>appearance[k]),...lookFlags.map(k=>Number(appearance[k]))].join('|');
 try{
   if(macHost)await window.webkit.messageHandlers.ldShelf.postMessage({action:'look',box:stored});
   else localStorage.setItem(appearanceKey,stored);
 }catch{toast(english?'Appearance changed for this window only.':'本次外观只在当前窗口生效')}
}
darkMedia.addEventListener('change',applyAppearance);
stillMedia.addEventListener('change',()=>{applyAppearance();if(current==='preferences'&&!$('modal').open)renderSettings()});
