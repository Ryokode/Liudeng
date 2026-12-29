// Share one envelope label across Saved, search and sync previews. The reader
// below is the only UI that asks for the name or body of a time letter.
const mailDate=day=>dateLabel(day,{year:'numeric',month:'short',day:'numeric'});
function envelopeLabel(row){
 const envelope=timeEnvelope(row);
 if(!envelope)return english?'Unrecognized time letter':'无法识别的时光信';
 return (english?'Open on ':'拆信日 · ')+envelope.day;
}
function mailCountdown(day,today=localDay(Date.now())){
 const days=mailInterval(today,day);
 if(days<=0)return english?'Ready to open':'可以拆信了';
 if(days===1)return english?'Tomorrow':'明天可拆';
 return english?days+' days to go':'还有 '+days+' 天';
}
function mailRows(){
 const letters=[];
 if(!shelf)return letters;
 for(const row of shelf.items){
   if(row.expires||row.kind!==timeKind)continue;
   const meta=timeEnvelope(row);
   if(meta)letters.push({row,day:meta.day});
 }
 return letters;
}
function refreshMailbox(){
 const today=localDay(Date.now()),rows=mailRows(),ready=rows.filter(x=>x.day<=today).length;
 $('mailCount').textContent=rows.length?
   (english?ready+' ready · '+(rows.length-ready)+' waiting':ready+' 封可拆 · '+(rows.length-ready)+' 封等待中'):
   tr('写给未来的自己');
 $('timeMailbox').classList.toggle('mailReady',ready>0);
 if($('mailReader')){
   // A date change, replacement or lock must not strand readable text in a modal.
   if($('mailReader').dataset.day>today||!shelf||!$('mailReader').stillSaved())dismiss();
 }else if($('mailList')){
   $('mailList').update(rows,today);
 }else if($('sealDate')){
   $('sealDate').oninput();
 }
}
function readMailButton(row,back){
 const day=timeEnvelope(row)?.day,ready=day&&day<=localDay(Date.now());
 const b=button(ready?(english?'Open letter':'拆信'):(day?mailCountdown(day):tr('时光信')),
   ()=>readMail(row,back),'textBtn readTime');
 b.disabled=!ready;
 if(day)b.setAttribute('aria-label',mailDate(day)+' · '+b.textContent);
 b.prepend(glyph(ready?'mail':'lock'));
 return b;
}
function readMail(row,back){
 const stillSaved=()=>shelf?.items.some(item=>!item.expires&&sameSavedRow(item,row));
 const read=()=>stillSaved()&&readTimeLetter(row,localDay(Date.now()));
 const note=read();
 if(!note){refreshMailbox();return}
 const paper=el('article','mailPaper');paper.id='mailReader';
 paper.dataset.day=note.day;paper.stillSaved=stillSaved;
 paper.append(el('small','', (english?'Sealed on ':'封存于 ')+mailDate(localDay(row.time))));
 if(note.name)paper.append(el('h3','',tr('给 ')+note.name));
 const body=el('p','',note.body);
 body.dir='auto';paper.append(body);
 const copy=button(tr('复制'),()=>{
   const current=read();
   if(!current)return dismiss();
   copyText((current.name?tr('给 ')+current.name+'\n\n':'')+current.body);
 },'secondary');
 modal(mailDate(note.day),paper);
 bottom(copy,button(back?tr('返回'):(english?'Done':'读完了'),back||dismiss,'primary'));
}
function openMailbox(){
 if(!shelf)return unlockShelf(openMailbox);
 const group=el('div','mailList'),list=el('div','mailRows'),size=8;
 group.id='mailList';
 let mode='ready',offset=0;
 const tabs=el('div','segmented'),pager=el('div','between'),position=el('small');
 const change=key=>{mode=key;offset=0;refreshMailbox()};
 const due=button('',()=>change('ready'),''),waiting=button('',()=>change('waiting'),'');
 due.id='readyLetters';waiting.id='waitingLetters';tabs.append(due,waiting);
 const prev=iconAction('left',english?'Previous':'上一页',()=>{offset-=size;refreshMailbox()});
 const next=iconAction('right',english?'Next':'下一页',()=>{offset+=size;refreshMailbox()});
 pager.append(prev,position,next);
 const edit=button(english?'Manage in Saved':'在收藏夹中整理',()=>{
   dismiss();savedView='all';savedTag='';batchMode=false;
   $('query').value=$('dayFilter').value='';$('kindFilter').value=timeKind;
   page('keeps');
 });
 let first=true;
 group.update=(rows,today)=>{
   const arrived=rows.filter(x=>x.day<=today),pending=rows.filter(x=>x.day>today);
   if(first){mode=arrived.length?'ready':'waiting';first=false}
   due.textContent=(english?'Ready · ':'可拆 · ')+arrived.length;
   waiting.textContent=(english?'Waiting · ':'等待中 · ')+pending.length;
   press(due,mode==='ready');press(waiting,mode==='waiting');
   tabs.hidden=edit.hidden=!rows.length;
   const visible=mode==='ready'?arrived:pending;
   visible.sort((a,b)=>(mode==='ready'?-1:1)*a.day.localeCompare(b.day)||b.row.time-a.row.time);
   if(offset>=visible.length)offset=0;
   list.replaceChildren();
   if(!rows.length){
     const empty=el('div','noMail');
     empty.append(glyph('mail'),el('strong','',english?'A letter for another day':'给以后的自己留封信'),
       el('p','muted',english?'Write on the letter page and choose “Seal for later”. Only you open it here.':'在信纸上写好后，点「定日封存」。到那天，再回这里拆信。'));
     list.append(empty);
   }else if(!visible.length){
     list.append(el('p','muted',mode==='ready'?(english?'No letters due yet.':'还没有到期的信。'):(english?'No letters waiting.':'没有等待中的信。')));
   }
   for(const {row,day} of visible.slice(offset,offset+size)){
     const card=el('article','mailRow'),dates=el('div');
     dates.append(el('strong','',mailDate(day)),el('small','',(english?'Sealed ':'封存于 ')+localDay(row.time)));
     const stamp=el('span','waxMail');stamp.append(glyph('mail'));
     const back=()=>{
       modal(tr('时光信箱'),group);actions();refreshMailbox();
     };
     card.append(stamp,dates,readMailButton(row,back));list.append(card);
   }
   prev.disabled=!offset;next.disabled=offset+size>=visible.length;
   position.textContent=(1+offset/size)+' / '+Math.max(1,Math.ceil(visible.length/size));
   pager.hidden=visible.length<=size;
 };
 const actions=()=>bottom(edit,button(tr('返回'),dismiss,'primary'));
 group.append(tabs,list,pager);
 modal(tr('时光信箱'),group);actions();refreshMailbox();
}
click('timeMailbox',openMailbox);

