// Only confirmed selections enter storage. No messages, drafts or searches are saved automatically.
const keyName='Liudeng.keeps.1',sizeMax=1800000,countMax=400,encoder=new TextEncoder();
function checked(a){
 if(!Array.isArray(a)||a.length>countMax)throw Error('length');
 for(const v of a){
   if(!v||typeof v!=='object'||typeof v.text!=='string'||!v.text.trim()||v.text.length>9100||
      typeof v.kind!=='string'||v.kind.length>32||!Number.isSafeInteger(v.time)||v.time<0||v.time>9000000000000)throw Error('invalid');
 }
 const clean=a.map(({text,kind,time,tag,addr})=>{
   const row={text,kind,time};
   if(tag!==undefined){
     if(typeof tag!=='string'||tag.length>32)throw Error('tag');
     if(tag.trim())row.tag=tag.trim();
   }
   if(kind==='未寄信'&&Number.isInteger(addr)&&addr>=0&&addr<=64)row.addr=addr;
   return row;
 });
 if(encoder.encode(JSON.stringify(clean)).length>sizeMax)throw Error('capacity');
 return clean;
}
function readKept(){
 if(native){
    if(!shelf)throw Error('locked');
    return checked(shelf.items);
 }
 const raw=localStorage.getItem(keyName);
 return raw===null?[]:checked(JSON.parse(raw));
}
async function saveKept(a){
 const val=checked(a);
 if(native)await persistShelf(val);
 else if(val.length)localStorage.setItem(keyName,JSON.stringify(val));
 else localStorage.removeItem(keyName);
 renderKeeps();
}
function same(a,b){return a.text===b.text&&a.kind===b.kind}
function keep(item){
 if(native&&!shelf)return unlockShelf(()=>keep(item));
 const details=native?tr('只把选中的这段文字放进本机的加密收藏。其他内容不保存。'):tr('只收藏选中的这一段。它会以明文保存在此浏览器的本机存储中，其他能打开这个用户资料的人也可能看到。清理浏览数据或移动文件可能使它无法读取。');
 confirmAction(native?tr('加入加密收藏？'):tr('留在这台设备的收藏夹？'),details,tr('确认收藏'),async()=>{
   try{
     const items=readKept();
     if(items.some(x=>same(x,item))){renderKeeps();return toast(tr('已经收藏了这一段'))}
     items.unshift({...item,time:Date.now()});await saveKept(items);toast(tr('已收藏这一段'));
   }catch{toast(tr('未保存。请检查本机存储权限或剩余空间'))}
 });
}
function renderKeeps(){
 const list=$('list');list.replaceChildren();
 const locked=native&&!shelf;
 $('filters').hidden=$('searchBox').hidden=$('archiveActions').hidden=locked;
 $('lockShelf').hidden=!native||locked;
 if(locked){
   const card=el('div','blank');
   card.append(el('h3','',tr('本机加密收藏')),el('p','muted',tr('用口令打开，退出应用后会自动锁上。')),button(tr('打开收藏夹'),()=>unlockShelf(),'primary'));
   list.append(card);
   $('archiveHint').textContent=windows?tr('保存在当前浏览器 · 移动文件前请备份'):android?tr('本机加密 · 卸载前请导出备份'):tr('收藏保存在这台 Mac 上 · 不自动同步');
   for(const {save} of log){
     save.textContent=tr('收藏');save.disabled=false;save.classList.remove('saved');
   }
   return;
 }
 let items=[];
 try{items=readKept()}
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
 $('archiveHint').textContent=items.length+(native?tr(' 条 · 本机加密存放，退出后锁上'):tr(' 条 · 仅本机明文存放，备份文件单独加密'));
 const query=$('query').value.trim().toLowerCase();
 const category=$('kindFilter').value,daySelected=$('dayFilter').value;
 const filtered=items.filter(r=>
    (r.text+' '+tr(r.kind)+' '+(r.tag||'')).toLowerCase().includes(query)
    &&(!category||category===r.kind)&&(!daySelected||localDay(r.time)===daySelected));
 for(const record of filtered){
   const row=el('article','kept'),meta=el('div','between'),tools=el('div','tools');
   const day=new Date(record.time).toLocaleDateString(english?'en':'zh-CN');
   meta.append(el('span','tiny',tr(record.kind)+' · '+day));
   if(record.tag)meta.append(el('span','tag',record.tag));
   tools.append(button(tr('复制'),()=>copyText(record.text)),button(record.tag?tr('改标签'):tr('加标签'),()=>tagKept(record),'textBtn tagNote'));
   if(record.kind==='未寄信')tools.append(button(tr('继续写'),()=>continueLetter(record),'textBtn resumeLetter'));
   tools.append(button(tr('移除'),()=>{
     confirmAction(tr('从收藏中移除？'),tr('只移除这一条。30 秒内可撤销最近一次移除，锁定或退出后失效，已经导出的备份不受影响。'),tr('移除这条'),async()=>{
        try{await saveKept(readKept().filter(a=>!(same(a,record)&&a.time===record.time)));offerUndo(record);toast(tr('已移除，30 秒内可撤销'))}
        catch{toast(tr('未能移除。原记录保留'))}
     },true);
   },'textBtn deleteNote'));
   row.append(meta,el('div','body',record.text),tools);list.append(row);
 }
 if(!list.children.length)list.append(el('p','blank',(query||category||daySelected)?tr('没有符合条件的收藏。'):tr('遇到想留下的文字，点旁边的「收藏」就好。')));
}
function localDay(epoch){
 const d=new Date(epoch);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function tagKept(r){
 const field=el('input');field.type='text';field.maxLength=32;field.autocomplete='off';field.spellcheck=false;
 field.setAttribute('aria-label',tr('给这条收藏加标签'));field.placeholder=tr('比如  散步、想记得的话');field.value=r.tag||'';
 modal(tr('给这一条加个标签'),tr('标签会和这条收藏一起保存在本机、随备份导出。留空就能移除标签。'),field);
 const save=button(tr('保存标签'),async()=>{
    save.disabled=true;
    try{
     const a=readKept(),target=a.find(x=>x.time===r.time&&same(x,r));
     if(!target)throw Error('moved');
     const text=field.value.trim();
     if(text)target.tag=text;else delete target.tag;
     await saveKept(a);if(save.isConnected)dismiss();toast(text?tr('已保存标签'):tr('已移除标签'));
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
addEventListener('storage',e=>{if(e.key===keyName||!e.key)renderKeeps()});
const format='liudeng-1';
function to64(bytes){
 let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)
}
function from64(s){
 if(typeof s!=='string'||s.length>2600000)throw Error('invalid');
 return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
}
async function backupKey(password,salt){
 const seed=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},seed,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(records,password){
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const key=await backupKey(password,salt);
 return sealWithKey(records,key,salt);
}
async function sealWithKey(records,key,salt){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(checked(records))));
 return JSON.stringify({format,salt:to64(salt),iv:to64(iv),data:to64(new Uint8Array(data))});
}
async function unseal(str,password){
 return (await readSealed(str,password)).items;
}
async function readSealed(str,password){
 if(str.length>2700000)throw Error('large');
 const obj=JSON.parse(str);
 if(obj.format!==format)throw Error('format');
 const salt=from64(obj.salt),iv=from64(obj.iv),data=from64(obj.data);
 if(iv.length!==12||salt.length!==16||data.length>sizeMax+16)throw Error('invalid');
 const key=await backupKey(password,salt);
 const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,data);
 const items=checked(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear)));
 return {items,key,salt};
}
async function downloadBackup(data){
 if(android)return new Promise((resolve,reject)=>{
   window.roomSaved=status=>{
     delete window.roomSaved;
     if(status==='failed')reject(Error('export'));else resolve(status);
   };
   RoomHost.save(data);
 });
 if(macHost)return nativeRequest('export',data);
 const url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}));
 const link=el('a');link.href=url;link.download=tr('留灯-')+new Date().toISOString().slice(0,10)+'.liudeng';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return 'pending';
}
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
 else modal(tr('加密备份收藏'),tr('只导出收藏，草稿和对话不在其中。请选择独立的长口令。留灯不保存口令，忘记后无法代为恢复。'),password,again,hint);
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
       const join=()=>{
         const base=readKept(),old=base.length;
         for(const r of records)if(!base.some(x=>same(x,r)))base.push(r);
         return {count:base.length-old,items:checked(base.sort((a,b)=>b.time-a.time))};
       };
       const count=join().count;
       if(!count){dismiss();toast(tr('没有新的收藏需要导入'));return}
       confirmAction(tr('合并 ')+count+tr(' 条新收藏？'),tr('相同的收藏会跳过，现有内容会保留。')+(native?tr('导入后加入本机加密收藏。'):tr('导入后以明文存放在本机。')),tr('合并收藏'),async()=>{
         try{await saveKept(join().items);toast(tr('已合并收藏'))}
         catch{toast(tr('未导入，原收藏保持不变'))}
       });
     } else {
       const data=await seal(readKept(),password.value);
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
