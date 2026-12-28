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
       const count=join().count;
       if(!count){dismiss();toast(tr('没有新的收藏需要导入'));return}
       confirmAction(tr('合并 ')+count+tr(' 条新收藏？'),tr('相同的收藏会跳过，现有内容会保留。')+tr('导入后加入本机加密收藏。'),tr('合并收藏'),async()=>{
         try{await collection.save(join().items);toast(tr('已合并收藏'))}
         catch{toast(tr('未导入，原收藏保持不变'))}
       });
     } else {
       const data=await seal(collection.read().filter(r=>!r.expires),password.value);
       if(active()){
         const status=await downloadBackup(data);
         if(active()){dismiss();toast(status==='saved'?tr('备份已保存'):status==='cancel'?tr('已取消导出'):tr('已请求保存，请检查下载位置'))}
       }
     }
   }catch{hint.textContent=importing?tr('未导入。请检查口令、文件和本机容量。'):tr('导出失败。请检查浏览器是否允许本地存储和下载。')}
   finally{go.disabled=false}
 },'primary');
 bottom(button(tr('取消'),dismiss),go);
}
click('backup',()=>backupDialog(false));click('import',()=>backupDialog(true));