function sealLetter(){
 if(!letter.value.trim())return;
 if(!shelf)return unlockShelf(sealLetter);
 const session=shelf,name=to.value,text=letter.value;
 if(chatService.containsKey(text)||chatService.containsKey(name)){
   toast(english?'Remove the session key before sealing.':'请先移除会话密钥再封存。');return;
 }
 const panel=el('div','sealPanel');
 const label=el('label','',english?'Opening date':'拆信日'),input=field(label.textContent,'date');
 input.id='sealDate';input.max='9999-12-31';label.htmlFor=input.id;
 const countdown=el('strong',''),heading=el('div','between');
 heading.append(label,countdown);
 const presets=el('div','pills sealPresets');
 const notice=el('p','mailNotice',english?
   'Sealing clears this page and pauses drafts. Existing copies stay separate. Your device date controls opening. A changed clock or an older app can show the text early.':
   '封存后清空当前信纸，暂停草稿暂存。已有副本会保留。拆信日按设备本地日期判断，调整时间或使用旧版可能提前看到正文。');
 const message=el('small','mailStatus');message.role='status';
 const capacity=el('small','muted');
 const delivery=el('div','mailDelivery');
 delivery.append(glyph('lock'),el('span','',autoStored?
   (english?'Saved with your collection. Encrypted auto-sync is on.':'随收藏加密备份，已开启加密自动同步。'):
   (english?'Saved in your encrypted collection and its backups. No message is sent.':'保存在加密收藏中，随收藏备份，不会发给任何人。')));
 const keys=[
   ['明天','Tomorrow',d=>addDays(d,1)],['一周后','1 week',d=>addDays(d,7)],
   ['一个月后','1 month',d=>mailMonth(d,1)],['一年后','1 year',d=>mailMonth(d,12)]
 ];
 const today=()=>localDay(Date.now());
 const chips=keys.map(([zh,en,when])=>button(english?en:zh,()=>{input.value=when(today());update()},''));
 presets.append(...chips);
 const samePage=()=>name===to.value&&text===letter.value;
 let busy=false;
 const seal=button(english?'Seal letter':'确认封存',async()=>{
   const plan=update();
   if(!plan||busy)return;
   const day=input.value;
   busy=true;seal.disabled=true;input.disabled=true;cancel.disabled=true;
   chips.forEach(b=>b.disabled=true);
   message.textContent=english?'Sealing…':'正在封存…';
   try{
     await collection.save(plan,()=>{
       if(!seal.isConnected||session!==shelf||!samePage()||day<=today())throw Error('changed');
     });
     if(samePage()){
       stopDraft({flush:true});
       to.value=letter.value='';$('starter').hidden=true;letterChanged();
     }
     if(seal.isConnected)dismiss();
     toast((english?'Sealed until ':'已封存，拆信日为 ')+mailDate(day));
   }catch(error){
     if(!seal.isConnected)return;
     busy=false;input.disabled=cancel.disabled=false;
     chips.forEach(b=>b.disabled=false);update();
     message.textContent=collectionError(error);
   }
 },'primary');
 const cancel=button(tr('取消'),dismiss,'secondary');
 seal.id='confirmSeal';
 function update(){
   if(busy)return;
   const now=Date.now(),date=localDay(now),day=input.value;
   input.min=addDays(date,1);
   seal.disabled=true;message.textContent=capacity.textContent=countdown.textContent='';
   chips.forEach((b,i)=>press(b,keys[i][2](date)===day));
   if(!validDay(day)||day<=date){
     message.textContent=english?'Choose tomorrow or a later date.':'请选择明天或以后的日期。';return;
   }
   countdown.textContent=mailCountdown(day,date);
   if(session!==shelf||!samePage()){
     message.textContent=english?'The letter changed. Go back and check it.':'信纸已更改，请返回确认。';return;
   }
   try{
     const row=timeRecord(day,name,text,now),rows=collection.read();
     if(rows.some(old=>!old.expires&&sameContent(row,old))){
       message.textContent=english?'This letter is already sealed for this date.':'信箱中已有相同内容和拆信日的信。';return;
     }
     const plan=checked([row,...rows]);
     capacity.textContent=(english?'After sealing · ':'封存后 · ')+capacityText(plan);
     seal.disabled=false;return plan;
   }catch(error){message.textContent=collectionError(error)}
 }
 input.value=mailMonth(today(),1);input.onchange=input.oninput=update;
 panel.append(heading,input,presets,delivery,notice,capacity,message);
 modal(english?'Seal for a future date':'给未来的自己',panel);
 bottom(cancel,seal);update();
}
click('sealLetter',sealLetter);
