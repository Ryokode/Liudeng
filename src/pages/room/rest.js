// A rest never creates an audio context. The timer ends with this window.
let rest=null;
function finishRest(natural){
 if(!rest)return;
 clearTimeout(rest.timer);rest=null;mute();
 $('restOpen').querySelector('span').textContent=tr('小歇');$('restOpen').removeAttribute('data-active');
 if($('restStop')?.isConnected)dismiss();
 if(natural)$('caption').textContent=tr('时间到了，也可以再坐一会儿。');
}
function checkRest(){
 if(!rest)return;
 const left=rest.ends-Date.now();
 if(left<=0)finishRest(true);
 else {clearTimeout(rest.timer);rest.timer=setTimeout(checkRest,left)}
}
function beginRest(minutes,onlyWindow){
 if(rest||!Number.isInteger(minutes)||minutes<1||minutes>60)return;
 rest={ends:Date.now()+minutes*60000,timer:null,minutes};
 $('restOpen').querySelector('span').textContent=tr('小歇中');$('restOpen').dataset.active='yes';
 if(onlyWindow&&!watching)watch(true);
 updateVolume();checkRest();
}
click('restOpen',()=>{
 if(rest){
    const stop=button(tr('现在结束'),()=>{dismiss();finishRest(false)},'primary');stop.id='restStop';
    modal(tr('正在小歇'),tr('这次选了 ')+rest.minutes+tr(' 分钟。时间到了只会收住声音，不响铃，也不打断你。'));
    bottom(button(tr('继续休息'),dismiss,'secondary'),stop);return;
 }
 const choice=el('div','pills restChoices'),row=el('label','restInput'),minutes=el('input');
 minutes.type='number';minutes.min='1';minutes.max='60';minutes.step='1';minutes.value='5';
 minutes.inputMode='numeric';minutes.id='restMinutes';minutes.setAttribute('aria-label',tr('休息分钟数'));
 let onlyWindow=true;
 const start=button(tr('开始小歇'),()=>{
   const n=minutes.valueAsNumber;
   if(!Number.isInteger(n)||n<1||n>60)return;
   dismiss();beginRest(n,onlyWindow);
 },'primary');start.id='startRest';
 function sync(){
   const v=minutes.valueAsNumber;
   start.disabled=!Number.isInteger(v)||v<1||v>60;
   for(const b of choice.children)press(b,Number(b.dataset.min)===v);
 }
 for(const n of [1,3,5,10,15]){
   const b=button(n+tr(' 分钟'),()=>{minutes.value=String(n);sync()},'');b.dataset.min=String(n);choice.append(b);
 }
 minutes.oninput=sync;sync();row.append(el('span','',tr('自选时长')),minutes,el('span','',tr('分钟')));
 const hint=el('small','',tr('可选 1 到 60 分钟，只在这个窗口内计时。不会自动开启声音，已开启的声音会在最后 12 秒淡出。没有闹铃、通知或打卡。'));
 modal(tr('留几分钟给自己'),choice,row,setting(tr('开始时只看窗景'),true,v=>{onlyWindow=v}),hint);
 bottom(button(tr('取消'),dismiss),start);
});
addEventListener('pageshow',checkRest);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkRest()});
