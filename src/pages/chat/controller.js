function bottomOfLog(){
 const box=$('entries');
 box.scrollTop=box.scrollHeight;
}
let followBottom=true;
$('entries').addEventListener('scroll',()=>{
 const b=$('entries');
 followBottom=b.scrollHeight-b.clientHeight-b.scrollTop<30;
},{passive:true});
new ResizeObserver(()=>{if(followBottom && current==='now')bottomOfLog()}).observe($('entries'));
function promptMode(m,byHand=false){
 if(byHand){
   if(m==='sort'&&mode!=='sort')state.steps=0;
   state.hearOnly=false;
 }
 mode=m;
 for(const e of all('[data-mode]'))press(e,e.dataset.mode===m);
 const [title,placeholder,options]=modes[m];
 $('message').placeholder=tr(placeholder);
 $('promptTitle').textContent=tr(title);$('promptLine').textContent=tr(next(options));

 $('noWords').textContent=m==='story'?tr('收藏这一段'):tr('今天不想打字 →');
 $('refresh').title=m==='story'?tr('下一段'):tr('换一条提示');
 if(byHand&&log.length&&m==='story')append('story',$('promptLine').textContent);
}
all('[data-mode]').forEach(e=>e.onclick=()=>promptMode(e.dataset.mode,true));
click('refresh',()=>promptMode(mode));
function updateChat(){
 $('empty').hidden=log.length>0;
 $('extras').hidden=!log.length;
 $('now').classList.toggle('hasText',log.length>0);
 $('turnLetter').disabled=$('handoff').disabled=!log.some(x=>x.type==='user');
}
function labelOf(type){
 return ({api:'外部 API',user:'你',picked:'选中的字条',story:'小故事 · 虚构',reply:'留灯 · 本地短句',safety:'安全提示 · 本地文字'})[type];
}
function append(type,text){
 const entry={type,text};
 log.push(entry);
 const row=el('div','entry '+type);
 const meta=el('div','meta');
 const label=tr(labelOf(type));
 const save=button(tr('收藏'),()=>keep({kind:labelOf(entry.type),text:entry.text}));
 entry.save=save;meta.append(el('span','',label),save);
 if(type==='reply'){
   const correct=button(tr('没说到点上'),()=>adjust(entry),'textBtn adjust');
   correct.setAttribute('aria-label',tr('这句没说到点上，选择更合适的回应'));
   meta.append(correct);entry.correct=correct;
 }
 entry.row=row;entry.meta=meta;entry.bubble=el('div','bubble',text);
 if(type==="user"&&apiEnabled)addApiButton(entry);
 row.append(entry.bubble,meta);
 $('entries').append(row);followBottom=true;updateChat();bottomOfLog();
}
function adjust(entry){
 const options=[
   [tr('先别分析'),'hear',tr('嗯，先听你说。')],
   [tr('想被安慰一下'),'hug',tr('有时候，想要的就是一个可以安心靠一靠的肩膀。')],
   [tr('只是分享点开心的事'),'happy',tr('好耶，这一段值得单独高兴一下。')],
   [tr('这句拿掉就好'),'remove',null],
   [tr('暂时不要自动回应'),'mute',null]
 ];
 modal(tr('这会儿想听什么？'),tr('只替换选中的本地短句。你写的文字和已收藏的版本会保留。'),...options.map(([title,topic,text])=>button(title,()=>{
   dismiss();
   const index=log.indexOf(entry);if(index<0)return;
   state.thread=null;state.companyCard=null;
   if(topic==='mute')replySwitch(false);
   if(text){
     entry.bubble.textContent=entry.text=text;
     entry.save.disabled=false;entry.save.classList.remove('saved');entry.save.textContent=tr('收藏');
     if(index===log.length-1){state.previous=topic;state.hearOnly=topic==='hear'}
   }else{
     if(index===log.length-1)state.previous='';
     entry.row.remove();log.splice(index,1);updateChat();
   }
   if(followBottom)bottomOfLog();
 },'secondary')));
}
const msg=$('message');
msg.oninput=()=>{
 const ok=!!msg.value.trim();
 $('say').disabled=!ok||!!(onlineChat&&chatService.busy);
 if(onlineChat){
   $('say').title=tr('发送给 ')+onlineChat.model+' · '+onlineChat.host;
   return;
 }
 $('say').title=ok?(showReplies?tr('在此窗口显示，不会发送到外部'):tr('只在此窗口留下，不自动回应')):tr('先写几个字');
};
let composing=false;
msg.addEventListener('compositionstart',()=>{composing=true});
msg.addEventListener('compositionend',()=>{composing=false;msg.oninput()});
msg.onkeydown=e=>{
 if(e.key==='Enter' && !e.isComposing && !composing && e.keyCode!==229 && !e.repeat && (e.metaKey||e.ctrlKey)){
   e.preventDefault();$('say').click();
 }
};
function submit(){
 const text=msg.value.trim();if(!text||composing||(onlineChat&&chatService.busy))return;
 if(onlineChat&&chatService.containsKey(text))return toast(english?'Remove the API key from your message.':'请从消息中移除 API 密钥');
 msg.value='';msg.oninput();
 append('user',text);
 if(onlineChat)sendApi(log[log.length-1]);
 else if(showReplies){
   const result=english?englishReply(text,mode,state):chooseReply(text,mode,state);
   if(result)append(result.type,result.text);
 }
 msg.focus({preventScroll:true});bottomOfLog();
 if(innerWidth<=820 && $('compose').getBoundingClientRect().bottom>innerHeight)
    $('compose').scrollIntoView({block:'end',behavior:'instant'});
}
click('say',submit);
click('noWords',()=>{
 if(mode==='story')return keep({kind:'小故事 · 虚构',text:$('promptLine').textContent});
 quietMenu();
});
click('lessTyping',()=>quietMenu());
function emptyLog(){
 if(onlineChat)replySwitch(false);
 cancelApi();log.length=0;state=conversationState();state.style=chosenStyle;followBottom=true;$('entries').replaceChildren();msg.value='';msg.oninput();updateChat();promptMode(mode);
}
click('end',()=>confirmAction(tr('放下这段？'),tr('清空当前对话和输入框，已收藏的内容和未寄信会保留。'),tr('清空这段'),()=>{emptyLog();toast(tr('这一页空出来了'))},true));
function ownWords(){return log.filter(x=>x.type==='user').map(x=>x.text)}
