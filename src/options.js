const styleNames=()=>({auto:tr('随话题'),quiet:tr('安静倾听'),friend:tr('日常朋友'),warm:tr('温柔陪伴'),joy:tr('分享喜悦'),sort:tr('帮忙梳理')});
let chosenStyle='auto';
function stylePicker(){
 const label=el('label','',tr('短句风格')),select=el('select');
 select.id='stylePicker';
 for(const [id,name] of Object.entries(styleNames()))select.add(new Option(name,id));
 select.value=chosenStyle;
 select.onchange=()=>{
   chosenStyle=state.style=select.value;
   if(!onlineChat)replySwitch(showReplies);
 };
 label.append(select);return label;
}
function field(name,type='text'){
 const input=el('input');input.type=type;input.placeholder=name;input.setAttribute('aria-label',name);
 input.autocomplete=type==='password'?'new-password':'off';input.spellcheck=false;
 input.autocapitalize='off';input.maxLength=1024;return input;
}

// Validate before preview. Never include the bearer credential in visible metadata.
function serviceURL(url,model,key){
 const raw=url.value.trim(),secret=key.value.trim();
 if(!/^https:\/\//i.test(raw)||/[?#\\\s]/.test(raw)||!/^\S+$/.test(secret)||
    /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(model.value)||
    /[^\x21-\x7e]/.test(secret)||model.value.length>150)throw Error();
 const target=new URL(raw);
 if(target.protocol!=='https:'||target.username||target.password||
    decodeURIComponent(target.href).includes(secret)||model.value.includes(secret))throw Error();
 return target;
}
function apiSecret(label){
 const input=field(label,'password');
 input.autocomplete='off';input.setAttribute('autocorrect','off');input.setAttribute('data-1p-ignore','true');
 return input;
}
let apiEnabled=false;
function addApiButton(entry){
 const ask=button(tr('问 API'),()=>askApi(entry),'textBtn askApi');
 ask.disabled=!!pendingApi;entry.meta.append(ask);
}
function toggleApi(value){
 apiEnabled=value;
 $('infoText').textContent=value?tr('放在这里仍离线 · 问 API 需单独确认'):tr('仅在此窗口 · 确认收藏才会保存');
 all('.askApi').forEach(b=>b.remove());
 if(value)log.filter(e=>e.type==='user').forEach(addApiButton);
 else forgetApi();
 bottomOfLog();
}
let endpoint='',modelName='',pendingApi=null;
click('online',configureChat);
function configureChat(){
 const url=field(tr('HTTPS 接口地址，如 https://example.com/v1'),'url');
 const model=field(tr('模型 ID')),key=apiSecret(tr('API Key · 仅本次会话'));
 url.value=onlineChat?.url||'';model.value=onlineChat?.model||'';
 const hint=el('p','muted');hint.role='alert';
 modal(tr('联网聊天模型'),tr('使用支持跨域的 Chat Completions 接口。可填基础地址或完整路径。'),url,model,key,
   tr('启用后每次提交直接发送给服务商，可能收费。仅携带本次联网最近 6 轮成功对话，不发送此前的本地记录。切换到只写或短句会清除密钥和联网上下文。'),hint);
 const exit=button(tr('断开并只写'),()=>{dismiss();replySwitch(false)});
 bottom(button(tr('取消'),dismiss),...(onlineChat?[exit]:[]),button(tr('核对接口'),()=>{
   let target;
   try{
     target=serviceURL(url,model,key);
     target.pathname=target.pathname.replace(/\/+$/,'');
     if(!target.pathname.endsWith('/chat/completions'))target.pathname=(target.pathname==='/'?'/v1':target.pathname)+'/chat/completions';
   }catch{return hint.textContent=tr('请填写无账号、查询参数和片段的 HTTPS 地址。')}
   if(!key.value.trim()||!model.value.trim())return hint.textContent=tr('请填写模型 ID 和密钥。');
   const config={url:target.href,host:target.host,model:model.value.trim(),token:key.value.trim(),history:[]};
   key.value='';
   modal(tr('启用联网回答？'),el('p','copy',config.url+tr('\n模型 · ')+config.model),
    tr('仅向可信服务提供密钥。接下来点「联网发送」或按快捷键会直接发送输入框内容和最近 6 轮联网对话，不再逐条询问。模型可能出错。'));
   bottom(button(tr('取消'),dismiss),button(tr('启用联网'),()=>{
     dismiss();toggleApi(false);replySwitch(false);onlineChat=config;
     press($('onlyWrite'),false);press($('online'),true);
     $('say').firstChild.nodeValue=tr('联网发送 ');
     $('sendHelp').textContent=tr('回车换行');
     $('ioNote').textContent=tr('联网 · ')+config.model;
     $('infoText').textContent=tr('发送至 ')+config.host+tr(' · 最近 6 轮');
     msg.oninput();
   },'primary'));
 },'primary'));
}
function cancelApi(){
 if(pendingApi){pendingApi.abort();pendingApi=null;msg.oninput()}
}
function forgetApi(){cancelApi();endpoint=modelName=''}
function askApi(entry){
 if(!apiEnabled||pendingApi)return;
 const url=field(tr('完整 HTTPS 地址，含 /chat/completions'),'url'),model=field(tr('模型名称')),key=apiSecret(tr('API Key（仅本次使用）'));
 url.value=endpoint;model.value=modelName;
 const hint=el('p','muted');hint.role='alert';
 modal(tr('问外部 API'),tr('仅支持允许跨域的 Chat Completions 接口。请使用可信地址和临时限额密钥。服务商可能保留内容或收费。'),url,model,key,hint);
 bottom(button(tr('取消'),dismiss),button(tr('预览发送内容'),()=>{
   let target;
   try{
     target=serviceURL(url,model,key);
   }catch{return hint.textContent=tr('请输入无账号、参数和片段的完整 HTTPS 地址。')}
   if(!model.value.trim()||!key.value.trim())return hint.textContent=tr('请填写模型和密钥。');
   const token=key.value.trim();key.value='';
   endpoint=target.href;modelName=model.value.trim();
   modal(tr('仅发送这一条？'),el('p','copy',endpoint+tr('\n模型 · ')+modelName),el('p','copy',entry.text),
    tr('密钥会随请求发给上述地址。没有附带其他对话或收藏。模型可能出错，取消等待无法撤回已发送的内容。'));
   bottom(button(tr('取消'),dismiss),button(tr('确认发送'),()=>{
     dismiss();sendApi(entry,token);
   },'primary'));
 },'primary'));
}
async function sendApi(entry,token,chat=null){
 if((chat?chat!==onlineChat:!apiEnabled)||pendingApi||!log.includes(entry))return;
 if(entry.text.includes(token))return toast(english?'Credential detected. Request blocked.':'消息含密钥，已阻止请求');
 const question={role:'user',content:entry.text};
 const messages=chat?[...chat.history,question]:[question];
 const controller=pendingApi=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),30000);
 const stop=button(tr('停止等待'),()=>{cancelApi();toast(tr('已停止等待'))});
 entry.meta.append(stop);msg.oninput();bottomOfLog();
 all('.askApi').forEach(b=>b.disabled=true);
 try{
   const res=await fetch(chat?.url||endpoint,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
     referrerPolicy:'no-referrer',signal:controller.signal,
     headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
     body:JSON.stringify({model:chat?.model||modelName,messages})});
   if(!res.ok||res.redirected||Number(res.headers?.get('content-length'))>1048576)throw Error();
   const text=(await res.json()).choices?.[0]?.message?.content;
   if(typeof text!=='string'||!text.trim()||text.length>9100||text.includes(token))throw Error();
   if(pendingApi===controller&&!controller.signal.aborted&&log.includes(entry)){
     if(chat)chat.history=[...messages,{role:'assistant',content:text}].slice(-12);
     append('api',text);
   }
 }catch{
   if(pendingApi===controller)toast(tr('未取得有效回复，请检查地址、密钥、模型和跨域权限。未重试。'));
 }finally{
   clearTimeout(timeout);stop.remove();
   if(pendingApi===controller)pendingApi=null;
   msg.oninput();
   if(!pendingApi)all('.askApi').forEach(b=>b.disabled=false);
 }
}
let removed=null,undoTimer;
function forgetRemoval(){
 clearTimeout(undoTimer);removed=null;$('undo').hidden=true;
}
function offerUndo(record){
 forgetRemoval();removed=record;$('undo').hidden=false;
 undoTimer=setTimeout(forgetRemoval,30000);
}
click('undo',async()=>{
 const record=removed;if(!record)return;
 $('undo').disabled=true;
 try{
   const items=readKept();
   if(!items.some(x=>same(x,record)))await saveKept([...items,record].sort((a,b)=>b.time-a.time));
   if(removed===record)forgetRemoval();
   toast(tr('已恢复收藏'));
 }catch{toast(tr('恢复失败，请检查容量和锁定状态'))}
 finally{$('undo').disabled=false}
});

if(android){
 window.roomTheme=()=>document.documentElement.classList.toggle('roomNight',RoomHost.night());
 window.roomTheme();
 $('sendHelp').textContent=tr('回车换行');
 window.roomLockChanged=()=>{
   if($('appLock'))$('appLock').textContent=RoomHost.protectedRoom()?tr('关闭应用锁'):tr('开启应用锁 · 指纹或设备锁');
 };
 window.roomPause=()=>{mute();if(autoCover)conceal()};
 window.roomBack=()=>{
   if(veil.open)return false;
   if($('modal').open){dismiss();return true}
   if(watching){watch(false);return true}
   if(current!=='now'){page('now');return true}
   return false;
 };
 for(const input of [msg,letter,to]){
   input.addEventListener('focus',()=>setTimeout(()=>{
     if(document.activeElement===input)input.scrollIntoView({block:'center'});
   },330));
 }
}
