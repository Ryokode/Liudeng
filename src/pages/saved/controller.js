function keep(item){
 if(!shelf)return unlockShelf(()=>keep(item));
 const details=tr('只把选中的这段文字放进本机的加密收藏。其他内容不保存。');
 confirmAction(tr('加入加密收藏？'),details,tr('确认收藏'),async()=>{
   try{
     const items=collection.read();
     if(items.some(x=>same(x,item))){renderKeeps();return toast(tr('已经收藏了这一段'))}
     if(items.length>=countMax)return toast(english?"Collection full. Back up and remove some entries.":"收藏已满，请先备份并整理。");
     items.unshift({...item,time:Date.now()});await collection.save(items);toast(tr('已收藏这一段'));
   }catch{toast(tr('未保存。请检查本机存储权限或剩余空间'))}
 });
}
function renderKeeps(){
 const list=$('list');list.replaceChildren();
 const locked=!shelf;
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
   const found=items.some(x=>same(x,{kind:labelOf(entry.type),text:entry.text}));
   entry.save.textContent=found?tr('已收藏'):tr('收藏');entry.save.disabled=found;entry.save.classList.toggle('saved',found);
 }
 draftStatus(items.some(r=>r.kind==='未寄信'&&r.text===letterText()));
 $('backup').disabled=!items.length;
 $('archiveHint').textContent=items.length+' / '+countMax+tr(' 条 · 本机加密存放，退出后锁上');
 const query=$('query').value.trim().toLowerCase();
 const category=$('kindFilter').value,daySelected=$('dayFilter').value;
 const filtered=items.filter(r=>
    (entryText(r)+' '+tr(r.kind)+' '+(r.tag||'')).toLowerCase().includes(query)
    &&(!category||category===r.kind)&&(!daySelected||entryDay(r)===daySelected));
 let shown=0;
 function nextBatch(){
   const batch=filtered.slice(shown,shown+50);
   shown+=batch.length;
   for(const record of batch){
     const row=el('article','kept'),meta=el('div','between'),tools=el('div','tools');
     const mood=moodDetails(record);
     const day=(mood?noon(mood.day):new Date(record.time)).toLocaleDateString(english?'en':'zh-CN');
     const info=el('span','tiny',tr(record.kind)+' · '+day);
     info.prepend(mood?face(mood.index):glyph(record.kind==='未寄信'?'mail':'bookmark'));meta.append(info);
     if(record.tag)meta.append(el('span','tag',record.tag));
     if(mood)tools.append(button(english?'Calendar':'看这一天',()=>openDay(mood.day)));
     tools.append(button(tr('复制'),()=>copyText(entryText(record))),button(record.tag?tr('改标签'):tr('加标签'),()=>tagKept(record),'textBtn tagNote'));
     if(record.kind==='未寄信')tools.append(button(tr('继续写'),()=>continueLetter(record),'textBtn resumeLetter'));
     tools.append(button(tr('移除'),()=>{
       confirmAction(tr('从收藏中移除？'),tr('只移除这一条。30 秒内可撤销最近一次移除，锁定或退出后失效，已经导出的备份不受影响。'),tr('移除这条'),async()=>{
          try{await collection.save(collection.read().filter(a=>!(same(a,record)&&a.time===record.time)));offerUndo(record);toast(tr('已移除，30 秒内可撤销'))}
          catch{toast(tr('未能移除。原记录保留'))}
       },true);
     },'textBtn deleteNote'));
     row.append(meta,el('div','body',entryText(record)),tools);list.append(row);
   }
   if(shown<filtered.length){
     const more=button((english?'Show more':'查看更多')+' ('+(filtered.length-shown)+')',()=>{
       more.remove();nextBatch();
     },'secondary');
     list.append(more);
   }
 }
 nextBatch();
 if(!list.children.length){
   const filtering=!!(query||category||daySelected);
   const card=el('div','blank');
   card.append(glyph(filtering?'search':'bookmark'),el('p','',filtering?tr('没有符合条件的收藏。'):tr('遇到想留下的文字，点旁边的「收藏」就好。')));
   if(!filtering)card.append(button(english?'Start a letter':'去写一封信',()=>page('write'),'secondary'));
   list.append(card);
 }
}
function tagKept(r){
 const field=el('input');field.type='text';field.maxLength=32;field.autocomplete='off';field.spellcheck=false;
 field.setAttribute('aria-label',tr('给这条收藏加标签'));field.placeholder=tr('比如  散步、想记得的话');field.value=r.tag||'';
 modal(tr('给这一条加个标签'),tr('标签会和这条收藏一起保存在本机、随备份导出。留空就能移除标签。'),field);
 const save=button(tr('保存标签'),async()=>{
    save.disabled=true;
    try{
     const a=collection.read(),target=a.find(x=>x.time===r.time&&same(x,r));
     if(!target)throw Error('moved');
     const text=field.value.trim();
     if(text)target.tag=text;else delete target.tag;
     await collection.save(a);if(save.isConnected)dismiss();toast(text?tr('已保存标签'):tr('已移除标签'));
    }catch{if(save.isConnected)dismiss();toast(tr('未能更新，请重新打开收藏夹后再试'))}
 },'primary');
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();save.click()}};
 bottom(button(tr('取消'),dismiss),save);field.focus();
}
function continueLetter(r){
 const intro=r.text.match(/^(?:给|To) ([^\r\n]{1,64})\n\n/);
 const split=intro&&(r.addr===intro[1].length||(r.addr===undefined&&r.text.length>letter.maxLength));
 const name=split?intro[1]:'',body=split?r.text.slice(intro[0].length):r.text;
 if(body.length>letter.maxLength)return toast(tr('这条收藏太长，无法完整放进信纸。可以用复制保留全文。'));
 const reopen=()=>{
   stopDraft();to.value=name;letter.value=body;chooseLetter('self');letterChanged();draftStatus(true);
   page('write');letter.focus();letter.setSelectionRange(body.length,body.length);
 };
 if((letter.value||to.value)&&letterText()!==r.text)
    confirmAction(tr('替换信纸上的草稿？'),tr('将暂停加密暂存。目前未保存的改动会丢失。收藏里的原件会保留。'),tr('替换草稿'),reopen,true);
 else reopen();
}
$('query').oninput=renderKeeps;
$('kindFilter').onchange=$('dayFilter').onchange=renderKeeps;
click('clearFilters',()=>{$('query').value=$('kindFilter').value=$('dayFilter').value='';renderKeeps()});
let removed=null,undoTimer;
function forgetRemoval(){
 clearTimeout(undoTimer);removed=null;$('undo').hidden=true;if($('undoMood'))$('undoMood').hidden=true;
}
function offerUndo(record){
 forgetRemoval();removed=record;$('undo').hidden=false;if($('undoMood'))$('undoMood').hidden=!moodDetails(record);
 undoTimer=setTimeout(forgetRemoval,30000);
}
click('undo',async()=>{
 const record=removed;if(!record)return;
 $('undo').disabled=true;
 try{
   const items=collection.read();
   if(!items.some(x=>same(x,record)))await collection.save([...items,record].sort((a,b)=>b.time-a.time));
   if(removed===record)forgetRemoval();
   toast(tr('已恢复收藏'));
 }catch{toast(tr('恢复失败，请检查容量和锁定状态'))}
 finally{$('undo').disabled=false}
});
