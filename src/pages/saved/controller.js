function capacityText(items,bytes=collectionBytes(items)){
 return items.length+' / '+countMax+(english?' entries':' 条')+' · '+Math.ceil(bytes/1000)+' / '+sizeMax/1000+' KB';
}
function collectionError(error,fallback=tr('未保存。请检查本机存储权限或剩余空间')){
 switch(error?.message){
   case 'length':return english?'The collection has reached its 2,000-entry limit.':'收藏已达 2000 条上限。';
   case 'capacity':return english?'This would exceed the 1,800 KB collection limit.':'收藏夹容量不足，保存后会超过 1800 KB。';
   case 'changed':case 'moved':return english?'Collection changed. Lock and reopen it before trying again.':'收藏已发生变化，请锁定后重新打开再试。';
   case 'locked':case 'relocked':case 'not unlocked':return english?'Collection locked or busy. Please try again.':'收藏夹已锁定或正在保存，请稍后再试。';
   default:return fallback;
 }
}
function capacityDialog(item,items,planned,reason){
 const writing=item.kind==='未寄信';
 const advice=writing
   ?(english?'Your letter is still on the page. You can save a private draft before backing up and organizing Saved.':'这封信还在信纸上。可以先用「加密草稿」暂存，再备份并整理收藏。')
   :(english?'Your entries are unchanged. Back up and organize Saved before trying again.':'原收藏保持不变，可以先备份并整理收藏。');
 const usage=el('div','copy');
 const trash=items.filter(r=>r.expires);
 usage.append(el('p','',(english?'In use: ':'当前占用 ')+capacityText(items)),
   el('p','',(english?'After saving: ':'预计保存后 ')+capacityText(planned)),
   el('small','muted',english?'Trash uses capacity and is excluded from backups.':'回收站也占容量，不随备份导出。'));
 if(trash.length)usage.append(el('p','',(english?'Trash: ':'其中回收站 ')+trash.length+(english?' entries':' 条')+' · '+Math.ceil(collectionBytes(trash)/1000)+' KB'));
 usage.hidden=true;usage.id='capacityDetails';
 const view=button('',()=>{
   usage.hidden=!usage.hidden;label();
   if(!usage.hidden)usage.scrollIntoView({block:'nearest'});
 });
 function label(){
   view.textContent=usage.hidden?(english?'View usage':'查看容量'):(english?'Hide usage':'收起容量');
   view.setAttribute('aria-expanded',String(!usage.hidden));
 }
 label();view.setAttribute('aria-controls',usage.id);
 modal(english?'Could not save':'未能收藏',collectionError(reason),advice,usage);
 bottom(view,button(writing?(english?'Back to letter':'回到信纸'):(english?'Go back':'返回'),dismiss,'primary'));
}
function keep(item){
 if(!shelf)return unlockShelf(()=>keep(item));
 const record={...item,time:Date.now()};
 const duplicate=items=>items.some(x=>!x.expires&&sameContent(x,record));
 let snapshot;
 try{snapshot=collection.read()}catch(error){return toast(collectionError(error))}
 const planned=duplicate(snapshot)?snapshot:[record,...snapshot];
 const bytes=collectionBytes(planned);
 if(planned.length>countMax||bytes>sizeMax)
   return capacityDialog(item,snapshot,planned,Error(planned.length>countMax?'length':'capacity'));
 const details=el('div');
 details.append(el('p','',autoStored
   ?syncLabel('自动同步已开启。选中的这段文字会加入加密收藏，并加密同步到网盘。','Auto-sync is on. This selection will be saved and synced to your cloud in encrypted form.')
   :tr('只把选中的这段文字放进本机的加密收藏。其他内容不保存。')),
   el('small','muted',(english?'After saving: ':'预计保存后 ')+capacityText(planned,bytes)));
 confirmAction(tr('加入加密收藏？'),details,tr('确认收藏'),async()=>{
   let items;
   try{
     items=collection.read();
     if(duplicate(items)){renderKeeps();return toast(tr('已经收藏了这一段'))}
     await collection.save([record,...items]);toast(tr('已收藏这一段'));
   }catch(error){
     if(items&&['capacity','length'].includes(error?.message))return capacityDialog(item,items,[record,...items],error);
     toast(collectionError(error));
   }
 });
}
// Only writes in the same view retain the expanded batches. Drop the lookup
// (and its unlocked records) whenever the list is replaced or locked.
let locateSaved=null,savedFilterVersion=0;
function savedViewport(){
 return matchMedia('(max-width:820px)').matches?$('home'):document.querySelector('.paper');
}
function followSavedEdit(control,selector){
 const version=savedFilterVersion,old=control.closest('.kept');
 const top=control.getBoundingClientRect().top,bodyTop=old.querySelector('.body').scrollTop;
 const position=[...$('list').querySelectorAll('.kept')].indexOf(old);
 return updated=>{
   if(!shelf||current!=='keeps'||version!==savedFilterVersion||!locateSaved)return;
   function align(button){
     const panel=savedViewport(),bounds=panel.getBoundingClientRect();
     const y=Math.max(bounds.top+8,Math.min(top,bounds.bottom-button.offsetHeight-8));
     panel.scrollTop+=button.getBoundingClientRect().top-y;
     button.focus({preventScroll:true});
   }
   if(!updated){
     const list=$('list'),rows=list.querySelectorAll('.kept');
     if(!rows.length)return false;
     const notice=el('div','libraryRow savedMoved savedUndo');
     notice.append(el('span','',tr('已移除，30 秒内可撤销')),$('undo'));
     list.insertBefore(notice,rows[position]||list.querySelector(':scope > button'));
     align($('undo'));return true;
   }
   const target=checked([updated])[0];
   function reveal(){
     const row=locateSaved(target);
     if(!row)return false;
     row.querySelector('.body').scrollTop=bodyTop;align(row.querySelector(selector));return true;
   }
   if(reveal())return;
   const list=$('list'),notice=el('div','libraryRow savedMoved');
   notice.role='status';
   const reset=button(english?'Show all':'查看全部',()=>{
     savedView='all';batchMode=false;clearSavedFilters();reveal();
   },'secondary');
   notice.append(el('span','',english?'Saved. This item no longer matches the current filters.':'已保存。这一条不再符合当前筛选条件。'),reset);
   if(list.querySelector('.blank'))list.replaceChildren();
   list.insertBefore(notice,list.children[position]||null);align(reset);
 };
}
function renderKeeps({preserve=false}={}){
 locateSaved=null;
 if(!preserve)savedFilterVersion++;
 const list=$('list'),panel=preserve&&savedViewport();
 const scroll=panel&&panel.scrollTop,limit=preserve?Math.max(50,list.querySelectorAll('.kept').length):50;
 returnUndoToFooter();
 // Empty collections share the same import action as the normal footer.
 if(list.contains($('import')))$('archiveActions').append($('import'));
 list.replaceChildren();
 const locked=!shelf;
 refreshMailbox();
 $('organize').replaceChildren();$('organize').hidden=locked;
 if(locked){savedView='all';batchMode=false;savedTag=''}
 $('filters').hidden=$('searchBox').hidden=$('archiveActions').hidden=locked;
 $('lockShelf').hidden=locked;
 if(locked){
   const card=el('div','blank');
   card.append(glyph('lock'),el('h3','',tr('本机加密收藏')),el('p','muted',tr('用口令打开，退出应用后会自动锁上。')),button(tr('打开收藏夹'),()=>unlockShelf(),'primary'));
   list.append(card);
   $('archiveHint').textContent=windows?tr('保存在当前浏览器 · 移动文件前请备份'):handheld?tr('本机加密 · 卸载前请导出备份'):tr('收藏保存在这台 Mac 上 · 不自动同步');
   for(const {save} of log){
     save.textContent=tr('收藏');save.disabled=false;save.classList.remove('saved');
   }
   return;
 }
 let items=[];
 try{items=collection.read()}
 catch{
   list.append(el('p','blank',tr('当前无法读取本机收藏，已停止写入。请使用原来的浏览器和文件位置。')));
   $('archiveHint').textContent=tr('不会覆盖原来的记录。');$('backup').disabled=true;
   return;
 }
 for(const entry of log){
   const found=items.some(x=>!x.expires&&same(x,{kind:labelOf(entry.type),text:entry.text}));
   entry.save.textContent=found?tr('已收藏'):tr('收藏');entry.save.disabled=found;entry.save.classList.toggle('saved',found);
 }
 const draft=currentLetter();
 draftStatus(items.some(r=>!r.expires&&sameContent(r,draft)));
 $('backup').disabled=!items.some(r=>!r.expires);
 $('archiveHint').textContent=items.length+' / '+countMax+tr(' 条 · 本机加密存放，退出后锁上');
 const query=$('query').value.trim().toLowerCase();
 const category=$('kindFilter').value,daySelected=$('dayFilter').value;
 const filtering=!!(query||category||daySelected||savedTag);
 const firstSave=!items.length&&!filtering&&(savedView==='active'||savedView==='all');
 $('archiveActions').classList.toggle('firstSave',firstSave);
 if(firstSave){
   batchMode=false;
   $('organize').hidden=$('filters').hidden=$('searchBox').hidden=true;
   list.append(emptySavedCard(items,false));
   if(panel)panel.scrollTop=0;
   return;
 }
 if(backupDue()&&!$('backup').disabled)$('organize').append(el('small','',english?'Time for a local backup.':'可以备份一次本机收藏了。'));
 const selected=new Set();
 const scope=items.filter(r=>
    (savedView==='bin'?r.expires>Date.now():!r.expires&&(savedView==='all'||(savedView==='pinned'?r.pinned:savedView==='archive'?r.archived:!r.archived)))&&
    (entryText(r)+' '+tr(r.kind)+' '+(r.tag||'')).toLowerCase().includes(query)
    &&(!category||category===r.kind)&&(!daySelected||entryDay(r)===daySelected));
 const key=tagKey(savedTag);
 const filtered=key?scope.filter(r=>r.tag&&tagLabels(r.tag).has(key)):scope;
 const syncSelection=organizeSaved(items,selected,scope,filtered.length);
 filtered.sort((a,b)=>(savedView==='bin'?0:Number(!!b.pinned)-Number(!!a.pinned))||(oldestFirst?1:-1)*(a.time-b.time));
 let shown=0;
 function nextBatch(size=50){
   const batch=filtered.slice(shown,shown+size);
   shown+=batch.length;
   for(const record of batch){
     const row=el('article','kept'),meta=el('div','between'),tools=el('div','tools');
     const mood=moodDetails(record),calendar=mood||dayNoteDetails(record);
     const day=(calendar?noon(calendar.day):new Date(record.time)).toLocaleDateString(english?'en':'zh-CN');
     const info=el('span','tiny',tr(record.kind)+' · '+day);
     info.prepend(mood?face(mood.index):glyph(record.kind==='未寄信'||record.kind===timeKind?'mail':'bookmark'));meta.append(info);
     if(record.tag)meta.append(rowTags(record.tag));
     if(batchMode){
       const check=el('input');check.type='checkbox';check.setAttribute('aria-label',english?'Select '+day:'选择 '+day);
       check.onchange=()=>{if(check.checked)selected.add(record);else selected.delete(record);syncSelection()};
       meta.prepend(check);
     }
     if(record.expires){
       meta.append(el('small','', (english?'Until ':'保留至 ')+localDay(record.expires)));
       tools.append(button(english?'Restore':'恢复',()=>changeSaved([record],'restore'),'textBtn restoreNote'),
         button(english?'Delete permanently':'彻底删除',()=>removeSaved([record]),'textBtn deleteNote'));
     }else{
     if(calendar)tools.append(button(english?'Calendar':'看这一天',()=>openDay(calendar.day)));
     if(record.kind===timeKind)tools.append(readMailButton(record));
     else tools.append(button(tr('复制'),()=>copyText(entryText(record))));
     tools.append(button(record.tag?tr('改标签'):tr('加标签'),e=>tagKept(record,followSavedEdit(e.currentTarget,'.tagNote')),'textBtn tagNote'));
     if(record.kind==='未寄信')tools.append(button(tr('继续写'),()=>continueLetter(record),'textBtn resumeLetter'));
     tools.append(button(record.pinned?(english?'Unpin':'取消置顶'):(english?'Pin':'置顶'),e=>changeSaved([record],'pin',followSavedEdit(e.currentTarget,'.pinNote')),'textBtn pinNote'),
       button(record.archived?(english?'Unarchive':'取消归档'):(english?'Archive':'归档'),e=>changeSaved([record],'archive',followSavedEdit(e.currentTarget,'.archiveNote')),'textBtn archiveNote'),
       button(tr('移除'),e=>removeSaved([record],followSavedEdit(e.currentTarget,'.deleteNote')),'textBtn deleteNote'));
     }
     row.append(meta,el('div','body',entryText(record)),tools);list.append(row);
   }
   if(shown<filtered.length){
     const more=button((english?'Show more':'查看更多')+' ('+(filtered.length-shown)+')',()=>{
       more.remove();nextBatch();
     },'secondary');
     list.append(more);
   }
 }
 nextBatch(limit);
 locateSaved=target=>{
   const index=filtered.findIndex(r=>sameSavedRow(r,target));
   if(index<0)return null;
   if(index>=shown){
     list.querySelector(':scope > button')?.remove();
     nextBatch(Math.ceil((index+1-shown)/50)*50);
   }
   return list.querySelectorAll('.kept')[index];
 };
 if(panel)panel.scrollTop=scroll;
 if(!list.children.length)list.append(emptySavedCard(items,filtering));
}
function emptySavedCard(items,filtering){
 const card=el('div','blank');
 const browse=(label,view)=>button(label,()=>{savedView=view;batchMode=false;clearSavedFilters()},'secondary');
 card.append(glyph(filtering?'search':'bookmark'));
 if(filtering){
   card.append(el('p','',tr('没有符合条件的收藏。')),
     button(english?'Clear filters':'清除筛选',clearSavedFilters,'secondary'));
 }else if(savedView==='bin'){
   card.append(el('p','',english?'Trash is empty.':'回收站是空的。'));
 }else if(savedView==='pinned'||savedView==='archive'){
   const message=savedView==='pinned'?(english?'Nothing pinned yet.':'还没有置顶的收藏。')
     :(english?'Nothing archived yet.':'还没有归档的收藏。');
   card.append(el('p','',message),browse(english?'Show all':'查看全部','all'));
 }else if(!items.length){
   card.classList.add('firstSave');
   const actions=el('div','libraryRow');
   actions.append(button(english?'Start a letter':'去写一封信',()=>page('write'),'secondary'),$('import'));
   card.append(el('h3','',english?'Nothing saved yet':'还没有收藏'),
     el('p','',tr('遇到想留下的文字，点旁边的「收藏」就好。')),actions);
 }else if(items.some(r=>!r.expires)){
   card.append(el('p','',english?'All entries are archived.':'收藏都已归档。'),
     browse(english?'View archive':'查看已归档','archive'));
 }else if(items.some(r=>r.expires>Date.now())){
   card.append(el('p','',english?'Your remaining entries are in Trash.':'其余收藏都在回收站。'),
     browse(english?'View trash':'查看回收站','bin'));
 }else{
   card.append(el('p','',english?'Expired entries will be cleared on next unlock.':'过期的回收站记录会在下次解锁时清理。'));
 }
 return card;
}
function tagKept(r,follow){
 const field=el('input');field.type='text';field.maxLength=32;field.autocomplete='off';field.spellcheck=false;
 field.setAttribute('aria-label',tr('给这条收藏加标签'));field.placeholder=tr('比如  散步、想记得的话');field.value=r.tag||'';
 const hint=el('small','muted');hint.role='alert';
 modal(tr('给这一条加个标签'),tr('标签会和这条收藏一起保存在本机、随备份导出。留空就能移除标签。'),field,hint);
 const save=button(tr('保存标签'),async()=>{
    if(chatService.containsKey(field.value)){
      hint.textContent=english?'Remove the session key before saving.':'请先移除会话密钥再保存。';return;
    }
    save.disabled=true;
    try{
     const a=collection.read(),target=a.find(x=>sameSavedRow(x,r));
     if(!target)throw Error('moved');
     const text=field.value.trim();
     if(text)target.tag=text;else delete target.tag;
     await collection.save(a);
     if(save.isConnected){dismiss();follow(target)}
     toast(text?tr('已保存标签'):tr('已移除标签'));
    }catch(error){save.disabled=false;hint.textContent=collectionError(error)}
 },'primary');
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save.click()}};
 bottom(button(tr('取消'),dismiss),save);field.focus();
}
function continueLetter(r){
 const intro=letterHeading(r,letter.maxLength);
 const name=intro?intro[1]:'',body=intro?r.text.slice(intro[0].length):r.text;
 if(body.length>letter.maxLength)return toast(tr('这条收藏太长，无法完整放进信纸。可以用复制保留全文。'));
 const reopen=()=>{
   stopDraft();replaceLetter(name,body,'self');draftStatus(true);
   page('write');letter.focus();letter.setSelectionRange(body.length,body.length);
 };
 if((letter.value||to.value)&&!sameContent(currentLetter(),r))
    confirmAction(tr('替换信纸上的草稿？'),tr('将暂停加密暂存。目前未保存的改动会丢失。收藏里的原件会保留。'),tr('替换草稿'),reopen,true);
 else reopen();
}
$('query').oninput=renderKeeps;
$('kindFilter').onchange=$('dayFilter').onchange=renderKeeps;
function clearSavedFilters(){
 savedTag='';$('query').value=$('kindFilter').value=$('dayFilter').value='';renderKeeps();
}
click('clearFilters',()=>{savedView='active';clearSavedFilters()});
let removed=null,undoTimer,undoFollow=null,undoUntil=0;
function returnUndoToFooter(){
 undoFollow=null;
 const notice=$('undo').closest('.savedUndo');
 if(notice){$('archiveActions').prepend($('undo'));notice.remove()}
}
function forgetRemoval(){
 returnUndoToFooter();
 clearTimeout(undoTimer);removed=null;undoUntil=0;$('undo').hidden=true;if($('undoMood'))$('undoMood').hidden=true;
}
function offerUndo(record,follow){
 forgetRemoval();removed=record;$('undo').hidden=false;if($('undoMood'))$('undoMood').hidden=!canUndoDay(record);
 if(follow?.(null))undoFollow=follow;
 else toast(tr('已移除，30 秒内可撤销'));
 undoUntil=Date.now()+30000;
 undoTimer=setTimeout(forgetRemoval,30000);
}
// Background timers may be suspended, including while the computer sleeps.
function expireUndo(){if(removed&&Date.now()>=undoUntil)forgetRemoval()}
document.addEventListener('visibilitychange',expireUndo);
window.addEventListener('focus',expireUndo);
click('undo',async()=>{
 expireUndo();
 const record=removed,follow=undoFollow;if(!record)return;
 $('undo').disabled=true;
 try{
   const items=collection.read();
   const duplicate=items.some(x=>!x.expires&&sameContent(x,record));
   if(!duplicate)await collection.save([...items,record].sort((a,b)=>b.time-a.time));
   if(removed===record){
     forgetRemoval();
     if(!duplicate)follow?.(record);
   }
   toast(tr('已恢复收藏'));
 }catch(error){toast(collectionError(error,tr('恢复失败，请检查容量和锁定状态')))}
 finally{$('undo').disabled=false}
});

