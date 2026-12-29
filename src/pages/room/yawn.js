// One short timeline drives both the sleepy stretch and the fourth pet.
// All distances use the cat's original SVG coordinates, independent of crop.
function catYawn(scene){
 const cat=scene.querySelector('.catBody');
 const parts=new Map(),rest=[];
 for(const key of ['catChest','tailBase','catForelegs','pawShade','yawnHead','catChin','leftEar','rightEar',
   'catFace','closedEyes','whiskers','muzzle','lip','yawn','teeth','tongue','leftPaw','rightPaw','leftToes','rightToes']){
   parts.set(key,cat.querySelector('.'+key));
 }
 parts.set('jaw',$('yawnShape'));
 for(const node of parts.values()){
   for(const attr of ['d','opacity','transform','stroke-width']){
     const original=node.getAttribute(attr);
     rest.push(()=>original===null?node.removeAttribute(attr):node.setAttribute(attr,original));
   }
 }
 const set=(part,name,value)=>parts.get(part).setAttribute(name,value);
 const move=(part,value)=>set(part,'transform',value);
 const path=(part,value)=>set(part,'d',value);
 let frame=0;
 function draw(t){
   const ease=(a,b)=>{
     const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
     return x*x*(3-2*x);
   };
   const beat=(a,b,c,d)=>ease(a,b)-ease(c,d);
   // A small dip winds up the lift. The shoulders lead the jaw, then settle
   // behind it. Both front feet stay on the sill as the weight shifts.
   const breath=beat(0,.35,.50,.84)-.24*beat(.69,.82,.83,1);
   const lift=beat(.105,.48,.56,.89)-.12*beat(0,.09,.09,.24)-.09*beat(.80,.895,.895,1);
   const tilt=beat(.14,.45,.54,.83);
   const jaw=beat(.22,.492,.56,.752)-.054*beat(.492,.53,.53,.60);
   const squint=beat(.115,.39,.64,.858);
   const fold=beat(.22,.51,.60,.81)-.30*beat(.785,.83,.83,.88)+.12*beat(.86,.91,.91,.96);
   const left=beat(.16,.48,.61,.93),right=beat(.265,.565,.685,.98);
   move('catChest',`translate(0 ${-5*breath}) scale(1 ${1+breath/30})`);
   move('tailBase',`rotate(${1.55*beat(.33,.65,.72,.99)} 273 92)`);
   move('yawnHead',`translate(${-5*tilt} ${-14*lift}) rotate(${6*tilt} 112 123)`);
   set('catForelegs','opacity',beat(.13,.29,.73,.9));
   set('pawShade','opacity',.30*left);
   move('leftPaw',`translate(${-13*left} ${3*left}) rotate(${-6*left} 34 149)`);
   move('rightPaw',`translate(${-6*right} ${5*right}) rotate(${-3*right} 91 150)`);
   path('leftToes',`M${29-left} 145q-2 3 -1 6M${38+left} 145q-2 4 -1 7`);
   path('rightToes',`M${84-right} 145q-2 4 -1 7M${94+right} 145q-2 4 -1 7`);

   // The nearer ear follows the cheek outline. The far one springs back a
   // moment later, independently of its quiet listening animation.
   move('rightEar',`rotate(${11*fold} 99 56)`);
   move('leftEar',`rotate(${-11*fold} 26 66)`);
   path('catChin',`M13 86C8 67 ${8-5*fold} 45 ${13-7*fold} ${30+3*fold}C${25-4*fold} 34 36 44 45 54C54 51 66 49 76 51Q105 52 124 65C139 78 147 96 143 113C137 137 112 149 79 ${150+3*jaw}C49 ${153+6*jaw} 22 145 12 130C3 118 5 101 13 86Z`);
   move('catFace',`translate(${-2*tilt} ${-6*lift})`);
   path('closedEyes',`M28 ${100-5*squint}Q37 ${107-8*squint} 46 ${99-2*squint}M83 ${99-2*squint}Q93 ${106-8*squint} 102 ${96-4*squint}`);
   set('closedEyes','stroke-width',3.1+.85*squint);
   path('whiskers',`M37 111Q17 ${109-4*squint} -4 ${105-10*squint}M36 117Q14 119 -2 ${122+5*squint}M94 110Q116 ${107-5*squint} 134 ${103-10*squint}M94 116Q115 119 134 ${122+4*squint}`);

   // Lift the nose while opening the lower jaw. The lip and the opening
   // share a contour so even a nearly closed mouth has no floating edges.
   move('muzzle',`translate(64 ${114-2.5*squint})`);
   const w=10+5*jaw,h=4-1.5*jaw,base=5+27*jaw,arch=7-2*jaw;
   path('lip',`M0 0Q-4 ${arch} ${-w} ${h}M0 0Q4 ${arch} ${w} ${h}`);
   path('jaw',`M0 0Q-4 ${arch} ${-w} ${h}C${-w} ${5+12*jaw} ${-w*.63} ${base} 0 ${base}S${w} ${5+12*jaw} ${w} ${h}Q4 ${arch} 0 0Z`);
   set('yawn','opacity',Math.min(1,Math.max(0,9*jaw-.45)));
   set('teeth','opacity',beat(.29,.405,.612,.717));
   const curl=beat(.35,.535,.648,.746);
   move('tongue',`translate(0 ${base+1-12*curl}) rotate(${-5*curl} 0 5)`);
 }
 function reset(){
   if(!frame)return;
   cancelAnimationFrame(frame);frame=0;
   for(const restore of rest)restore();
   if(scene.dataset.pet==='3')delete scene.dataset.pet;
   if(scene.dataset.pose==='stretch')delete scene.dataset.pose;
 }
 function start(){
   const startAt=performance.now();
   function animate(now){
     const t=Math.max(0,(now-startAt)/3950);
     if(t>=1||!canMoveCat()||(scene.dataset.pet!=='3'&&scene.dataset.pose!=='stretch'))return reset();
     draw(t);frame=requestAnimationFrame(animate);
   }
   frame=requestAnimationFrame(animate);
 }
 return {start,reset};
}
