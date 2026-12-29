function reviewImport(records){
 const plan=collection.merge(records),{count,duplicates,conflicts}=plan;
 if(!count&&!conflicts.length){dismiss();toast(tr('没有新的收藏需要导入'));return}
 const choices=conflicts.map(()=>'local');
 const summary=el('p','',english
   ?'New: '+count+' · Already saved: '+duplicates+' · Possible edits: '+conflicts.length
   :'新增 '+count+' 条 · 已存在 '+duplicates+' 条 · 待核对 '+conflicts.length+' 条');
 const status=el('small','muted');status.role='status';
 const confirm=button('',async()=>{
   confirm.disabled=true;
   dismiss();
   try{
     const result=await plan.commit(choices);
     toast(result.count||result.replaced?tr('已合并收藏'):(english?'Kept local entries':'已保留本机记录'));
   }catch(error){
     toast(collectionError(error,tr('未导入，原收藏保持不变')));
   }
 },'primary');
 function update(){
   try{
     const {items,count:added,replaced}=plan.resolve(choices);
     status.textContent=(english?'Add '+added+' · Replace '+replaced:'将新增 '+added+' 条，替换 '+replaced+' 条')+
       ' · '+capacityText(items);
     confirm.textContent=replaced?(english?'Merge and replace '+replaced:'合并并替换 '+replaced+' 条')
       :added?tr('合并收藏'):(english?'Keep local':'保留本机');
     confirm.disabled=false;
   }catch(error){
     status.textContent=collectionError(error,tr('未导入，原收藏保持不变'));
     confirm.textContent=tr('合并收藏');confirm.disabled=true;
   }
 }
 const panels=[];
 if(autoStored)panels.push(syncHint('自动同步已开启，新导入的记录也可能上传。若只想保存在本机，请先在设置里关闭自动同步。',
   'Auto-sync is on. Imported additions may also upload. To keep them local, turn off auto-sync first.'));
 if(conflicts.length){
   let index=0;
   const versions=el('div','moodVersions'),nav=el('div','between reviewNav'),position=el('strong');
   position.setAttribute('aria-live','polite');
   const previous=button(english?'Previous':'上一条',()=>{index--;show()});
   const next=button(english?'Next':'下一条',()=>{index++;show()});
   nav.append(previous,position,next);nav.hidden=conflicts.length===1;
   const label=el('label','libraryRow moodChoice',english?'Possible edit':'可能是同一条心情');
   const select=el('select');select.id='moodVersion';label.append(select);
   select.onchange=()=>{choices[index]=select.value;explain();update()};
   const hint=el('small','muted');
   hint.id='versionHelp';select.setAttribute('aria-describedby',hint.id);
   function explain(){
     if(!conflicts[index].replaceable){
       hint.textContent=english?'Several versions match. Keep local entries or add this copy separately.':'同一时间已有多个版本，可以保留本机或另存备份。';
     }else if(choices[index]==='backup'){
       hint.textContent=english?'This replaces the check-in and tags. Pin and archive settings stay local.':'将替换这条心情的内容和标签，保留本机置顶和归档状态。';
     }else if(choices[index]==='both'){
       hint.textContent=english?'Both versions will count in the calendar.':'两个版本都会计入心情日历。';
     }else{
       hint.textContent=english?'Same date and creation time, different text. Local entries are kept unless you choose otherwise.':'日期和创建时间相同，内容不同。未改选的记录会保留本机版本。';
     }
   }
   const describe=r=>entryText(r)+(r.tag?'\n# '+r.tag:'');
   function show(){
     const {local,backup,replaceable}=conflicts[index];
     previous.disabled=index===0;next.disabled=index===conflicts.length-1;
     position.textContent=(index+1)+' / '+conflicts.length;
     versions.replaceChildren(el('strong','',english?'On this device':'本机记录'),
       el('div','copy',local.map(describe).join('\n\n')),el('strong','',english?'In the backup':'备份记录'),
       el('div','copy',describe(backup)));
     select.replaceChildren(new Option(english?'Keep local':'保留本机','local'));
     if(replaceable)select.add(new Option(english?'Use backup':'使用备份','backup'));
     const both=replaceable?(english?'Keep both':'两条都留'):(english?'Add a copy':'另存备份');
     select.add(new Option(both,'both'));select.value=choices[index];explain();
   }
   show();panels.push(nav,label,hint,versions);
 }
 update();
 modal(conflicts.length?(english?'Review check-ins':'核对心情记录'):tr('合并 ')+count+tr(' 条新收藏？'),summary,...panels,status);
 bottom(button(tr('取消'),dismiss),confirm);
}