let savedView='active',oldestFirst=false,batchMode=false,binDays=0;
function organizeSaved(items,selected,scope,count){
 const panel=$('organize'),tabs=el('div','libraryRow'),bar=el('div','libraryRow');
 const bytes=collectionBytes(items);
 const meter=el('progress');meter.max=1;meter.value=Math.max(items.length/countMax,bytes/sizeMax);
 const capacity=capacityText(items,bytes);
 meter.setAttribute('aria-label',capacity);
 panel.append(el('small','',capacity),meter,tabs,bar);
 const labels=english?['Inbox','All','Pinned','Archive','Trash']:['未归档','全部','置顶','已归档','回收站'];
 ['active','all','pinned','archive','bin'].forEach((key,i)=>{
   const tab=button(labels[i],()=>{
     if((savedView==='bin')!==(key==='bin'))savedTag='';
     savedView=key;batchMode=false;renderKeeps();
   });
   tab.dataset.viewKey=key;press(tab,savedView===key);tabs.append(tab);
 });
 const retention=el('select');retention.id='retention';
 retention.setAttribute('aria-label',english?'Trash for this window':'本窗口回收站');
 for(const d of [0,7,30])retention.add(new Option(d?(english?'Trash · '+d+' days':'回收站 · '+d+' 天'):(english?'Trash off':'回收站关闭'),String(d)));
 retention.value=String(binDays);retention.onchange=()=>{binDays=Number(retention.value);renderKeeps()};
 bar.append(retention,button(oldestFirst?(english?'Oldest first':'从旧到新'):(english?'Newest first':'从新到旧'),()=>{oldestFirst=!oldestFirst;renderKeeps()}),
   button(batchMode?(english?'Done':'完成'):(english?'Select':'批量选择'),()=>{batchMode=!batchMode;renderKeeps()},'textBtn batchToggle'));
 tagControls(bar,scope,count);
 if(binDays||savedView==='bin')panel.append(el('small','',english?'Window only. Trash counts toward storage, stays out of backups and expires on unlock. Changing this setting affects future removals only.':'仅本窗口生效。回收站占用容量，不随备份导出，到期后解锁时清理。更改只影响之后的移除。'));
 const actions=el('div','libraryRow');
 if(batchMode)panel.append(actions);
 function sync(){
   const rows=[...selected];actions.replaceChildren(el('small','',String(rows.length)+(english?' selected':' 项已选')));
   if(!rows.length)return;
   actions.append(el('small','muted',english?'Changing filters clears this selection.':'切换筛选会清空选择。'));
   if(savedView==='bin')actions.append(button(english?'Restore':'恢复',()=>changeSaved(rows,'restore')));
   else actions.append(button(english?'Archive':'归档',()=>changeSaved(rows,'archiveAll')),button(english?'Unarchive':'取消归档',()=>changeSaved(rows,'unarchive')));
   actions.append(button(savedView==='bin'?(english?'Delete permanently':'彻底删除'):tr('移除'),()=>removeSaved(rows),'textBtn batchDelete'));
 }
 sync();return sync;
}
async function changeSaved(rows,action,follow){
 try{
   const items=collection.read(),targets=new Set();
   for(const row of rows){
     const item=items.find(x=>!targets.has(x)&&sameSavedRow(x,row));
     if(!item)throw Error('changed');
     targets.add(item);
     if(action==='pin')item.pinned=!item.pinned;
     if(action==='archive')item.archived=!item.archived;
     if(action==='archiveAll'||action==='unarchive')item.archived=action==='archiveAll';
     if(action==='trash')item.expires=Date.now()+binDays*86400000;
   }
   if(action==='restore'){
     const {restore,duplicates,expired}=planRestore(items,targets,Date.now());
     if(!restore.length)return toast(expired
       ?(english?'Nothing to restore. Selected entries expired or are already saved.':'没有可恢复的内容，所选条目已过期或已收藏。')
       :(english?'Already saved. Check All.':'已有相同收藏，请查看「全部」。'));
     if(duplicates||expired){
       const summary=english
         ?'To restore: '+restore.length+' · Duplicates left in Trash: '+duplicates+' · Expired: '+expired
         :'可恢复 '+restore.length+' 条，重复的 '+duplicates+' 条保留在回收站，已过期 '+expired+' 条。';
       // Re-check only the approved subset against a fresh snapshot.
       return confirmAction(english?'Restore available entries?':'恢复可用的收藏？',summary,english?'Restore':'恢复',()=>changeSaved(restore,action));
     }
     for(const item of restore)delete item.expires;
   }
   await collection.save(action==='delete'?items.filter(x=>!targets.has(x)):items);
   if(follow&&action!=='delete')follow(targets.values().next().value);
   if(action==='restore')toast(english?'Restored: '+rows.length:'已恢复 '+rows.length+' 条收藏');
   if(action==='delete'&&!rows[0].expires&&rows.length===1){
     offerUndo(rows[0],follow);
   }
 }catch(error){toast(collectionError(error,tr('未能更新，请重新打开收藏夹后再试')))}
}
function removeSaved(rows,follow){
 const trash=!rows[0].expires&&binDays;
 const undo=!rows[0].expires&&rows.length===1;
 const label=trash?(english?'Move to trash':'移入回收站'):undo?tr('移除这条'):(english?'Delete permanently':'彻底删除');
 const detail=trash?(english?'Days retained locally, excluded from backups: ':'本机加密保留天数，不随备份导出：')+binDays:
   undo?tr('只移除这一条。30 秒内可撤销最近一次移除，锁定或退出后失效，已经导出的备份不受影响。'):
   (english?'Cannot be undone. Existing backups are unchanged.':'无法撤销，已有备份不受影响。');
 confirmAction(label+' · '+rows.length,detail,label,()=>changeSaved(rows,trash?'trash':'delete',undo&&!trash?follow:null),true);
}
