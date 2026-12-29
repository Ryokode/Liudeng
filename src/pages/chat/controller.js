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
 const [title,,options]=modes[m];
 updatePlaceholder();
 $('promptTitle').textContent=tr(title);$('promptLine').textContent=tr(next(options));

 $('noWords').textContent=m==='story'?tr('收藏这一段'):tr('今天不想打字 →');
 $('refresh').title=m==='story'?tr('下一段'):tr('换一条提示');
 if(byHand&&log.length&&m==='story')append('story',$('promptLine').textContent);
}
all('[data-mode]').forEach(e=>e.onclick=()=>promptMode(e.dataset.mode,true));
click('refresh',()=>promptMode(mode));
function updateChat(){
 const hasText=log.length>0;
 $('empty').hidden=hasText;
 $('extras').hidden=!hasText;
 if($('now').classList.contains('hasText')!==hasText){
   $('now').classList.toggle('hasText',hasText);arrangeHome();
 }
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
 queueComposerLayout();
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
   state.thread=null;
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
function ownEntries(){return log.filter(x=>x.type==='user')}
function ownWords(){return ownEntries().map(x=>x.text)}

// A manual snapshot of the composer only. No history, automatic saves or sends.
const noteKey='liudeng.write.1.'+document.documentElement.dataset.host;
async function storeNote(raw,box){
 if(macHost){
   if(await nativeRequest('noteWrite',box)!=='saved')throw Error('write');
   return;
 }
 const commit=()=>{
   if((localStorage.getItem(noteKey)||'')!==raw)throw Error('changed');
   localStorage.setItem(noteKey,box);
 };
 if(navigator.locks)await navigator.locks.request(noteKey,commit);
 else commit();
}
click('noteDraft',async()=>{
 let raw;
 try{raw=macHost?await nativeRequest('noteRead'):localStorage.getItem(noteKey)||''}
 catch{return toast(tr('无法读取草稿，未覆盖原内容'))}
 if(veil.open||$('modal').open)return;
 const snapshot=msg.value;
 const failure=english?'Check your passphrase, free space and other windows.':'请检查口令、存储空间和其他窗口。';
 const pass=field(tr('草稿口令，至少 10 个字符'),'password'),again=field(tr('再次输入口令'),'password');
 const hint=el('p','muted');
 hint.setAttribute('role','alert');
 modal(tr('加密暂存'),english?
   'One manual copy of the input only. Separate from letters and backups. Sending or closing keeps this copy. Clearing it keeps the passphrase, which cannot be recovered.':
   '仅手动暂存输入框中的一份文字，不含对话，与信件草稿和备份分开。提交或退出后副本仍在。清除副本后保留口令，口令无法找回。',
   pass,...(raw?[]:[again]),hint);
 const go=button(raw?tr('解锁'):tr('加密暂存'),async(value,cached,ticket)=>{
   if(!cached&&(!value.trim()||Array.from(value).length<10||(!raw&&value!==again.value)))return hint.textContent=tr('请检查口令长度和两次输入。');
   const writable=snapshot.trim()&&!chatService.containsKey(snapshot);
   if(!raw&&!writable)return hint.textContent=english?'Enter text without a session key first.':'请先填写文字，不要包含会话密钥。';
   go.disabled=true;
   try{
     const salt=crypto.getRandomValues(new Uint8Array(16));
     const session=raw?await readSealed(raw,value,{cached}):{key:await backupKey(value,salt),salt,items:[]};
     if(!go.isConnected||veil.open)return;
     const [saved]=session.items;
     if(session.items.length>1||(saved&&(saved.kind!=='write'||saved.text.length>msg.maxLength)))throw Error('invalid');
     pass.value=again.value='';
     if(raw&&ticket)await rememberPhrase(ticket,session.salt);
     if(!go.isConnected||veil.open)return;
     const save=async clear=>{
       try{
         const box=await sealWithKey(clear?[]:[{text:snapshot,kind:'write',time:Date.now()}],session.key,session.salt);
         await storeNote(raw,box);
         if(!raw&&ticket)await rememberPhrase(ticket,session.salt);
         toast(clear?(english?'Copy cleared':'已清除暂存副本'):tr('已加密暂存'));
       }catch{toast(failure)}
     };
     if(!raw){dismiss();return save(false)}
     modal(tr('加密暂存'),saved?el('p','copy',saved.text):(english?'No copy yet.':'还没有暂存文字。'));
     const actions=[button(tr('取消'),dismiss)];
     if(saved){
       actions.push(button(tr('清除副本'),()=>confirmAction(tr('删除加密草稿？'),english?'Your input stays.':'输入框内容保留。',tr('删除'),()=>save(true),true)));
       actions.push(button(english?'Restore to input':'恢复到输入框',()=>{
         const restore=()=>{msg.value=saved.text;msg.oninput();msg.focus()};
         if(msg.value)confirmAction(english?'Replace your input?':'替换输入框内容？',english?'Your current input will be lost.':'当前输入框里的文字将丢失。',tr('替换并恢复'),restore);
         else{dismiss();restore()}
       },'primary'));
     }
     if(writable)actions.push(button(english?'Save current input':'暂存当前输入',()=>confirmAction(tr('加密暂存'),english?'Replace the previous copy?':'用当前输入替换暂存副本？',tr('加密暂存'),()=>save(false))));
     bottom(...actions);
   }catch{hint.textContent=failure}
   finally{go.disabled=false}
 },'primary');
 bindPhrase('write',pass,go,raw?()=>sealedParts(raw).salt:null);
 bottom(button(tr('取消'),dismiss),go);
 pass.focus();
});
