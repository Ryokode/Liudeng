function backupDialog(importing){
 if(!globalThis.crypto?.subtle)return toast(tr('当前浏览器不支持本地加密，请在新版浏览器中打开'));
 const field=placeholder=>{
   const e=el('input');e.placeholder=placeholder;e.setAttribute('aria-label',placeholder);
   e.type='password';e.autocomplete='new-password';e.maxLength=256;return e
 };
 const password=field(tr('备份口令，至少 10 个字符')),again=field(tr('再输入一次口令'));
 const file=el('input');file.type='file';file.accept='.liudeng,application/octet-stream';file.setAttribute('aria-label',tr('选择留灯备份'));
 const hint=el('p','muted');hint.setAttribute('role','alert');
 if(importing)modal(tr('导入留灯备份'),tr('选择由留灯导出的文件。解密后先显示数量，经你确认才合并。'),file,password,hint);
 else modal(tr('加密备份收藏'),tr('导出全部收藏，包含心情记录，不含回收站、草稿和未收藏的对话。请选择独立的长口令。留灯不保存口令，忘记后无法代为恢复。'),password,again,hint);
 const go=button(importing?tr('读取备份'):tr('导出加密文件'),async()=>{
   if(!password.value||(!importing&&password.value.length<10))return hint.textContent=tr('请输入完整的备份口令。');
   if(!importing&&password.value!==again.value)return hint.textContent=tr('两次输入的口令不同。');
   if(importing&&(!file.files[0]||file.files[0].size>2700000))return hint.textContent=tr('请选择有效的留灯备份。');
   go.disabled=true;hint.textContent=importing?tr('正在本机解密…'):tr('正在本机加密…');
   const active=()=>$('modal').open && go.isConnected;
   try{
     if(importing){
       const records=await unseal(await file.files[0].text(),password.value);
       if(!active())return;
       const join=()=>collection.merge(records.filter(r=>!r.expires));
       let preview;
       try{preview=join()}catch{
         hint.textContent=english?'Not enough collection capacity. No changes made.':'合并后超出容量，未修改原收藏。';return;
       }
       const count=preview.count,duplicates=records.filter(r=>!r.expires).length-count;
       const summary=(english?'Skipped duplicates: ':'跳过重复项：')+duplicates+' · '+preview.items.length+' / '+countMax+' · '+Math.ceil(encoder.encode(JSON.stringify(preview.items)).length/1000)+' / 1800 KB';
       if(!count){dismiss();toast(tr('没有新的收藏需要导入'));return}
       confirmAction(tr('合并 ')+count+tr(' 条新收藏？'),summary,tr('合并收藏'),async()=>{
         try{await collection.save(join().items);toast(tr('已合并收藏'))}
         catch{toast(tr('未导入，原收藏保持不变'))}
       });
     } else {
       const data=await seal(collection.read().filter(r=>!r.expires),password.value);
       if(active()){
         const status=await downloadBackup(data);
         if(status==='saved'||status==='pending'){
           lastRequested=Date.now();
           if(status==='saved'&&!ios)lastSaved=lastRequested;
           storeBackupOptions();
           if(current==='preferences')renderSettings();
         }
         if(active()){dismiss();toast(status==='saved'&&!ios?tr('备份已保存'):status==='cancel'?tr('已取消导出'):tr('已请求保存，请检查下载位置'))}
       }
     }
   }catch{hint.textContent=importing?tr('未导入。请检查口令、文件和本机容量。'):tr('导出失败。请检查浏览器是否允许本地存储和下载。')}
   finally{go.disabled=false}
 },'primary');
 bottom(button(tr('取消'),dismiss),go);
}
click('backup',()=>backupDialog(false));click('import',()=>backupDialog(true));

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
 if(shelf){
   const items=collection.read(),bytes=encoder.encode(JSON.stringify(items)).length;
   card.append(el('p','preferenceHint',items.length+' / '+countMax+' · '+Math.ceil(bytes/1000)+' / 1800 KB'));
   if(backupDue())card.append(el('p','preferenceHint',english?'Time for a local backup.':'可以备份一次本机收藏了。'));
   const controls=el('div','libraryRow'),save=button(tr('加密备份'),()=>backupDialog(false),'secondary');
   save.disabled=!items.some(r=>!r.expires);
   controls.append(save,button(tr('导入备份'),()=>backupDialog(true)));
   card.append(controls);
 }else card.append(button(tr('打开收藏夹'),()=>unlockShelf(()=>renderSettings()),'secondary'));
 card.append(line('reminderDays',english?'Local reminder':'本机备份提醒',[0,7,30],remindDays,v=>remindDays=v),
   line('lockDelay',english?'Lock after inactivity':'闲置后锁定',[1,5,15,30,60],lockMinutes,v=>{lockMinutes=v;resetIdleLock()}));
 return card;
}