// Both sources have passed checked(), which normalizes optional fields and key
// order. Compare the whole multiset, including tags and pin/archive state.
function matchesBackup(live,local){
 if(live.length!==local.length)return false;
 const sorted=items=>items.map(row=>JSON.stringify(row)).sort();
 const other=sorted(local);
 return sorted(live).every((value,i)=>value===other[i]);
}
function showBackupCheck(records){
 const live=records.filter(row=>!row.expires),days=live.map(entryDay).sort();
 const summary=el('div','copy');summary.id='backupSummary';
 summary.append(el('strong','',capacityText(live)));
 if(days.length){
   const last=days[days.length-1],range=days[0]===last?days[0]:days[0]+' – '+last;
   summary.append(el('p','',(english?'Entry dates · ':'记录日期 · ')+range));
 }
 let comparison=english?'Saved is locked. Only the selected file was checked.':'收藏夹未解锁，只验证了所选文件。';
 if(shelf){
   const same=matchesBackup(live,collection.read().filter(row=>!row.expires));
   comparison=same?(english?'Matches the open collection.':'和当前打开的收藏一致。')
     :(english?'Differs from the open collection.':'和当前打开的收藏有差异。');
 }
 const help=english?'No entries were imported. Trash, drafts and unsaved messages are excluded. This check does not change your backup reminder.'
   :'没有导入任何记录。回收站、草稿和未收藏的对话不计入核对，备份提醒时间不变。';
 modal(english?'Backup is readable':'备份可以读取',summary,comparison,el('small','muted',help));
 const done=button(english?'Done':'完成',dismiss,'primary');
 bottom(done);done.focus({preventScroll:true});
}

function backupDialog(mode){
 if(!globalThis.crypto?.subtle)return toast(tr('当前浏览器不支持本地加密，请在新版浏览器中打开'));
 const reading=mode!=='export',verify=mode==='verify';
 const field=placeholder=>{
   const e=el('input');e.placeholder=placeholder;e.setAttribute('aria-label',placeholder);
   e.type='password';e.autocomplete='new-password';e.maxLength=256;return e
 };
 const password=field(tr('备份口令，至少 10 个字符')),again=field(tr('再输入一次口令'));
 const file=el('input');file.type='file';file.accept='.liudeng,application/octet-stream';file.setAttribute('aria-label',tr('选择留灯备份'));
 const hint=el('p','muted');hint.setAttribute('role','alert');
 const checkLabel=english?'Verify backup':'验证备份';
 if(verify)modal(checkLabel,english?'Check a file on this device without importing it. You will see the entry count and date range, never the text.':'在本机检查文件能否读取。只显示数量、日期范围等概要，不显示正文，也不导入。',file,password,hint);
 else if(reading)modal(tr('导入留灯备份'),tr('选择由留灯导出的文件。解密后先显示数量，经你确认才合并。'),file,password,hint);
 else modal(tr('加密备份收藏'),phraseHost?phraseText('导出收藏和心情，不含回收站、草稿和未收藏的对话。请单独保管备份口令，留灯无法找回。','Exports Saved and moods. Trash, drafts and unsaved chats stay out. Keep your backup passphrase separately. Liudeng cannot recover it.'):tr('导出全部收藏，包含心情记录，不含回收站、草稿和未收藏的对话。请选择独立的长口令。留灯不保存口令，忘记后无法代为恢复。'),password,again,hint);
 const go=button(verify?checkLabel:reading?tr('读取备份'):tr('导出加密文件'),async(value,cached,ticket)=>{
   if(!cached&&(!value||(!reading&&(!value.trim()||Array.from(value).length<10))))return hint.textContent=tr('请输入完整的备份口令。');
   if(!reading&&value!==again.value)return hint.textContent=tr('两次输入的口令不同。');
   if(reading&&(!file.files[0]||file.files[0].size>2700000))return hint.textContent=tr('请选择有效的留灯备份。');
   go.disabled=file.disabled=password.disabled=again.disabled=true;
   hint.textContent=reading?tr('正在本机解密…'):tr('正在本机加密…');
   const active=()=>$('modal').open && go.isConnected && !veil.open;
   try{
     if(reading){
       const contents=await file.files[0].text();
       if(!active())return;
       const {items:records,salt}=await readSealed(contents,value,{cached});
       if(ticket&&active())await rememberPhrase(ticket,salt);
       if(!active())return;
       password.value='';
       if(verify)showBackupCheck(records);
       else reviewImport(records);
     } else {
       const data=await seal(collection.read().filter(r=>!r.expires),value);
       if(active()){
         const status=await downloadBackup(data);
         if(ticket&&status==='saved'&&active())await rememberPhrase(ticket,sealedParts(data).salt);
         if(status==='saved'||status==='pending'){
           lastRequested=Date.now();
           if(status==='saved'&&!ios)lastSaved=lastRequested;
           storeBackupOptions();
           if(current==='preferences')renderSettings();
         }
         if(active()){dismiss();toast(status==='saved'&&!ios?tr('备份已保存'):status==='cancel'?tr('已取消导出'):tr('已请求保存，请检查下载位置'))}
       }
     }
   }catch{
     if(!active())return;
     password.value=again.value='';
     hint.textContent=verify?(english?'Could not verify. Check the passphrase and file.':'验证失败，请检查备份口令和文件。')
       :reading?tr('未导入。请检查口令、文件和本机容量。'):tr('导出失败。请检查浏览器是否允许本地存储和下载。');
   }finally{go.disabled=file.disabled=password.disabled=again.disabled=false}
 },'primary');
 bindPhrase('backup',password,go,reading?async()=>{
   const f=file.files[0];
   if(!f||f.size>2700000)return null;
   try{return sealedParts(await f.text()).salt}catch{return null}
 }:null,!verify);
 for(const input of [password,again])input.onkeydown=event=>{
   if(event.key!=='Enter'||event.isComposing||event.repeat)return;
   event.preventDefault();
   if(!reading&&input===password)again.focus();else go.click();
 };
 bottom(button(tr('取消'),dismiss),go);
}
click('backup',()=>backupDialog('export'));click('import',()=>backupDialog('import'));

