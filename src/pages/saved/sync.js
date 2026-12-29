// Manual connections expire on lock. Only the explicit automatic setup can
// save a local, encrypted profile. Both flows share the same preview.
let activeCloud=null,knownCloud=null;
const nutstoreDAV='https://dav.jianguoyun.com/dav/';
const syncLabel=(zh,en)=>english?en:zh;
function syncHint(zh,en){return el('small','muted',syncLabel(zh,en))}
function forgetCloud(){
 stopAuto();autoLoading=false;knownCloud=null;
 if(activeCloud)dismiss();
}
function pauseCloud(){
 cancelPhrase();
 autoSession?.queue.pause();
 if(activeCloud?.connected)dismiss();
 else if($('davPassword'))$('davPassword').value='';
}
window.addEventListener('pagehide',forgetCloud);
function syncRow(){
 const group=el('div','syncRow'),header=el('div','libraryRow');
 const open=button(syncLabel('云同步','Cloud sync'),()=>{
   if(autoClearing||autoLoading)return;
   if(!shelf)return unlockShelf(openCloud);
   openCloud();
 },'secondary');
 open.id='cloudSync';open.prepend(glyph('cloud'));header.append(open);
 if(knownCloud){
   const end=button(syncLabel('断开连接','Disconnect'),()=>{
     if(autoStored)return turnOffAuto();
     forgetCloud();renderSettings();
   });
   end.id='cloudForget';header.append(end);
 }
 const toggle=setting(syncLabel('自动同步','Auto-sync'),autoStored,chooseAuto,'autoSync');
 const box=toggle.querySelector('input');
 box.disabled=autoLoading||autoClearing;box.setAttribute('aria-describedby','autoStatus');
 const note=el('p','preferenceHint',autoDescription());note.id='autoStatus';note.role='status';
 group.append(header,toggle,note);return group;
}
function syncError(error){
 const errors={
   login:['请填写账号和应用密码。账号不能含冒号。','Enter an account without a colon and an app password.'],
   address:['请填写可信的 HTTPS 文件夹地址，不要加入密码、参数或片段。','Use a trusted HTTPS folder URL without credentials, query or fragment.'],
   denied:['登录失败或无权限。请检查账号、应用密码和文件夹权限。','Check your account, app password and folder permissions.'],
   redirect:['为了保护应用密码，已停止跳转。请填写最终的 HTTPS 地址。','Redirect blocked. Enter the final HTTPS address.'],
   remoteChanged:['其他设备可能改过云端文件。请重新连接，核对最新内容。','The cloud file changed. Reconnect to review the latest copy.'],
   cloudFormat:['无法识别此同步文件，未覆盖。请检查地址或应用版本。','Unrecognized sync file. Check the folder and app version.'],
   readonly:['网盘未提供强 ETag，本次只能接收云端记录。','The server did not return a strong ETag. Receive only.'],
   autoReadonly:['网盘未提供强 ETag，无法开启自动同步。仍可以手动接收。','The server lacks a strong ETag. You can still receive manually.'],
   review:['上次核对未完成。','The last review did not finish.'],
   folder:['请先在网盘创建文件夹，再填写它的 WebDAV 地址。','Create a folder on the server first and enter its WebDAV URL.'],
   rate:['请求过于频繁，请稍后重试。','Too many requests. Try again later.'],
   quota:['网盘空间不足。','Cloud storage is full.'],
   oversize:['云端文件过大，已停止读取。','The cloud file exceeds the size limit.'],
   timeout:['连接超时，请检查网络后重试。','The connection timed out. Check your network.'],
   missing:['未找到原同步文件，未自动重建。','The original sync file is missing. It was not recreated.'],
   profile:['无法保存本机的加密连接。请检查存储权限和空间。','Cannot save the encrypted connection. Check storage permissions and space.'],
   localSave:['本机保存失败，请检查存储权限和空间。','Local save failed. Check storage permissions and space.'],
   writeUnknown:['无法核实云端写入结果。请重新连接并检查云端版本。','Cloud write could not be verified. Reconnect to check the file.'],
   partial:['云端写入已核实，本机未完成保存。请重新解锁后再同步。','Cloud write verified, but local save failed. Unlock again to sync.']
 };
 if(Object.hasOwn(errors,error?.message))return syncLabel(...errors[error.message]);
 return collectionError(error,syncLabel('无法连接。请检查 HTTPS 地址、网络和服务权限。','Cannot connect. Check the HTTPS address, network and permissions.'));
}
function openCloud(setup=false){
 if(!shelf||shelfBusy||activeCloud||veil.open)return;
 if(autoStored&&!autoSession)return toast(syncLabel('请先关闭自动同步，清除原连接后再设置。','Turn off auto-sync to clear the old connection first.'));
 if(setup&&autoStored)return;
 autoSession?.queue.pause();
 const owner=shelf,task=new AbortController(),{signal}=task;
 const run=activeCloud={connected:false};
 let config,client,prepared,phraseTicket=null,keep=false;
 const live=()=>activeCloud===run&&!signal.aborted&&shelf===owner&&$('modal').open&&!veil.open;
 const guard=()=>{
   if(!live()||shelfBusy||Date.now()>=idleDeadline)throw Error('relocked');
 };
 onDismiss=()=>{
   if(phraseTicket)phraseTicket.value='';
   phraseTicket=null;activeCloud=null;task.abort();
 };
 const cancel=()=>button(tr('取消'),dismiss);
 function outcome(title,message){
   if(!live())return;
   dismiss();
   if(current==='preferences')renderSettings();
   modal(title,el('p','syncOutcome',message));bottom(button(syncLabel('完成','Done'),dismiss,'primary'));
 }
 function connectForm(){
   const pane=el('div','syncPane'),hint=el('small','muted');hint.role='alert';hint.id='syncStatus';
   const input=(id,zh,en,type,limit)=>{
     const name=syncLabel(zh,en),control=field(name,type);
     control.id=id;control.maxLength=limit;control.autocomplete='off';
     const label=el('label','syncField',name);label.append(control);pane.append(label);return control;
   };
   const providers=choiceGroup('WebDAV',[
     ['nutstore',syncLabel('坚果云','Nutstore')],['other',syncLabel('其他 WebDAV','Other WebDAV')]
   ],'nutstore',provider=>{
     url.value=provider==='nutstore'?nutstoreDAV:'';
     url.readOnly=provider==='nutstore';account.value=secret.value=hint.textContent='';
     help.hidden=provider!=='nutstore';
     (url.readOnly?account:url).focus();
   });
   pane.append(providers);
   const url=input('davURL','已有文件夹的 HTTPS 地址','Existing HTTPS folder URL','url',2048);
   url.placeholder='https://example.com/dav/';
   url.value=nutstoreDAV;url.readOnly=true;
   url.oninput=()=>{secret.value=''};
   const account=input('davAccount','WebDAV 账号','WebDAV account','text',256);
   const secret=input('davPassword','应用密码','App password','password',512);
   account.placeholder=syncLabel('邮箱或用户名','Email or username');
   secret.placeholder=syncLabel('使用网盘生成的应用密码','Generated by your provider');
   const help=syncHint('在坚果云「账户信息 → 安全选项」中生成应用密码。指定子文件夹可选「其他 WebDAV」。',
     'Generate an app password under Nutstore account security. Use Other WebDAV for a subfolder.');
   const remember=setting(syncLabel('本次解锁期间记住连接','Keep connected until Saved locks'),false,v=>keep=v,'davRemember');
   pane.append(help);
   if(!setup)pane.append(remember);
   pane.append(syncHint('账号和应用密码只发给所选网盘。先读取一个加密文件，核对后再同步。','Only your cloud service receives the login. Read one encrypted file and review before syncing.'));
   if(windows||ios)pane.append(syncHint('此版本要求服务器开放跨域访问。坚果云建议在 Mac 或安卓端连接。','This version requires server support for CORS. Use Mac or Android for Nutstore.'));
   pane.append(hint);
   const go=button(syncLabel('连接并读取','Connect & read'),async()=>{
     if(!live()||go.disabled)return;
     try{config=webDAVConfig(url.value,account.value,secret.value)}
     catch(error){hint.textContent=syncError(error);return}
     secret.value='';go.disabled=true;
     await connect();
   },'primary');
   secret.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();go.click()}};
   modal(setup?syncLabel('设置自动同步','Set up auto-sync'):syncLabel('云同步','Cloud sync'),pane);bottom(cancel(),go);
 }
 async function connect(){
   run.connected=true;
   client=createDAVClient(config,davTransport,signal);
   modal(syncLabel('读取云端文件','Reading cloud file'),el('p','syncTarget',config.url),
     syncHint('本次读取不会上传本机记录。','Reading does not upload local entries.'));
   bottom(cancel());
   try{
     guard();
     // Manual review can reuse the saved login. A disconnect in another
     // window must invalidate it before even an authenticated GET.
     if(autoSession){
       if(await nativeRequest('autoCurrent')!=='current')throw Error('changed');
       guard();
     }
     const snapshot=await client.read();
     guard();
     if(autoSession&&!snapshot.exists)throw Error('missing');
     if(setup&&!snapshot.tag)throw Error('autoReadonly');
     if(!setup&&!snapshot.exists&&!collection.read().some(row=>!row.expires)){
       outcome(syncLabel('暂无可同步的记录','Nothing to sync'),syncLabel('未找到云端文件，本机也没有收藏。请核对目录或先收藏一条记录。','No cloud file or local entries. Check the folder or save an entry first.'));return;
     }
     if(knownCloud&&!setup&&snapshot.exists){
       try{
         const opened=await readSealed(snapshot.box,null,{strict:true,cached:knownCloud.keys});
         guard();review(snapshot,opened);return;
       }catch{if(!live())return;if(autoSession)throw Error('cloudFormat')}
     }
     if(knownCloud&&!setup){knownCloud=null;renderSettings()}
     unlock(snapshot);
   }catch(error){
     if(!live())return;
     if(autoSession&&error.message==='changed'){
       autoSession.queue.stop();autoSession.state='stopped';autoSession.reason='changed';
     }
     if(!autoSession&&!setup)knownCloud=null;
     outcome(syncLabel('读取未完成','Could not read cloud file'),syncError(error));
   }
 }
 function unlock(snapshot){
   const create=!snapshot.exists;
   const hint=el('small','muted');hint.role='alert';hint.id='syncStatus';
   const password=field(syncLabel('同步口令，至少 10 个字符','Sync passphrase, 10+ characters'),'password');
   const again=field(tr('再次输入口令'),'password');
   password.id='davKey';again.id='davAgain';password.maxLength=again.maxLength=256;
   const pane=el('div','syncPane');
   pane.append(el('small','syncTarget',config.url),el('p','',create
     ?syncLabel('此处还没有同步文件。请核对目录，确认同步后才会创建。','No sync file here. Check the folder. A file is created only after confirmation.')
     :syncLabel('输入另一台设备设置的同步口令，在本机解密。','Enter the sync passphrase from your other device to decrypt here.')),password);
   if(create)pane.append(again);
   pane.append(syncHint('同步口令不发给网盘，忘记后无法找回。请与应用密码、本机收藏口令分开设置。',
     'The sync passphrase stays on your device and cannot be recovered. Use one distinct from both your app password and local passphrase.'),hint);
   const go=button(syncLabel('预览同步','Preview sync'),async(value,cached,ticket)=>{
     if(!live()||go.disabled)return;
     if(!cached&&(!value.trim()||Array.from(value).length<10))return hint.textContent=syncLabel('同步口令至少需要 10 个字符。','Use at least 10 characters.');
     if(create&&value!==again.value)return hint.textContent=tr('两次口令不一致。');
     if(new TextDecoder().decode(from64(config.auth)).split(':').slice(1).join(':')===value)
       return hint.textContent=syncLabel('同步口令需与应用密码不同。','Use a different passphrase from the app password.');
     password.value=again.value='';go.disabled=password.disabled=again.disabled=true;
     hint.textContent=tr('正在本机处理…');
     try{
       let opened;
       if(setup){
         const salt=create?crypto.getRandomValues(new Uint8Array(16)):sealedParts(snapshot.box,true).salt;
         prepared=await prepareAuto(owner.key,config,value,salt,cached);
         opened=create?{items:[],...prepared.keys}:await readSealed(snapshot.box,null,{strict:true,cached:prepared.keys});
       }else if(create){
         const salt=crypto.getRandomValues(new Uint8Array(16));
         opened={items:[],salt,key:await backupKey(value,salt)};
       }else opened=await readSealed(snapshot.box,value,{strict:true,cached});
       guard();
       if(ticket){
         if(create)phraseTicket=ticket;
         else await rememberPhrase(ticket,opened.salt);
       }
       guard();review(snapshot,opened);
     }catch(error){
       if(!live())return;
       hint.textContent=error.message==='cloudFormat'?syncError(error):
         syncLabel('同步口令不匹配或云端文件已损坏，未更改任何记录。','Wrong passphrase or damaged cloud file. No entries changed.');
       go.disabled=password.disabled=again.disabled=false;password.focus();
     }
   },'primary');
   for(const f of [password,again])f.onkeydown=e=>{
     if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();if(create&&f===password)again.focus();else go.click()}
   };
   modal(create?syncLabel('设置同步口令','Create sync passphrase'):syncLabel('打开云端文件','Unlock cloud file'),pane);
   bindPhrase('sync',password,go,create?null:()=>sealedParts(snapshot.box,true).salt);
   bottom(cancel(),go);password.focus();
 }
 function review(snapshot,{items,key,salt}){
   const original=collection.read(),plan=planSync(original,items);
   const check=()=>{
     guard();
     const now=collection.read();
     if(now.length!==original.length||now.some((row,i)=>!sameSavedRow(row,original[i])))throw Error('changed');
   };
   const automatic=setup||!!autoSession;
   const remember=()=>{if(keep&&!automatic)knownCloud={config,keys:{key,salt}}};
   if(snapshot.exists&&keep&&!automatic){remember();renderSettings()}
   const apply=async result=>{
     if(!live())return;
     const upload=!!(result.outgoing||result.pushed||(setup&&!snapshot.exists));
     const receive=!!(result.incoming||result.pulled);
     if(!upload&&!receive&&!automatic)return;
     run.committing=true;
     // Keep the old queue stopped until the newly approved exclusions are
     // safely saved. A failed or cancelled confirmation must not race a poll.
     if(autoSession){
       autoSession.queue.stop();autoSession.state='stopped';autoSession.reason='review';
     }
     modal(syncLabel('正在同步','Syncing'),el('p','syncTarget',config.url),
       syncHint('正在核对两端的版本。中途离开时，已发送的修改可能生效。','Checking both versions. A write already sent may complete if you leave.'));
     bottom(cancel());
     let wrote=false,applied=false;
     try{
       check();
       const data=upload?await sealWithKey(result.remote,key,salt):'';
       const verified=await client.apply(snapshot,data,async()=>{
         check();
         if(await nativeRequest(automatic?'autoCurrent':'current')!=='current')throw Error('changed');
         check();
       });
       wrote=upload;
       check();
       if(receive)await collection.save(result.local,()=>{if(!live())throw Error('relocked')});
       if(!live())return;
       applied=true;
       if(phraseTicket){
         await rememberPhrase(phraseTicket,salt);phraseTicket=null;
         if(!live())return;
       }
       if(automatic){
         if(!verified.tag)throw Error('autoReadonly');
         const link=prepared||autoSession.link,seen=syncBaseline(result.local,result.remote,autoSession?.seen);
         const pending=automaticSelection(planSync(result.local,result.remote),seen).pending;
         await saveAuto(owner,link,seen,guard);
         autoStored=true;
         if(!live()){paintAuto();return}
         startAuto(owner,link,seen,verified.tag,pending);
       }
       remember();
       outcome(setup?syncLabel('自动同步已开启','Auto-sync enabled'):syncLabel('同步完成','Sync complete'),syncSummary(result)+
         (upload?syncLabel('。已回读核实云端文件。','. The cloud file was read back and verified.'):''));
     }catch(error){
       if(!live())return;
       if(automatic&&applied){
         outcome(syncLabel('自动同步未就绪','Auto-sync unavailable'),syncSummary(result)+' · '+syncError(error));
       }else outcome(syncLabel('同步未完成','Sync incomplete'),syncError(wrote?Error('partial'):error));
     }
   };
   showSyncReview(plan,config.url,snapshot,apply,{setup,selection:autoSession&&automaticSelection(plan,autoSession.seen)});
 }
 if(knownCloud){config=knownCloud.config;keep=true;connect()}
 else connectForm();
}
