// Only the bundled Mac page has this bridge. No lookup on startup, on
// unlock, or as part of an automatic sync. A button starts each operation.
const phraseHost=macHost?globalThis.webkit?.messageHandlers?.ldPassphrase:null;
const phraseText=(zh,en)=>english?en:zh;
let phraseTask=null;
function cancelPhrase(){
 const pending=phraseTask;
 if(!pending)return;
 phraseTask=null;
 phraseHost.postMessage({id:pending.id}).catch(()=>{});
}
async function askPhrase(action,slot,salt='',value=''){
 if(!phraseHost||phraseTask||veil.open||document.hidden||document.body.classList.contains('sleeping'))throw Error('cancelled');
 const owner=phraseTask={id:crypto.randomUUID()};
 try{
   const reply=await phraseHost.postMessage({id:owner.id,action,slot,salt,value});
   if(owner!==phraseTask||veil.open||document.hidden)throw Error('cancelled');
   if(!['key','saved','removed'].includes(reply?.status))throw Error(reply?.status||'failed');
   return reply;
 }finally{
   if(owner===phraseTask)phraseTask=null;
 }
}
function phraseFailure(error){
 if(error?.message==='missing')return phraseText('钥匙串里没有匹配的口令，请手动输入。','No matching passphrase in Keychain. Enter it manually.');
 if(error?.message==='cancelled')return phraseText('已取消钥匙串验证，可手动输入。','Authentication cancelled. You can enter the passphrase manually.');
 return phraseText('钥匙串暂不可用，可手动输入。','Keychain is unavailable. You can enter the passphrase manually.');
}
async function rememberPhrase(ticket,salt){
 if(!ticket)return;
 const {slot,value}=ticket;
 ticket.value='';
 let saved=false;
 try{saved=(await askPhrase('remember',slot,to64(salt),value)).status==='saved'}catch{}
 const text=saved?phraseText('口令已存入本机钥匙串。','Passphrase saved in this Mac’s Keychain.'):
   phraseText('口令未存入钥匙串，请自行保管。','Passphrase was not saved to Keychain. Keep a separate copy.');
 // Let the caller finish its normal success UI, even if saving was denied.
 setTimeout(()=>{
   if(veil.open)return;
   if($('modal').open){
     const note=el('small','muted phraseNotice',text);note.role='status';$('content').append(note);
   }else toast($('toast').hidden?text:$('toast').textContent+' · '+text);
 },0);
}
// Native retrieval returns a key bound to the envelope salt. The stored
// passphrase never populates an input or gets handed to a network client.
function bindPhrase(slot,input,go,readSalt=null,canRemember=true){
 const submit=go.onclick;
 let remember=false;
 go.onclick=()=>{
   if(!go.isConnected||go.disabled||veil.open)return;
   return submit(input.value,null,remember?{slot,value:input.value}:null);
 };
 if(!phraseHost)return;
 const group=el('div','phraseOptions'),status=el('small','muted');
 status.id='phraseStatus';status.role='status';
 if(readSalt){
   const use=button(phraseText('用钥匙串解锁','Unlock with Keychain'),async()=>{
     if(use.disabled||go.disabled||phraseTask)return;
     const live=()=>go.isConnected&&use.isConnected&&$('modal').open&&!veil.open&&!document.hidden;
     let bytes;
     const previous=input.disabled;
     use.disabled=go.disabled=input.disabled=true;
     try{
       const salt=await readSalt();
       if(!live())return;
       if(!salt)return status.textContent=phraseText('请先选择有效的加密文件。','Choose a valid encrypted file first.');
       status.textContent=phraseText('请在系统窗口中验证…','Authenticate in the system prompt…');
       const reply=await askPhrase('unlock',slot,to64(salt));
       if(!live())return;
       bytes=from64(reply.key);
       const key=await importSyncKey(bytes);
       if(!live())return;
       const actual=await readSalt();
       if(!live())return;
       if(!actual||to64(salt)!==to64(actual))throw Error('missing');
       input.value='';input.disabled=previous;go.disabled=false;
       status.textContent='';
       await submit('',{key,salt,bytes},null);
     }catch(error){
       if(live())status.textContent=phraseFailure(error);
     }finally{
       bytes?.fill(0);
       if(live()){
         input.disabled=previous;use.disabled=go.disabled=false;
       }
     }
   },'secondary');
   use.id='useKeychain';use.prepend(glyph('lock'));group.append(use);
 }
 if(canRemember){
   const note=el('small','muted',phraseText('验证成功后保存。会替换同类旧口令，请另存一份。','Save after verification. Replaces the previous passphrase of this kind. Keep a separate copy.'));
   note.id='keychainHelp';note.hidden=true;
   const check=setting(phraseText('将输入的口令存入本机钥匙串','Save this passphrase to Keychain'),false,on=>{
     remember=on;note.hidden=!on;
   },'rememberKeychain');
   check.querySelector('input').setAttribute('aria-describedby',note.id);
   group.append(check,note);
 }
 group.append(status);$('content').append(group);
}
function managePhrases(){
 const panel=el('div','phraseList');
 panel.append(el('p','muted',phraseText('每类只记住最近一次选择保存的口令。移除前请确认已另行保管，留灯无法找回口令。',
   'Keychain holds the last passphrase you chose to save for each purpose. Keep a separate copy before removing it. Liudeng cannot recover it.')));
 for(const [slot,zh,en] of [['saved','收藏夹','Saved'],['write','输入框草稿','Write copy'],['letter','信件草稿','Letter draft'],['backup','备份文件','Backup'],['sync','云同步','Cloud sync']]){
   const title=phraseText(zh,en),row=el('div','between',title);
   const remove=button(phraseText('移除','Remove'),()=>{
     modal(english?'Remove '+title+' from Keychain?':'移除「'+title+'」的钥匙串口令？',
       phraseText('只移除此 Mac 钥匙串中的口令，保留文件和数据。要清除自动同步连接，请另行关闭自动同步。',
         'This removes the Keychain entry on this Mac. Your files remain. Turn off auto-sync separately to clear its connection.'));
     const status=el('small','muted');status.role='alert';$('content').append(status);
     const confirm=button(phraseText('移除口令','Remove passphrase'),async()=>{
       confirm.disabled=true;
       try{
         const result=await askPhrase('forget',slot);
         if(!confirm.isConnected)return;
         if(result.status!=='removed')throw Error();
         dismiss();toast(phraseText('此项钥匙串口令已清除。','Keychain entry cleared.'));
       }catch{
         if(confirm.isConnected)status.textContent=phraseText('未能移除，请检查授权后重试。','Could not remove. Check authorization and try again.');
       }finally{confirm.disabled=false}
     },'primary danger');
     bottom(button(tr('取消'),managePhrases),confirm);
   });
   remove.dataset.phrase=slot;remove.setAttribute('aria-label',english?'Remove '+title:'移除'+title+'口令');
   row.append(remove);panel.append(row);
 }
 modal(phraseText('管理钥匙串口令','Manage Keychain passphrases'),panel);
 bottom(button(phraseText('完成','Done'),dismiss,'primary'));
}
