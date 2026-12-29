function syncSummary({incoming,outgoing,pulled,pushed}){
 return english?'This device +'+incoming+' · Cloud +'+outgoing+
   (pulled||pushed?' · Replaced here '+pulled+' / in cloud '+pushed:'')
   :'本机新增 '+incoming+' 条 · 云端新增 '+outgoing+' 条'+
   (pulled||pushed?' · 替换本机 '+pulled+' 条、云端 '+pushed+' 条':'');
}
function syncDescription(row){
 const extra=[row.tag?'#'+row.tag:'',row.pinned?syncLabel('已置顶','Pinned'):'',
   row.archived?syncLabel('已归档','Archived'):''].filter(Boolean);
 return [entryText(row),...extra].join('\n');
}
// Only render a page of entry text after the user expands the details.
function syncSelection(title,id,rows,selection,change){
 const section=el('div','syncSelection'),header=el('label'),total=el('strong');
 const allRows=el('input');allRows.type='checkbox';allRows.id=id;
 header.append(allRows,total);
 const details=el('details'),summary=el('summary','',syncLabel('逐条选择','Select entries'));
 const body=el('div','syncList'),nav=el('div','between'),position=el('small');
 let first=0;
 const prev=button(syncLabel('上一页','Previous'),()=>{first-=6;refresh()});
 const next=button(syncLabel('下一页','Next'),()=>{first+=6;refresh()});
 nav.append(prev,position,next);nav.hidden=rows.length<=6;
 const count=()=>{
   allRows.checked=selection.size===rows.length;
   allRows.indeterminate=!!selection.size&&!allRows.checked;
   total.textContent=title+' · '+selection.size+' / '+rows.length;
 };
 function refresh(){
   count();body.replaceChildren();
   if(!details.open)return;
   position.textContent=(first+1)+' – '+Math.min(first+6,rows.length)+' / '+rows.length;
   prev.disabled=first===0;next.disabled=first+6>=rows.length;
   rows.slice(first,first+6).forEach((row,n)=>{
     const i=first+n,label=el('label'),box=el('input'),content=el('span','syncEntry');
     box.type='checkbox';box.checked=selection.has(i);
     box.onchange=()=>{if(box.checked)selection.add(i);else selection.delete(i);count();change()};
     content.append(el('small','muted',entryDay(row)),el('span','',syncDescription(row)));
     label.append(box,content);body.append(label);
   });
 }
 allRows.onchange=()=>{
   selection.clear();
   if(allRows.checked)rows.forEach((_,i)=>selection.add(i));
   refresh();change();
 };
 details.ontoggle=refresh;details.append(summary,nav,body);section.append(header,details);refresh();
 return section;
}
function syncConflicts(records,choices,writable,update){
 const panel=el('div','moodVersions'),nav=el('div','between reviewNav'),position=el('strong');
 const variants=el('div'),hint=syncHint('',''),select=el('select');
 let index=0;
 const prev=button(syncLabel('上一条','Previous'),()=>{index--;show()});
 const next=button(syncLabel('下一条','Next'),()=>{index++;show()});
 position.setAttribute('aria-live','polite');nav.append(prev,position,next);
 const label=el('label','libraryRow moodChoice',syncLabel('版本不同','Different versions'));
 label.append(select);select.id='syncVersion';
 const describe=()=>{
   hint.textContent=select.value==='both'?syncLabel('两个版本都会保留，心情将分别计数。','Both copies will count separately.'):
     select.value==='skip'?syncLabel('跳过会各自保留原文、标签和置顶归档状态。','Skip keeps both devices’ current text, tags and flags.'):
       syncLabel('确认后会替换这条记录的内容、标签和置顶归档状态。','Confirming replaces the entry, tags and pin/archive state.');
 };
 select.onchange=()=>{choices[index]=select.value;describe();update()};
 function show(){
   const {here,there,canCopy}=records[index];
   position.textContent=(index+1)+' / '+records.length;
   prev.disabled=index===0;next.disabled=index===records.length-1;
   nav.hidden=records.length===1;
   variants.replaceChildren(el('strong','',syncLabel('本机','This device')),el('div','copy',syncDescription(here)),
     el('strong','',syncLabel('云端','Cloud')),el('div','copy',syncDescription(there)));
   select.replaceChildren(new Option(syncLabel('先跳过','Skip for now'),'skip'));
   if(canCopy&&writable)select.add(new Option(syncLabel('两边都保留两份','Keep both on each device'),'both'));
   if(writable)select.add(new Option(syncLabel('用本机替换云端','Replace cloud version'),'here'));
   select.add(new Option(syncLabel('用云端替换本机','Replace local version'),'there'));
   select.value=choices[index];describe();
 }
 panel.append(nav,variants,label,hint);show();return panel;
}
function showSyncReview(plan,target,snapshot,apply,{setup=false,selection=null}={}){
 const {uploads,downloads,conflicts,common,skipped}=plan;
 const writable=!!snapshot.tag;
 const choices=conflicts.map(()=>'skip');
 const automatic=setup||!!selection;
 const send=new Set(writable?(selection?.send??uploads.keys()):[]),receive=new Set(selection?.receive??downloads.keys());
 const pane=el('div','syncPane'),status=el('p','syncSummary');status.id='syncSummary';status.role='status';
 const detail=el('small','muted',english?'Already shared '+common+' · Conflicts '+conflicts.length+' · Skipped in trash '+skipped:
   '已有 '+common+' 条 · 待核对 '+conflicts.length+' 条 · 跳过回收站 '+skipped+' 条');
 const changed=uploads.length+downloads.length+conflicts.length;
 const cancel=button(changed||automatic?tr('取消'):syncLabel('完成','Done'),dismiss,changed||automatic?'textBtn':'primary');
 const confirm=button('',()=>{
   if(confirm.disabled)return;
   confirm.disabled=true;
   apply(plan.resolve({choices,send,receive}));
 },'primary');
 confirm.id='syncConfirm';
 function update(){
   try{
     const result=plan.resolve({choices,send,receive});
     const replace=result.pulled+result.pushed;
     const transfers=replace+result.incoming+result.outgoing;
     confirm.disabled=!(transfers||(automatic&&writable));
     confirm.textContent=setup?(replace?syncLabel('替换并开启','Replace & enable'):
         !snapshot.exists&&!transfers?syncLabel('创建空文件并开启','Create empty file & enable'):
         transfers?syncLabel('同步并开启','Sync & enable'):syncLabel('开启自动同步','Enable auto-sync')):
       automatic&&!transfers?syncLabel('确认选择','Confirm choices'):replace?syncLabel('确认替换并同步','Replace & sync'):
       !snapshot.exists?syncLabel('创建并同步','Create & sync'):syncLabel('确认同步','Confirm sync');
     status.textContent=syncSummary(result);
   }catch(error){
     confirm.disabled=true;confirm.textContent=syncLabel('确认同步','Confirm sync');
     status.textContent=collectionError(error,syncLabel('请选择更少的记录。','Select fewer entries.'));
   }
 }
 pane.append(el('small','syncTarget',target),detail);
 if(automatic)pane.append(syncHint('确认后只自动同步今后新增的记录。未勾选的记录和版本差异会留待手动核对。',
   'After confirmation only future additions sync automatically. Unchecked entries and conflicts stay for manual review.'));
 if(setup)pane.append(syncHint('本机将加密保存连接信息。解锁收藏夹后恢复，关闭开关即可清除。','This device will store the encrypted connection. Unlocking Saved resumes sync. Turn off to remove it.'));
 if(!writable&&uploads.length+conflicts.length)pane.append(el('small','muted',syncError(Error('readonly'))));
 if(downloads.length)pane.append(syncSelection(syncLabel('接收云端新增','Receive from cloud'),'syncReceive',downloads,receive,update));
 if(uploads.length&&writable)pane.append(syncSelection(syncLabel('上传本机新增','Send to cloud'),'syncSend',uploads,send,update));
 if(conflicts.length)pane.append(syncConflicts(conflicts,choices,writable,update));
 if(changed){
   if(!automatic)pane.append(syncHint('仅同步所选收藏（含时光信）、心情和日历补记，不含草稿和回收站。删除不同步，已彻底删除的记录可能再次出现。','Only selected entries, including time letters, moods and calendar notes, sync. Drafts and trash stay local. Deletions do not sync, so removed entries may return.'));
   pane.append(status);
   update();
 }else{
   if(automatic)update();
   pane.append(el('p','syncSummary',!snapshot.exists
     ?syncLabel('确认后会创建空的加密文件，第一条新记录将在保存后同步。','Confirm to create an empty encrypted file. Your first new entry will sync after saving.')
     :syncLabel('暂无需要同步的改动','No changes to sync')));
 }
 modal(syncLabel('核对同步内容','Review sync'),pane);
 bottom(cancel,...(changed||automatic?[confirm]:[]));
}
