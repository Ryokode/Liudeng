// Window controls. There is no audio context, timer or audio file on initial load.
let watching=false;
function watch(on){
 watching=on;
 if(android)RoomHost.fullscreen(on);
 document.body.classList.toggle('watch',on);press($('focus'),on);
 $('focus').title=on?'回到房间（Esc）':'只看窗景';
 $('focus').setAttribute('aria-label',$('focus').title);
 $('focus').focus({preventScroll:true});fitArt();
}
click('focus',()=>watch(!watching));
let autoCover=native,coveredFocus=null;
const veil=$('curtain');
function conceal(){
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
}
veil.oncancel=e=>e.preventDefault();
click('cover',conceal);click('returnRoom',reveal);
addEventListener('keydown',e=>{
 if(e.isComposing||composing||e.repeat||veil.open)return;
 if((e.metaKey||e.ctrlKey)&&e.key==='.'){e.preventDefault();conceal();return}
 if(e.key!=='Escape'||$('modal').open||e.defaultPrevented)return;
 e.preventDefault();
 if(watching)watch(false);else conceal();
});
function fitArt(){
 const scene=$('scene'),art=scene.querySelector('.room');
 const r=scene.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const ratio=r.width/r.height;
 // Keep the sill and sleeping cat reachable when the window becomes very wide.
 const compact=ratio>1.05,shift=compact?Math.max(0,Math.min(495,Math.round(636-395/ratio))):0;
 art.setAttribute('viewBox',compact?'0 '+shift+' 720 '+720/ratio:'0 0 720 900');
 const a=scene.querySelector('.sleepcat').getBoundingClientRect();
 const l=Math.max(0,a.left-r.left),t=Math.max(0,a.top-r.top);
 const w=Math.min(r.width-l,a.width),h=Math.min(r.height-t,a.height);
 Object.assign($('cat').style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'});
 Object.assign($('heart').style,{left:l+.31*w+'px',top:t+'px'});
 $('cat').hidden=w<22||h<22;
}
new ResizeObserver(fitArt).observe($('scene'));fitArt();
const cats=['耳朵动了一下，又睡着了。','尾巴往爪子底下收了收。','它翻了个身，露出一小截白肚皮。','小猫打了个哈欠，把脸藏了起来。'];
click('cat',()=>{
 $('caption').textContent=next(cats);
 $('heart').classList.remove('rise');void $('heart').offsetWidth;$('heart').classList.add('rise');
});
for(const [id,cls] of [['light','lampOff'],['rain','dry']]){
 click(id,()=>{const off=isOn($(id));press($(id),!off);$('scene').classList.toggle(cls,off)});
}
let audio=null,volume=null,source=null,soundEpoch=0;
function mute(){
 soundEpoch++;
 if(source){try{source.stop()}catch{}source.disconnect();source=null}
 if(audio){audio.close().catch(()=>{});audio=null}
 volume=null;press($('sound'),false);$('volume').hidden=true;
}
function updateVolume(){
 const level=Number($('volume').value)/100;
 if(!volume||!audio)return;
 const now=audio.currentTime,gain=volume.gain,amplitude=.15*level*level;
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
$('volume').oninput=updateVolume;
click('sound',async()=>{
 if(audio)return mute();
 const epoch=++soundEpoch;
 try{
   const ctx=audio=new (window.AudioContext||window.webkitAudioContext)();
   await ctx.resume();
   if(epoch!==soundEpoch)return;
   const buf=ctx.createBuffer(2,ctx.sampleRate*8,ctx.sampleRate);
   for(let channel=0;channel<2;channel++){
     const data=buf.getChannelData(channel);
     let smooth=0,drip=0;
     for(let i=0;i<data.length;i++){
       const noise=Math.random()*2-1;
       smooth=.9*smooth+.1*noise;
       drip=(Math.random()<.00048 ? .4*Math.random():drip*.992);
       data[i]=.82*smooth+(.12+drip)*noise;
     }
   }
   const s=source=ctx.createBufferSource();s.buffer=buf;s.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=3800;
   volume=ctx.createGain();volume.gain.value=0;
   s.connect(filter).connect(volume).connect(ctx.destination);
   s.start();updateVolume();press($('sound'),true);$('volume').hidden=false;
 }catch{if(epoch===soundEpoch){mute();toast('当前窗口无法播放雨声')}}
});
document.addEventListener('visibilitychange',()=>{
 document.body.classList.toggle('sleeping',document.hidden);
 if(document.hidden){mute();if(autoCover)conceal()}
});
window.addEventListener('pagehide',()=>{
 stopDraft();toggleApi(false);forgetRemoval();if(rest)finishRest(false);mute();if(native)closeShelf();emptyLog();to.value='';letter.value='';$('query').value='';letterChanged();
 if($('modal').open)dismiss();
});
function setting(title,checked,change){
 const label=el('label'),box=el('input');box.type='checkbox';box.checked=checked;
 box.onchange=()=>change(box.checked);label.append(box,el('span','',title));return label;
}
function replySwitch(v){
 showReplies=v;
 if(!v){state=conversationState();state.style=chosenStyle}
 press($('onlyWrite'),!v);press($('shortWords'),v);
 $('ioNote').textContent=v?'本地短句 · '+styleNames[state.style||'auto']:'仅写下文字 · 不自动回应';
 msg.oninput();
}
click('onlyWrite',()=>replySwitch(false));click('shortWords',()=>replySwitch(true));
function sizes(){
 const wrapper=el('div','between textSizes');
 wrapper.append(el('span','','阅读字号'));
 const group=el('div','pills');group.setAttribute('role','group');group.setAttribute('aria-label','阅读字号');
 for(const [size,name] of [['regular','标准'],['large','较大'],['larger','更大']]){
   const b=button(name,()=>{
     document.body.dataset.size=size;
     for(const option of group.children)press(option,option===b);
     if(followBottom)requestAnimationFrame(bottomOfLog);
   },'');
   b.dataset.font=size;press(b,(document.body.dataset.size||'regular')===size);group.append(b);
 }
 wrapper.append(group);return wrapper;
}
click('settings',()=>{
 modal('这扇窗的设置',
 setting('写下文字后显示本地短句',showReplies,replySwitch),
 setting('离开'+(native?'应用':'标签页')+'时自动遮住文字',autoCover,v=>{autoCover=v}),
 setting('减少动态效果',document.body.classList.contains('reduced')||matchMedia('(prefers-reduced-motion: reduce)').matches,v=>document.body.classList.toggle('reduced',v)),
 setting('增强文字与按钮对比度',document.body.classList.contains('contrast'),v=>document.body.classList.toggle('contrast',v)),
 sizes(),stylePicker(),
 setting('显示「问 API」入口（仅本次打开，逐条确认）',apiEnabled,toggleApi),
 '留灯是一页离线文字工具。短句和故事是预先写好的，按关键词和选项展示，有时会答非所问。「问 API」可单次连接自选服务，可能收费。',
 macHost?'雨声由这台 Mac 合成，离开应用会暂停。WebKit 运行需要网络客户端权限，页面允许 HTTPS 请求。设置只在本次打开生效。':'雨声由设备合成，默认关闭。切到后台标签页会停止。设置只在本次打开生效。',
 android?'收藏和草稿分别使用口令加密。应用锁使用系统指纹、面容或设备锁，不能代替口令。卸载前请导出收藏。':windows?'此版本使用口令加密收藏，密文保存在当前浏览器中。清除浏览器数据、移动文件或换浏览器前请导出备份。':native?'Mac 版收藏使用单独的口令加密。遮住画面不会锁上收藏，离开前可以在收藏夹点「锁上」。请留意剪贴板、输入法和共享屏幕。':'收藏会以明文保存在这个浏览器里。清除浏览数据前可先导出加密备份。请留意剪贴板同步、浏览器扩展和系统输入法的隐私设置。',
 android?'回车换行，点「放在这里」提交。系统返回键可退出窗景。':(windows?'快捷键  Ctrl':'快捷键  ⌘ / Ctrl')+' + 回车放下文字，回车换行。按 Esc 遮住文字，只看窗景时按 Esc 返回。');
 if(android){
   const lock=button('',()=>RoomHost.lockSetting(),'secondary');
   lock.id='appLock';$('content').prepend(lock);window.roomLockChanged();
 }
 bottom(button('知道了',dismiss,'primary'));
});
