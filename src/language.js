// Translate only application strings. Never scan a rendered conversation or a draft.
const dictionary=/* ENGLISH_CATALOG */ {};
const pref='Liudeng.language.'+document.documentElement.dataset.host;
let english=false;
try{english=window.ldEnglish??(localStorage.getItem(pref)==='en')}catch{}
function tr(text){
 if(!english||!text)return text;
 const key=text.trim();
 return Object.prototype.hasOwnProperty.call(dictionary,key)?text.replace(key,()=>dictionary[key]):text;
}
const staticLabels=[];
for(const option of document.querySelectorAll('option'))option.value=option.value;
for(const item of document.querySelectorAll('body *,title')){
 if(item.matches('script,style'))continue;
 for(const node of item.childNodes){
   if(node.nodeType!==3||!Object.prototype.hasOwnProperty.call(dictionary,node.data.trim()))continue;
   const original=node.data;
   staticLabels.push(()=>node.data=tr(original));
 }
 for(const attr of ['placeholder','aria-label','title','alt']){
   const original=item.getAttribute(attr);
   if(original)staticLabels.push(()=>item.setAttribute(attr,tr(original)));
 }
}
function paintLabels(){
 document.documentElement.lang=english?'en':'zh-CN';
 for(const paint of staticLabels)paint();
}
paintLabels();
function languageButton(){
 const b=button(english?'Language · 简体中文':'语言 · English',async()=>{
   english=!english;
   try{
     if(macHost)await window.webkit.messageHandlers.ldShelf.postMessage({action:'language',box:english?'en':'zh'});
     else localStorage.setItem(pref,english?'en':'zh');
     if(android)RoomHost.setEnglish(english);
   }catch{toast(english?'Language changed for this window only':'语言仅在本窗口生效')}
   const draftLabel=$('draft').textContent;
   dismiss();paintLabels();
   $('timeTag').textContent=tr(time<5?'夜深了':time<11?'早上好':time<14?'中午好':time<18?'下午好':'晚上好');
   landscape(views().find(v=>v.id===$('scene').dataset.view));
   if(rest)$('restOpen').querySelector('span').textContent=tr('小歇中');
   promptMode(mode);chooseLetter(letterType);
   $('length').textContent=Array.from(letter.value).length+tr(' 字');
   draftStatus($('draftState').dataset.state==='saved');
   if(draftSession)$('draft').textContent=tr(['待加密…',dictionary['待加密…']].includes(draftLabel)?'待加密…':'已加密暂存');
   for(const entry of log){
     entry.meta.firstChild.textContent=tr(labelOf(entry.type));
     entry.save.textContent=tr(entry.save.disabled?'已收藏':'收藏');
     if(entry.correct){
       entry.correct.textContent=tr('没说到点上');
       entry.correct.setAttribute('aria-label',tr('这句没说到点上，选择更合适的回应'));
     }
   }
   for(const ask of all('.askApi'))ask.textContent=tr('问 API');
   if(onlineChat){
     $('say').firstChild.nodeValue=tr('联网发送 ');
     $('ioNote').textContent=tr('联网 · ')+onlineChat.model;
     $('infoText').textContent=tr('发送至 ')+onlineChat.host+tr(' · 最近 6 轮');
   }else{
     $('say').firstChild.nodeValue=tr('放在这里 ');
     $('ioNote').textContent=showReplies?tr('本地短句 · ')+styleNames()[chosenStyle]:tr('仅写下文字 · 不自动回应');
     $('infoText').textContent=tr(apiEnabled?'放在这里仍离线 · 问 API 需单独确认':'仅在此窗口 · 确认收藏才会保存');
   }
   $('sendHelp').textContent=android||onlineChat?tr('回车换行'):(windows?'Ctrl':'⌘')+tr(' ↵ 放下 · 回车换行');
   msg.oninput();if(current==='keeps')renderKeeps();
   renderSettings();renderHomeFaces();refreshClock();updateRail();
   if(current==='preferences')$('language').focus({preventScroll:true});
 },'secondary');
 b.id='language';return b;
}
const enHugs=['Here’s a quiet hug, if you’d like one.','A long hug sounds good right now.'];
const englishLines={
 quiet:['I’m listening.','Take your time.','A pause is okay, too.'],
 friend:['How did that go?','What happened next?'],
 warm:['You can take a breather here.','It’s okay to go slowly.'],
 joy:['That’s worth celebrating!','What a lovely moment.'],
 sort:['Which part is on your mind most?','What do you know for sure so far?'],
 auto:['What part of that stayed with you?','Take your time.','You can leave it there, or tell me more.'],
 sad:['That sounds hard to carry.','It can be a relief just to put it into words.'],
 tired:['That sounds exhausting.','It’s been a long day, hasn’t it?'],
 company:['Sometimes you just want someone beside you.','Even a quiet moment can feel different with company.']
};
function englishReply(text,mode,state){
 const t=text.trim().toLowerCase();
 const priorCard=state.companyCard;
 const local=chooseReply(text,mode,state);
 if(local?.type==='safety'||/suicid|kill myself|end my life|hurt myself|want to die/.test(t))
   return {type:'safety',text:'Liudeng cannot call for help. If you have hurt yourself or may be in immediate danger, contact local emergency services now. Move away from anything you might use to hurt yourself and ask someone nearby to stay with you.'};
 if(!local||/^(please )?(do not|don.t|no) (reply|respond)/.test(t))return null;
 const reply=text=>({type:'reply',text});
 if(/^(stop|that.s enough|leave me alone)\b/.test(t)||local.topic==='stop')return reply('Okay, let’s stop here.');
 if(/\b(hello|hi|hey)\b/.test(t)||local.topic==='hello')return reply('Hi. There’s a seat by the window.');
 if(/just listen|no advice/.test(t))state.hearOnly=true;
 if(state.hearOnly||state.style==='quiet')return reply(next(englishLines.quiet));
 if(/\bstory\b/.test(t)||local.type==='story')return {type:'story',text:tr(local.type==='story'?local.text:next(pieces))};
 if(/\bhug\b/.test(t)||local.topic==='hug')return reply(next(enHugs));
 const card=companyMatch(t,'en');
 if(mode!=='sort'&&mode!=='story'&&state.style!=='sort'){
   if(card){state.companyCard=card;return reply(tr(next(card.lines)))}
   if(priorCard&&/^(yeah|yes|exactly|mm|mhm|right)[.!]*$/.test(t))return reply(tr(next(priorCard.lines)));
 }
 const low=/sad|unhappy|not happy|upset|crying|hurt|anxious/.test(t)||local.topic==='sad';
 const happy=!low&&(/\b(happy|excited|passed|won|did it)\b/.test(t)||['happy','effort'].includes(local.topic));
 const tone=mode==='sort'||state.style==='sort'?'sort':happy?'joy':low?'sad':
 card!==null&&/\blonely\b|(?:don't|don’t|do not) (?:want to be alone|have (?:any )?friends)|wish someone were here/.test(t)?'company':/tired|exhausted/.test(t)?'tired':
 mode==='listen'?'quiet':state.style==='joy'?'auto':state.style;
 return reply(next(englishLines[tone]||englishLines.auto));
}
