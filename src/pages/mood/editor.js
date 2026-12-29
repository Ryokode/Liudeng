function requestMood(day,index){
 if(!shelf)return unlockShelf(()=>editMood(day,index));
 editMood(day,index);
}
function moodRow(record){
 const detail=moodDetails(record),row=el('article','moodRow');
 const summary=el('div','moodSummary');
 const when=new Date(record.time);
 const stamp=when.toLocaleTimeString(english?'en-US':'zh-CN',{hour:'2-digit',minute:'2-digit'});
 const title=feelingName(detail.index)+(detail.label?' · '+detail.label:'');
 const info=el('div','moodInfo');
 info.append(el('strong','',title),el('small','',localDay(when)===detail.day?stamp:(english?'Added ':'补记于 ')+localDay(when)));
 summary.append(face(detail.index),info);
 if(record.tag)summary.append(rowTags(record.tag));
 const actions=el('div','moodActions');
 const edit=button(english?'Edit':'编辑',()=>editMood(detail.day,detail.index,record),'textBtn editMood');
 const remove=button(tr('移除'),()=>removeSaved([record]),'textBtn removeMood');
 actions.append(edit,remove);
 row.append(summary);
 if(detail.note)row.append(el('p','moodNote',detail.note));
 row.append(actions);return row;
}
function calendarFields(placeholder,body='',tag=''){
 const note=el('textarea');note.id='moodNote';note.rows=3;note.maxLength=600;note.spellcheck=false;note.autocomplete='off';
 note.placeholder=placeholder;note.setAttribute('aria-label',placeholder);note.value=body;
 const tags=field(english?'Tags, e.g. sleep, work':'标签，如 睡眠、工作');
 tags.maxLength=32;tags.id='moodTags';tags.value=tag;
 const suggestions=el('div','tagSuggestions');
 for(const t of english?['Sleep','Work','Friends','Family','Hobbies']:['睡眠','工作','朋友','家人','爱好']){
   const option=button(t,()=>{
     const values=tagLabels(tags.value),key=tagKey(t);
     if(values.has(key))values.delete(key);else values.set(key,t);
     const next=[...values.values()].join(english?', ':'、');
     if(next.length>tags.maxLength)return;
     tags.value=next;syncTags();
   },'');
   suggestions.append(option);
 }
 function syncTags(){
   const chosen=tagLabels(tags.value);
   for(const option of suggestions.children)press(option,chosen.has(tagKey(option.textContent)));
 }
 tags.oninput=syncTags;syncTags();
 return {note,tags,suggestions};
}
function dayNoteRow(record){
 const row=el('article','dayNote'),summary=el('div','moodSummary'),info=el('div','moodInfo');
 const added=localDay(record.time);
 info.append(el('strong','',tr(dayNoteKind)),el('small','',(english?'Written on ':'写于 ')+added));
 summary.append(glyph('pen'),info);
 if(record.tag)summary.append(rowTags(record.tag));
 const actions=el('div','moodActions');
 actions.append(button(tr('移除'),()=>removeSaved([record]),'textBtn removeDayNote'));
 row.append(summary,el('p','moodNote',dayNoteDetails(record).body),actions);
 return row;
}
function addDayNote(day){
 if(!shelf||!validDay(day)||day>localDay(Date.now()))return;
 const editor=el('div','moodEditor');
 const {note,tags,suggestions}=calendarFields(english?'What would you add today?':'现在想补上一句什么？');
 const hint=el('small','',english?'Saves a separate encrypted note. The original entries and mood counts stay as they were.':'会单独存入加密收藏，保留原文，不计入心情统计。');
 if(autoStored)hint.textContent+=syncLabel('新补记会加密同步到网盘。',' New notes sync to your cloud encrypted.');
 const error=el('small','moodError');error.role='alert';
 const save=button(english?'Save note':'保存补记',async()=>{
   if(save.disabled||!note.value.trim())return;
   if(chatService.containsKey(note.value)||chatService.containsKey(tags.value)){
     error.textContent=english?'Remove the session key before saving.':'请先移除会话密钥再保存。';return;
   }
   save.disabled=true;editor.inert=true;
   try{
     const items=collection.read(),fresh=dayNoteRecord(day,note.value,tags.value,Date.now());
     if(items.some(r=>!r.expires&&sameContent(r,fresh))){
       error.textContent=english?'This note is already saved for that day.':'这天已经有相同的补记了。';return;
     }
     await collection.save([fresh,...items]);
     if(save.isConnected){
       dismiss();
       const {body}=dayNoteDetails(fresh);
       const saved=all('.dayNote').find(row=>row.querySelector('.moodNote').textContent===body);
       if(saved){
         saved.tabIndex=-1;saved.setAttribute('aria-label',english?'Note saved':'已留下这句补记');
         saved.focus({preventScroll:true});saved.scrollIntoView({block:'nearest'});
       }
     }
   }catch(reason){error.textContent=collectionError(reason)}
   finally{save.disabled=false;editor.inert=false}
 },'primary');
 save.id='saveDayNote';save.disabled=true;
 note.oninput=()=>{save.disabled=!note.value.trim();error.textContent=''};
 editor.append(hint,note,tags,suggestions,error);
 modal(dateLabel(day,{year:'numeric',month:'short',day:'numeric'})+(english?' · Note':' · 补记'),editor);
 bottom(button(tr('取消'),dismiss),save);note.focus();
}
function editMood(day,initial,original=null){
 if(!shelf)return;
 const existing=original?moodDetails(original):null;
 let index=initial,saving=false;
 const editor=el('div','moodEditor');
 const group=el('div','faces');group.role='group';
 group.setAttribute('aria-label',tr('心情'));
 const label=field(english?'Your own word (optional)':'用自己的词形容（可选）');
 label.id='feelingLabel';label.maxLength=20;label.value=existing?.label||'';
 const {note,tags,suggestions}=calendarFields(english?'What stood out? A few words are enough.':'有什么想记住的？也可以留空。',existing?.note,original?.tag);
 const hint=el('small','',autoStored
   ?syncLabel('自动同步已开启。新增心情会加密同步，已有记录的版本差异可在「云同步」核对。','Auto-sync is on. New moods sync encrypted. Review different versions in Cloud sync.')
   :syncLabel('保存到本机加密收藏，随收藏备份。不会自动上传。','Saves to your encrypted collection and backups. No automatic upload.'));
 const error=el('small','moodError');error.role='alert';
 const save=button(english?'Save':'保存记录',async()=>{
   if(index===null||save.disabled||saving)return;
   if(chatService.containsKey(label.value)||chatService.containsKey(note.value)||chatService.containsKey(tags.value)){
     error.textContent=english?'Remove the session key before saving.':'请先移除会话密钥再保存。';return;
   }
   saving=true;save.disabled=true;editor.inert=true;
   try{
     const items=collection.read();
     let time=original?.time??Date.now();
     if(!original)while(items.some(r=>r.kind===moodKind&&r.time===time))time++;
     const fresh=moodRecord(day,index,label.value,note.value,tags.value,time);
     if(original){
       const pos=items.findIndex(r=>same(r,original)&&r.tag===original.tag);
       if(pos<0)throw Error('changed');
       items[pos]={...fresh,pinned:original.pinned,archived:original.archived};
     }else items.unshift(fresh);
     await collection.save(items);
     if(save.isConnected){
       dismiss();selectedDay=day;
       if(current==='calendar')renderCalendar();
       toast(english?'Check-in saved':'已记在心情日历里');
     }
   }catch(reason){
     error.textContent=collectionError(reason);
   }finally{saving=false;save.disabled=false;editor.inert=false}
 },'primary');
 save.id='saveMood';save.disabled=index===null;
 group.replaceChildren(...faceChoices(index,i=>{
   if(saving)return;
   index=i;save.disabled=false;
   for(const b of group.children)press(b,Number(b.dataset.feeling)===i);
 },true));
 editor.append(group,label,note,tags,suggestions,hint,error);
 modal(dateLabel(day,{month:'short',day:'numeric'})+(english?' · Check in':' · 记心情'),editor);
 bottom(button(tr('取消'),dismiss),save);
}
