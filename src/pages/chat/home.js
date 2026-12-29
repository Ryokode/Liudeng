// Responsive layout and status of the shared composer.
const narrowHome=matchMedia('(max-width:820px)');
function updatePlaceholder(){
 const simple=narrowHome.matches&&!log.length&&$('starters').hidden;
 $('message').placeholder=tr(simple?'写在这里，长短都好。':modes[mode][1]);
}
function showStarters(open){
 $('starters').hidden=!open;
 $('findLine').setAttribute('aria-expanded',String(open));
 $('findLine').querySelector('span').textContent=open?tr('收起提示'):(english?'Find a prompt':'找一句开头');
 updatePlaceholder();
}
function showReplyModes(open){
 const picker=$('replyPicker');
 picker.hidden=!narrowHome.matches;
 picker.setAttribute('aria-expanded',String(open));
 $('replyModes').hidden=narrowHome.matches&&!open;
}
function syncComposer(){
 const mobile=narrowHome.matches;
 const label=tr(onlineChat?'联网模型':showReplies?'短句':'只写');
 $('replyPicker').querySelector('span').textContent=label;
 $('replyPicker').setAttribute('aria-label',tr('回应方式')+' · '+label);
 $('say').firstChild.nodeValue=tr(onlineChat?'联网发送 ':'放在这里 ');
 $('sendHelp').textContent=handheld||onlineChat?tr('回车换行'):(windows?'Ctrl':'⌘')+tr(' ↵ 放下 · 回车换行');
 if(onlineChat){
   $('ioNote').textContent=tr('联网 · ')+onlineChat.model;
   $('infoText').textContent=tr('发送至 ')+onlineChat.host+tr(' · 最近 6 轮');
 }else{
   $('ioNote').textContent=showReplies?tr('本地短句 · ')+styleNames()[chosenStyle]:tr(mobile?'仅本机，不自动回复':'仅写下文字 · 不自动回应');
   $('infoText').textContent=tr(apiEnabled?'放在这里仍离线 · 问 API 需单独确认':
     mobile?'此页关窗后清空，暂存和收藏会保留':'仅手动暂存或收藏才会保存');
 }
 msg.oninput();
}
// Move only the supporting controls. The input, selection and message log
// keep their DOM nodes and the keyboard order follows the visible layout.
function arrangeHome(){
 const first=narrowHome.matches&&!log.length;
 const now=$('now'),choices=now.querySelector('.choices'),mood=now.querySelector('.moodStrip');
 const conversation=now.querySelector('.conversation');
 if(first&&$('readMore').hidden){
   $('readMore').append($('quietView'));
   $('starters').append(choices,$('empty'));
   now.append(mood);
 }else if(!first&&!$('readMore').hidden){
   conversation.before(choices,mood);
   conversation.append($('empty'));
   $('empty').querySelector('.promptHeading').append($('quietView'));
 }
 conversation.hidden=first;$('readMore').hidden=!first;
 showStarters(false);showReplyModes(false);syncComposer();
}
narrowHome.addEventListener('change',arrangeHome);
click('findLine',()=>{
 showStarters($('starters').hidden);
 if(!$('starters').hidden)$('starters').scrollIntoView({block:'nearest'});
});
click('replyPicker',()=>showReplyModes($('replyModes').hidden));
$('replyModes').addEventListener('click',e=>{
 if(!narrowHome.matches||!e.target.closest('button'))return;
 showReplyModes(false);
 $('replyPicker').focus({preventScroll:true});
},true);
function closeHomePanel(){
 if(current!=='now'||!narrowHome.matches)return false;
 if(!$('replyModes').hidden){showReplyModes(false);return true}
 if(!$('starters').hidden){showStarters(false);return true}
 return false;
}
// The dock takes up part of the viewport. Keep the action and, when online,
// its destination in view without scrolling away from an older message.
function revealComposer(){
 if(!narrowHome.matches||current!=='now'||watching||veil.open||$('modal').open)return;
 const home=$('home'),bounds=home.getBoundingClientRect(),box=$('compose').getBoundingClientRect();
 const bottom=onlineChat?$('infoText').getBoundingClientRect().bottom:box.bottom;
 const viewport=window.visualViewport;
 const edge=Math.min(bounds.bottom,viewport?viewport.height+viewport.offsetTop:innerHeight);
 if(bottom>edge-8){
   const limit=msg.getBoundingClientRect().top-bounds.top-8;
   home.scrollTop+=Math.max(0,Math.min(limit,bottom-edge+8));
 }else if(box.top<bounds.top)home.scrollTop+=box.top-bounds.top-8;
}
let composerFrame=0;
function queueComposerLayout(){
 if(!narrowHome.matches||composerFrame)return;
 composerFrame=requestAnimationFrame(()=>{composerFrame=0;revealComposer()});
}
function keepWritingVisible(){
 if(document.activeElement===msg&&followBottom)queueComposerLayout();
}
window.addEventListener('resize',keepWritingVisible);
window.visualViewport?.addEventListener('resize',keepWritingVisible);
msg.addEventListener('focus',()=>{
 if(narrowHome.matches)showReplyModes(false);
 keepWritingVisible();
});
