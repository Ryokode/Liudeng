const windows=document.documentElement.dataset.host==='windows';
const macHost=document.documentElement.dataset.host==='mac';
const android=document.documentElement.dataset.host==='android';
const native=macHost||windows||android;
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const click=(id,fn)=>$(id).addEventListener('click',fn);
function el(tag,cls='',str=''){const e=document.createElement(tag);e.className=cls;e.textContent=str;return e}
function button(label,fn,cls='textBtn'){
 const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
}
function press(e,val){e.setAttribute('aria-pressed',String(!!val))}
function isOn(e){return e.getAttribute('aria-pressed')==='true'}
let toastHandle;
function toast(msg){
 $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(toastHandle);
 toastHandle=setTimeout(()=>$('toast').hidden=true,3200);
}
function dismiss(){$('modal').close();$('content').replaceChildren();$('modalActions').replaceChildren()}
function modal(title,...items){
 $('dialogTitle').textContent=title;
 $('content').replaceChildren(...items.map(x=>typeof x==='string'?el('p','',x):x));
 $('modalActions').replaceChildren();
 if(!$('modal').open)$('modal').showModal();
 $('content').scrollTop=0;
}
function bottom(...actions){$('modalActions').replaceChildren(...actions)}
function confirmAction(title,body,label,fn,destructive=false){
 modal(title,body);bottom(button('取消',dismiss),button(label,()=>{dismiss();fn()},destructive?'primary danger':'primary'));
}
click('x',dismiss);
$('dialogForm').onsubmit=e=>e.preventDefault();
$('modal').oncancel=e=>{e.preventDefault();dismiss()};
document.querySelectorAll('textarea, input').forEach(e=>{
 e.autocomplete='off';e.spellcheck=false;e.setAttribute('autocorrect','off');
});
async function copyText(s){
 try{await navigator.clipboard.writeText(s);toast('已复制到剪贴板，未发送');return true}
 catch {const t=el('textarea');t.value=s;t.readOnly=true;t.setAttribute('aria-label','手动复制的内容');
 modal('请手动复制',t,android?'长按文字复制。':windows?'请手动按 Ctrl + C 复制。':'请手动按 ⌘ C 复制。');t.select();return false}
}
let draftSession=null;
let mode='share',letterType='self',showReplies=true,current='now';
const log=[];
let state=conversationState();
const time=new Date().getHours();
$('timeTag').textContent=time<5?'夜深了':time<11?'早上好':time<14?'中午好':time<18?'下午好':'晚上好';
if(time<18&&time>=5)$('caption').textContent='窗外的雨，不知道下到了哪一站。';
function page(id){
 current=id;
 for(const e of all('[data-page]')){
   if(e.dataset.page===id)e.setAttribute('aria-current','page');
   else e.removeAttribute('aria-current');
 }
 for(const e of all('main .page'))e.hidden=e.id!==id;
 document.querySelector('.paper').scrollTop=0;
 if(id==='keeps')renderKeeps();
 if(id==='now')bottomOfLog();
}
for(const e of all('[data-page]'))e.onclick=()=>page(e.dataset.page);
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
 $('message').placeholder=placeholder;
 $('promptTitle').textContent=title;$('promptLine').textContent=next(options);
 
 $('noWords').textContent=m==='story'?'收藏这一段':'今天不想打字 →';
 $('refresh').title=m==='story'?'下一段':'换一条提示';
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
 const label=labelOf(type);
 const save=button('收藏',()=>keep({kind:labelOf(entry.type),text:entry.text}));
 entry.save=save;meta.append(el('span','',label),save);
 if(type==='reply'){
   const correct=button('没说到点上',()=>adjust(entry),'textBtn adjust');
   correct.setAttribute('aria-label','这句没说到点上，选择更合适的回应');
   meta.append(correct);entry.correct=correct;
 }
 entry.row=row;entry.meta=meta;entry.bubble=el('div','bubble',text);
 if(type==="user"&&apiEnabled)addApiButton(entry);
 row.append(entry.bubble,meta);
 $('entries').append(row);followBottom=true;updateChat();bottomOfLog();
}
function adjust(entry){
 const options=[
   ['先别分析','hear','嗯，先听你说。'],
   ['想被安慰一下','hug','有时候，想要的就是一个可以安心靠一靠的肩膀。'],
   ['只是分享点开心的事','happy','好耶，这一段值得单独高兴一下。'],
   ['这句拿掉就好','remove',null],
   ['暂时不要自动回应','mute',null]
 ];
 modal('这会儿想听什么？','只替换选中的本地短句。你写的文字和已收藏的版本会保留。',...options.map(([title,topic,text])=>button(title,()=>{
   dismiss();
   const index=log.indexOf(entry);if(index<0)return;
   state.thread=null;
   if(topic==='mute')replySwitch(false);
   if(text){
     entry.bubble.textContent=entry.text=text;
     entry.save.disabled=false;entry.save.classList.remove('saved');entry.save.textContent='收藏';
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
 $('say').disabled=!ok;
 $('say').title=ok?(showReplies?'在此窗口显示，不会发送到外部':'只在此窗口留下，不自动回应'):'先写几个字';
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
 const text=msg.value.trim();if(!text||composing)return;
 msg.value='';msg.oninput();
 append('user',text);
 if(showReplies){
   const result=chooseReply(text,mode,state);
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
 cancelApi();log.length=0;state=conversationState();state.style=chosenStyle;followBottom=true;$('entries').replaceChildren();msg.value='';msg.oninput();updateChat();promptMode(mode);
}
click('end',()=>confirmAction('放下这段？','清空当前对话和输入框，已收藏的内容和未寄信会保留。','清空这段',()=>{emptyLog();toast('这一页空出来了')},true));
function ownWords(){return log.filter(x=>x.type==='user').map(x=>x.text)}
click('turnLetter',()=>{
 const text=ownWords().join('\n\n');
 const previous=$('letter').value;
 const addition=(previous?'\n\n':'')+text;
 if(previous.length+addition.length>$('letter').maxLength)return toast('信纸放不下这些字，请挑一小段手动复制');
 const add=()=>{$('letter').value=previous+addition;letterChanged();page('write')};
 if(previous)confirmAction('信纸上已经有文字','把本页你写的内容追加到原文之后？回复不会带过去。','追加',add);
 else add();
});
click('handoff',()=>chatDraft());
const to=$('to'),letter=$('letter');
function draftStatus(saved=false){
 const hasText=!!(letter.value||to.value);
 $('draftState').textContent=hasText?(saved?'此版本已收藏':'未保存的草稿'):'空白信纸';
 $('draftState').dataset.state=hasText?(saved?'saved':'draft'):'empty';
}
function letterChanged(){
 queueDraft();draftStatus();
 $('length').textContent=Array.from(letter.value).length+' 字';
 $('copyLetter').disabled=$('storeLetter').disabled=!letter.value.trim();
 $('shred').disabled=!(letter.value||to.value);
}
letter.oninput=to.oninput=letterChanged;letterChanged();
function chooseLetter(key){
 if(letterType!==key)queueDraft();
 letterType=key;$('practiceStrip').hidden=key!=='reach';for(const e of all('[data-letter]'))press(e,e.dataset.letter===key);
 to.placeholder={self:'今晚的自己',them:'留空就好',reach:'一个想打招呼的人'}[key];
 letter.placeholder={self:'有件小事，我想先和你说…',them:'那天没来得及说的是…',reach:'嗨，最近过得怎么样？'}[key];
 $('starter').hidden=true;
}
all('[data-letter]').forEach(e=>e.onclick=()=>chooseLetter(e.dataset.letter));
click('lead',()=>{
 const line=next(leads[letterType]);const holder=$('starter');holder.hidden=false;
 holder.replaceChildren(el('p','',line),button('加到正文末尾',()=>{
 const value=letter.value+(letter.value?'\n':'')+line;
 if(value.length>letter.maxLength)return toast('正文已满');
 letter.value=value;letterChanged();holder.hidden=true;letter.focus();letter.setSelectionRange(value.length,value.length);
 }));
});
function letterText(){return (to.value.trim()?'给 '+to.value.trim()+'\n\n':'')+letter.value.trim()}
click('copyLetter',()=>copyText(letterText()));
click('storeLetter',()=>keep({kind:'未寄信',text:letterText(),addr:to.value.trim().length}));
click('shred',()=>confirmAction('放下这封信？','只清空目前的称呼和正文。已收藏的版本和单独加密的草稿会保留。','清空草稿',()=>{
 stopDraft();to.value='';letter.value='';$('starter').hidden=true;letterChanged();
},true));
promptMode('share');
