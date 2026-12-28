// Local, non-musical sound textures. No samples, microphone, requests or recurring timers.
// Each loop has an integer number of slow swells. The small overlap joins the random bed.
const soundPairs={
 night:['rain','eaves'], dawn:['surf','breeze'], dusk:['train','reeds'], snow:['snow','hearth'],summer:['cicada','brook'],city:['traffic','fan']
};
const soundNames={
 thunder:['远雷','Distant thunder'],traffic:['城市车流','Traffic'],chime:['风铃','Wind chime'],cicada:['蝉鸣','Cicadas'],
 cricket:['夏夜虫鸣','Crickets'],page:['翻书','Turning pages'],brook:['溪流','Brook'],fan:['空调','Air conditioner'],
 rain:['窗边细雨','Soft rain'],eaves:['檐下滴答','Rain on the eaves'],
 surf:['潮起潮落','Rolling surf'],breeze:['清晨海风','Sea breeze'],
 train:['远处列车','Distant train'],reeds:['河岸芦苇','Rustling reeds'],
 snow:['雪中微风','Snowfall'],hearth:['炉火轻响','Hearth']
};
// Trim the loudest crests without normalizing away the quiet passages.
const soundTrim={eaves:1.14,surf:.84,breeze:.92,train:.91,reeds:1.12,hearth:1.06};
function soundTexture(ctx,id){
 const trim=soundTrim[id]||1;
 const rate=24000,seconds=id==='train'?30:id==='cat'?9.6:12;
 const frames=Math.round(rate*seconds),overlap=1200;
 const buf=ctx.createBuffer(id==='cat'?1:2,frames,rate);
 const pi=Math.PI;
 for(let ch=0;ch<buf.numberOfChannels;ch++){
   const data=buf.getChannelData(ch);
   let deep=0,mid=0,low=0,sub=0,drip=0,click=0,rustle=0,breath=0;
   let swell=0,draft=0,pass=0,dropPhase=0,dropSpeed=0,air=0,airVel=0;
   for(let i=0;i<frames+overlap;i++){
     const t=i/rate,noise=Math.random()*2-1;
     // Separate the sound of the room from the rougher sound beyond the glass.
     deep+=.021*(noise-deep);low+=.075*(noise-low);mid+=.32*(noise-mid);
     sub+=.012*(deep-sub);
     // Slow changes in air pressure need only a 200 Hz control rate.
     if(i%120===0){
       swell=.5-.5*Math.cos(pi*t/3);
       draft=.5+.31*Math.sin(pi*t/6)+.17*Math.sin(pi*t/1.5+ch*.6);
       if(id==='train')pass=t<15.6?Math.sin(pi*t/15.6)**2:0;
     }
     let x=0;
     switch(id){
       case 'thunder':{
         const s=Math.max(0,t-1);
         x=sub*(.18+6*Math.min(1,9*s)*Math.exp(-.52*s)*(1+.25*Math.sin(17*s)))+deep*.11;break;
       }
       case 'traffic':{
         const car=1/(1+((t-5-.65*ch)*.88)**2);
         x=sub*(.85+1.5*car)+deep*.38+low*(.07+.7*car)+mid*.09*car;break;
       }
       case 'chime':{
         const s=t%6;
         x=deep*.15+.13*Math.sin(2*pi*(t<6?1357:1814)*s)*Math.min(1,90*s)*Math.exp(-1.3*s);break;
       }
       case 'cicada':
         x=(noise-mid)*.065*(.4+.6*swell)*(.6+.4*Math.sin(2*pi*74*t))+low*.12;break;
       case 'cricket':{
         const s=t%1.5;
         x=.084*Math.sin(2*pi*(3540+ch*25)*t)*(s<.42?Math.sin(pi*s/.07)**4:0)*(.5+.5*draft)+deep*.17;break;
       }
       case 'page':{
         const s=t%6;
         x=(s<.7?Math.sin(pi*s/.7)**2*(.5*mid+.16*noise)*(.7+.3*Math.cos(40*s)):0)+low*.08;break;
       }
       case 'brook':
         if(Math.random()<.00063){drip=.14;dropPhase=0;dropSpeed=.17+Math.random()*.25}
         drip*=.997;dropPhase+=dropSpeed*(1+drip);
         x=.45*low+.14*mid+drip*Math.sin(dropPhase);break;
       case 'fan':
         x=deep*.7+low*.21+.026*Math.sin(2*pi*92*t);break;
       case 'rain':
       case 'eaves':{
         const near=id==='eaves';
         if(Math.random()<(near ? .00005 : .0012)){
           drip=near ? .32+.31*Math.random() : .36*Math.random();
           dropPhase=0;dropSpeed=.135+.16*Math.random();
         }
         if(near){
           // A wet wooden sill. The cavity of each drop closes as it lands.
           drip*=.9977;dropPhase+=dropSpeed*(1-.4*drip);
           x=(.78*low+.12*mid)*(.68+.27*draft)+drip*(.63*Math.sin(dropPhase)+.56*mid);
         }else{
           drip*=.987;
           x=(low*.91+mid*.32)*(.64+.26*draft)+drip*mid;
         }
         break;
       }
       case 'surf':{
         const crest=swell*swell;
         x=sub*(1.8+1.5*swell)+deep*(.62+.88*swell)+(mid-low)*(.024+.49*crest)+low*.18;
         break;
       }
       case 'breeze':
         // A broad, gently moving band of air over the water.
         airVel+=.078*(noise-air-(.53-.2*draft)*airVel);air+=.078*airVel;
         x=deep*.67+low*.26+airVel*(.25+.51*draft)+mid*.065;break;
       case 'train':{
         // Match the paired rail joints to the 52% bridge crossing.
         const rail=t%.52;
         if(rail<1/rate||Math.abs(rail-.112)<.5/rate)click=1;
         click*=.9986;
         x=sub*(1.5+.96*pass)+deep*(.69+.83*pass)+low*(.17+pass*.42)+mid*(.03+click*.44*pass);
         break;
       }
       case 'reeds':
         if(Math.random()<.00015)rustle=.45+.55*Math.random();
         rustle*=.9996;
         x=deep*.81+low*.31+(mid-low)*(.12+.43*rustle)*(.65+draft);break;
       case 'snow':
         x=sub*2.12+deep*(.69+.64*draft)+low*(.07+.12*swell)+mid*.022;break;
       case 'hearth':
         if(Math.random()<.00012)click=.4+Math.random()*.55;
         click*=.991;
         x=deep*(1+.36*swell)+low*.34+mid*(.045+click);break;
       case 'cat':{
         // A soft, slightly uneven rumble on the out-breath, then a quieter inhale.
         const phase=t%4.8/4.8;
         const out=phase<.57?Math.sin(pi*phase/.57)**2:0;
         const inhale=phase>.61?Math.sin(pi*(phase-.61)/.39)**2:0;
         const pulse=(.5+.5*Math.cos(2*pi*25*t+1.7*Math.sin(2*pi*phase)+sub*2))**3;
         breath+=.041*(deep-breath);
         const rumble=(deep+breath)*(.38+1.85*pulse)+.22*low;
         x=(out+.48*inhale)*(rumble+.29*(pulse-.31));
         break;
       }
     }
     x=Math.max(-.94,Math.min(.94,x*trim));
     if(i<frames)data[i]=x;
     else{
       const j=i-frames,fade=j/overlap;
       data[j]=x*(1-fade)+data[j]*fade;
     }
   }
 }
 return buf;
}
