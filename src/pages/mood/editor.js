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
 info.append(el('strong','',title),el('small','',localDay(when)===detail.day?stamp:(english?'Added ':'补记于 ')+dateLabel(localDay(when),{month:'short',day:'numeric'})));
 summary.append(face(detail.index),info);
 if(record.tag)summary.append(el('span','tag',record.tag));
 const actions=el('div','moodActions');
 const edit=button(english?'Edit':'编辑',()=>editMood(detail.day,detail.index,record),'textBtn editMood');
 const remove=button(tr('移除'),()=>{
   confirmAction(english?'Remove this check-in?':'移除这次心情记录？',
    english?'This also removes it from Saved. Undo is available for 30 seconds.':'也会从收藏中移除。30 秒内可撤销最近一次移除。',tr('移除这条'),async()=>{
     try{
       const items=collection.read(),pos=items.findIndex(r=>same(r,record));
       if(pos<0)throw Error();
       const [old]=items.splice(pos,1);await collection.save(items);
       offerUndo(old);toast(tr('已移除，30 秒内可撤销'));
     }catch{toast(tr('未能移除。原记录保留'))}
   },true);
 },'textBtn removeMood');
 actions.append(edit,remove);
 row.append(summary);
 if(detail.note)row.append(el('p','moodNote',detail.note));
 row.append(actions);return row;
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
 const note=el('textarea');note.id='moodNote';note.rows=3;note.maxLength=600;note.spellcheck=false;note.autocomplete='off';
 note.placeholder=english?'What stood out? A few words are enough.':'有什么想记住的？也可以留空。';
 note.setAttribute('aria-label',note.placeholder);note.value=existing?.note||'';
 const tags=field(english?'Tags, e.g. sleep, work':'标签，如 睡眠、工作');
 tags.maxLength=32;tags.id='moodTags';tags.value=original?.tag||'';
 const suggestions=el('div','tagSuggestions');
 for(const t of english?['Sleep','Work','Friends','Family','Hobbies']:['睡眠','工作','朋友','家人','爱好']){
   const option=button(t,()=>{
     const values=tags.value.split(/[,，、]/).map(x=>x.trim()).filter(Boolean);
     const next=(values.includes(t)?values.filter(x=>x!==t):[...values,t]).join(english?', ':'、');
     if(next.length>tags.maxLength)return;
     tags.value=next;syncTags();
   },'');
   suggestions.append(option);
 }
 function syncTags(){
   const chosen=tags.value.split(/[,，、]/).map(x=>x.trim());
   for(const option of suggestions.children)press(option,chosen.includes(option.textContent));
 }
 tags.oninput=syncTags;syncTags();
 const hint=el('small','',english?'Saves to your encrypted collection and its backups. Nothing is sent online.':'保存到本机加密收藏，随收藏备份。不会联网发送。');
 const error=el('small','moodError');error.role='alert';
 const save=button(english?'Save':'保存记录',async()=>{
   if(index===null||save.disabled||saving)return;
   if(chatService.containsKey(label.value)||chatService.containsKey(note.value)||chatService.containsKey(tags.value)){
     error.textContent=english?'Remove the session key before saving.':'请先移除会话密钥再保存。';return;
   }
   saving=true;save.disabled=true;editor.inert=true;
   try{
     const items=collection.read();
     if(items.length>=countMax&&!original){
       error.textContent=english?'Collection full (2000). Back up and remove a few entries first.':'收藏已满 2000 条，请先备份并整理。';return;
     }
     let time=original?.time??Date.now();
     if(!original)while(items.some(r=>r.kind===moodKind&&r.time===time))time++;
     const fresh=moodRecord(day,index,label.value,note.value,tags.value,time);
     if(original){
       const pos=items.findIndex(r=>same(r,original)&&r.tag===original.tag);
       if(pos<0)throw Error('changed');
       items[pos]=fresh;
     }else items.unshift(fresh);
     await collection.save(items);
     if(save.isConnected){
       dismiss();selectedDay=day;
       if(current==='calendar')renderCalendar();
       toast(english?'Check-in saved':'已记在心情日历里');
     }
   }catch{
     error.textContent=english?'Could not save. Reopen the calendar and check storage.':'未保存，请重新打开日历并检查存储空间。';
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
