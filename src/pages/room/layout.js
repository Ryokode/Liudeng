// The stored record is a finish index and six (x, y, shown) triples in room coordinates.
const layoutButton=(()=>{
 const pieces=[
  {key:'lamp',name:['台灯','Lamp'],x:174,y:550,w:188,h:294,min:516,max:585},
  {key:'plant',name:['绿植','Plant'],x:590,y:518,w:164,h:226,min:507,max:531},
  {key:'mug',name:['杯子','Cup'],x:276,y:678,w:106,h:86,min:668,max:790},
  {key:'book',name:['蓝书','Book'],x:196,y:764,w:208,h:88,min:751,max:825},
  {key:'journal',name:['手帐','Journal'],x:499,y:774,w:270,h:114,min:764,max:832},
  {key:'whale',name:['小鲸鱼','Whale'],x:350,y:799,w:114,h:76,min:709,max:841}
 ];
 const finishes=[
  ['暮色','Dusk','#3f4156','#5b4858','#222d50'],
  ['浅橡木','Oak','#a37863','#d8a475','#805546'],
  ['胡桃木','Walnut','#4a3138','#875341','#32243a']
 ];
 const key='Liudeng.layout.1.'+document.documentElement.dataset.host;
 const initial=()=>[0,...pieces.flatMap(p=>[p.x,p.y,p.key==='whale'?0:1])];
 function inBounds(p,x,y){
   const side=p.w/2+6;
   return [Math.max(side,Math.min(720-side,Math.round(x))),Math.max(p.min,Math.min(p.max,Math.round(y)))];
 }
 function restore(){
   try{
     const v=macHost?window.ldLayout:localStorage.getItem(key);
     if(typeof v==='string'&&/^[0-2](,[0-9]{1,3},[0-9]{1,3},[01]){6}$/.test(v)){
       const values=v.split(',').map(Number);
       if(pieces.every((p,i)=>{
         const x=values[1+3*i],y=values[2+3*i];
         const [a,b]=inBounds(p,x,y);
         return x===a&&y===b;
       }))return values;
     }
   }catch{}
   return initial();
 }
 function render(art,values,preview=false){
   art.querySelectorAll((preview?'#arrange-desk':'#desk')+' stop').forEach((stop,i)=>{
     stop.setAttribute('stop-color',finishes[values[0]][i+2]);
   });
   const grain=['','oakGrain','walnutGrain'][values[0]];
   art.querySelector('.deskGrain').setAttribute('fill',grain?'url(#'+(preview?'arrange-':'')+grain+')':'none');
   pieces.forEach((p,i)=>{
     const item=art.querySelector('[data-piece="'+p.key+'"]'),n=i*3+1;
     item.setAttribute('transform','translate('+(values[n]-p.x)+' '+(values[n+1]-p.y)+')');
     item.setAttribute('display',values[n+2]?'inline':'none');
   });
 }
 const room=$('scene').querySelector('.room');
 let saved=restore();
 render(room,saved);
 // Work on a static copy, including isolated SVG definitions for phones hiding the room.
 function previewRoom(){
   const copy=room.cloneNode(true),scene=$('scene');
   copy.setAttribute('class','layoutArt');copy.setAttribute('viewBox','0 350 720 550');
   copy.setAttribute('preserveAspectRatio','xMidYMid meet');
   for(const group of copy.querySelectorAll('.view')){
     if(group.classList.contains('view'+scene.dataset.view[0].toUpperCase()+scene.dataset.view.slice(1)))group.style.display='inline';
     else group.remove();
   }
   copy.querySelector('.surround')?.remove();
   for(const group of copy.querySelectorAll('.season')){
     if(!scene.dataset.season||!group.classList.contains(scene.dataset.season))group.remove();
     else{
       group.style.display='inline';
       if(appearance.dry||scene.dataset.view==='snow'||(scene.dataset.view==='night'&&!winterNight()&&scene.dataset.season==='frost'))
         group.querySelector('.seasonAir')?.remove();
     }
   }
   if(winterNight())for(const group of copy.querySelectorAll('.rain,.glassDrops'))group.remove();
   for(const item of copy.querySelectorAll('[id]'))item.id='arrange-'+item.id;
   for(const item of copy.querySelectorAll('[href],[fill],[stroke],[clip-path],[mask],[filter]')){
     for(const attr of item.attributes){
       if(attr.value.startsWith('url(#'))attr.value=attr.value.replace('url(#','url(#arrange-');
       else if(attr.name==='href'&&attr.value.startsWith('#'))attr.value='#arrange-'+attr.value.slice(1);
     }
   }
   copy.classList.toggle('lampOff',appearance.lampOff);
   copy.classList.toggle('dry',appearance.dry);
   copy.style.setProperty('--brightness',String(Number(appearance.brightness)/100));
   return copy;
 }
 function edit(){
   let values=saved.slice(),selected=0,drag=null;
   const panel=el('div','layoutPanel'),art=previewRoom();
   panel.setAttribute('role','group');panel.setAttribute('aria-label',english?'Desk layout':'书桌布置');
   const history=[];
   function remember(){
     history.push(values.slice());
     if(history.length>60)history.shift();
   }
   const undo=iconAction('undoDesk',english?'Undo last change':'撤销上一步',()=>{
     if(!history.length)return;
     values=history.pop();draw();
   },'layoutUndo');
   undo.id='undoLayout';
   const hint=el('small','',english?'Drag an item or select one and use the arrows. The room may crop at the edges.':'拖动物件，或选中后用方向键微调。窄屏下两侧可能被裁切。');
   const tabs=el('div','layoutTabs'),controls=el('div','layoutTools'),woods=el('div','layoutWoods');
   const status=el('span','layoutStatus');status.setAttribute('role','status');
   const hide=button('',()=>{remember();values[3+3*selected]^=1;draw()},'secondary');
   hide.id='showPiece';
   const reset=button(english?'Reset all':'全部复位',()=>{remember();values=initial();selected=0;draw()});
   reset.id='resetLayout';
   const move=([dx,dy],step=6)=>{
     const k=3*selected+1;
     if(!values[k+2])return;
     const [x,y]=inBounds(pieces[selected],values[k]+step*dx,values[k+1]+step*dy);
     if(x===values[k]&&y===values[k+1])return;
     remember();values[k]=x;values[k+1]=y;
     draw();
   };
   const directions=[['←','向左','Left',-1,0],['↑','向上','Up',0,-1],['↓','向下','Down',0,1],['→','向右','Right',1,0]];
   directions.forEach(([arrow,zh,en,x,y])=>{
     const control=button(arrow,()=>move([x,y]),'secondary');
     control.setAttribute('aria-label',english?en:zh);control.dataset.move=en;
     controls.append(control);
   });
   controls.append(hide,undo);
   panel.addEventListener('keydown',e=>{
     if(e.isComposing||drag)return;
     if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){
       e.preventDefault();undo.click();return;
     }
     if(e.altKey||e.metaKey||e.ctrlKey)return;
     const direction=directions.find(d=>'Arrow'+d[2]===e.key);
     if(!direction)return;
     e.preventDefault();move(direction.slice(3),e.shiftKey?24:2);
   });
   const handles=pieces.map((p,i)=>{
     const tab=button(p.name[+english],()=>{selected=i;draw()},'layoutTab');
     tab.dataset.arrange=p.key;tabs.append(tab);
     const rect=document.createElementNS(art.namespaceURI,'rect');
     rect.setAttribute('width',p.w);rect.setAttribute('height',p.h);rect.setAttribute('rx',18);
     rect.setAttribute('class','layoutHandle');rect.dataset.handle=p.key;
     art.append(rect);
     rect.onpointerdown=e=>{
       if(!e.isPrimary||e.button!==0||drag)return;
       e.preventDefault();selected=i;
       const a=point(e);
       drag={id:e.pointerId,i,x:values[1+3*i]-a.x,y:values[2+3*i]-a.y};
       art.setPointerCapture(e.pointerId);draw();
     };
     return rect;
   });
   function point(e){
     const v=art.createSVGPoint();v.x=e.clientX;v.y=e.clientY;
     return v.matrixTransform(art.getScreenCTM().inverse());
   }
   art.onpointermove=e=>{
     if(!drag||drag.id!==e.pointerId)return;
     const a=point(e),k=1+3*drag.i;
     const [x,y]=inBounds(pieces[drag.i],a.x+drag.x,a.y+drag.y);
     if(x===values[k]&&y===values[k+1])return;
     if(!drag.moved){remember();drag.moved=true}
     values[k]=x;values[k+1]=y;
     draw();
   };
   art.onlostpointercapture=art.onpointercancel=art.onpointerup=e=>{
     if(drag?.id!==e.pointerId)return;
     if(e.type==='pointercancel'&&drag.moved){values=history.pop();draw()}
     drag=null;
   };
   woods.append(el('span','',english?'Desk':'桌面'));
   const swatches=finishes.map((wood,i)=>{
     const b=button(wood[+english],()=>{if(values[0]!==i){remember();values[0]=i;draw()}},'layoutTab');
     b.dataset.finish=i;b.style.setProperty('--wood',wood[3]);woods.append(b);return b;
   });
   function draw(){
     undo.disabled=history.length===0;
     render(art,values,true);
     handles.forEach((rect,i)=>{
       const p=pieces[i],k=i*3+1,tab=tabs.children[i],visible=values[k+2];
       press(tab,i===selected);
       tab.classList.toggle('putAway',!visible);
       tab.setAttribute('aria-label',p.name[+english]+(visible?'':english?', put away':'，已收起'));
       rect.setAttribute('x',values[k]-p.w/2);rect.setAttribute('y',values[k+1]-p.h/2);
       rect.setAttribute('display',visible?'inline':'none');
       rect.classList.toggle('chosen',selected===i);
     });
     if(art.lastChild!==handles[selected])art.append(handles[selected]);
     swatches.forEach((b,i)=>press(b,values[0]===i));
     const k=1+3*selected,visible=values[k+2];
     for(const b of controls.querySelectorAll('[data-move]'))b.disabled=!visible;
     hide.textContent=visible?(english?'Put away':'收起'):(english?'Place':'摆上');
     status.textContent=pieces[selected].name[+english]+' '+(visible?values[k]+', '+values[k+1]:(english?'put away':'已收起'));
   }
   panel.append(art,tabs,controls,woods,hint,status);
   draw();modal(english?'Arrange the desk':'布置书桌',panel);
   const save=button(english?'Save':'保存',async()=>{
     saved=values.slice();render(room,saved);dismiss();
     const box=saved.join(',');
     try{
       if(macHost)await window.webkit.messageHandlers.ldShelf.postMessage({action:'layout',box});
       else localStorage.setItem(key,box);
       toast(english?'Desk saved':'已保存书桌布置');
     }catch{toast(english?'Desk changed for this window only.':'本次布置只在当前窗口生效')}
   },'primary');
   save.id='saveLayout';
   bottom(reset,button(tr('取消'),dismiss,'secondary'),save);
 }
 return ()=>{
   const b=button(english?'Arrange the desk':'布置书桌',edit,'secondary');
   b.classList.add('arrangeDesk');return b;
 };
})();