// Store only the timeout, reminder interval and local export timestamps.
const backupPrefKey='liudeng.backup.options.1.'+document.documentElement.dataset.host;
let lockMinutes=15,remindDays=0,lastSaved=0,lastRequested=0;
try{
 const raw=macHost?window.ldBackupOptions:localStorage.getItem(backupPrefKey);
 if(/^(1|5|15|30|60)\|(0|7|30)\|\d{1,13}\|\d{1,13}$/.test(raw))
   [lockMinutes,remindDays,lastSaved,lastRequested]=raw.split('|').map(Number);
}catch{}
async function storeBackupOptions(){
 const box=[lockMinutes,remindDays,lastSaved,lastRequested].join('|');
 try{
   if(macHost)await window.webkit.messageHandlers.ldShelf.postMessage({action:'backupOptions',box});
   else localStorage.setItem(backupPrefKey,box);
 }catch{toast(english?'Preferences apply to this window only.':'选项仅在当前窗口生效。')}
}
function backupDue(){
 return remindDays>0&&Date.now()-lastSaved>=remindDays*86400000;
}
function backupCenter(){
 const line=(id,title,values,value,onchange)=>{
   const row=el('label','libraryRow',title),select=el('select');select.id=id;
   for(const v of values)select.add(new Option(v?String(v)+(id==='lockDelay'?(english?' min':' 分钟'):(english?' days':' 天')):(english?'Off':'关闭'),String(v)));
   select.value=String(value);
   select.onchange=()=>{onchange(Number(select.value));storeBackupOptions();renderSettings()};
   row.append(select);return row;
 };
 const status=el('p','preferenceHint',lastSaved?(english?'Last confirmed backup · ':'上次确认备份 · ')+localDay(lastSaved):(english?'No confirmed backup yet':'尚未确认过备份'));
 const card=settingsCard('down',english?'Data & backups':'数据与备份',status);
 if(lastRequested>lastSaved){
   card.append(el('small','',(english?'Export requested · ':'已请求导出 · ')+localDay(lastRequested)),
     button(english?'I verified the exported file':'我已核实导出文件',()=>{
       lastSaved=lastRequested;storeBackupOptions();renderSettings();
     }));
 }
 const controls=el('div','libraryRow');
 if(shelf){
   const items=collection.read();
   card.append(el('p','preferenceHint',capacityText(items)));
   if(backupDue())card.append(el('p','preferenceHint',english?'Time for a local backup.':'可以备份一次本机收藏了。'));
   const save=button(tr('加密备份'),()=>backupDialog('export'),'secondary');
   save.disabled=!items.some(r=>!r.expires);
   controls.append(save,button(tr('导入备份'),()=>backupDialog('import')));
 }else controls.append(button(tr('打开收藏夹'),()=>unlockShelf(()=>renderSettings()),'secondary'));
 const verify=button(english?'Verify backup':'验证备份',()=>backupDialog('verify'));verify.id='verifyBackup';
 controls.append(verify);card.append(controls);
 card.append(syncRow());
 card.append(line('reminderDays',english?'Local reminder':'本机备份提醒',[0,7,30],remindDays,v=>remindDays=v),
   line('lockDelay',english?'Lock after inactivity':'闲置后锁定',[1,5,15,30,60],lockMinutes,v=>{lockMinutes=v;resetIdleLock()}));
 return card;
}
