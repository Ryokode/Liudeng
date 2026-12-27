function apiSecret(label){
 const input=field(label,'password');
 input.autocomplete='off';input.setAttribute('autocorrect','off');input.setAttribute('data-1p-ignore','true');
 return input;
}
let apiEnabled=false;
function addApiButton(entry){
 const ask=button(tr('问 API'),()=>askApi(entry),'textBtn askApi');
 ask.disabled=!!chatService.busy;entry.meta.append(ask);
}
function toggleApi(value){
 apiEnabled=value;
 $('infoText').textContent=value?tr('放在这里仍离线 · 问 API 需单独确认'):tr('仅在此窗口 · 确认收藏才会保存');
 all('.askApi').forEach(b=>b.remove());
 if(value)log.filter(e=>e.type==='user').forEach(addApiButton);
 else forgetApi();
 bottomOfLog();
}
let endpoint='',modelName='';
click('online',configureChat);
function configureChat(){
 const url=field(tr('HTTPS 接口地址，如 https://example.com/v1'),'url');
 const model=field(tr('模型 ID')),key=apiSecret(tr('API Key · 仅本次会话'));
 url.value=onlineChat?.url||'';model.value=onlineChat?.model||'';
 const hint=el('p','muted');hint.role='alert';
 modal(tr('联网聊天模型'),tr('使用支持跨域的 Chat Completions 接口。可填基础地址或完整路径。'),url,model,key,
   tr('启用后每次提交直接发送给服务商，可能收费。仅携带本次联网最近 6 轮成功对话，不发送此前的本地记录。切换到只写或短句会清除密钥和联网上下文。'),hint);
 const exit=button(tr('断开并只写'),()=>{dismiss();replySwitch(false);if(current==="preferences")renderSettings()});
 bottom(button(tr('取消'),dismiss),...(onlineChat?[exit]:[]),button(tr('核对接口'),()=>{
   let target;
   try{
     target=serviceURL(url.value,model.value,key.value);
     target.pathname=target.pathname.replace(/\/+$/,'');
     if(!target.pathname.endsWith('/chat/completions'))target.pathname=(target.pathname==='/'?'/v1':target.pathname)+'/chat/completions';
   }catch{return hint.textContent=tr('请填写无账号、查询参数和片段的 HTTPS 地址。')}
   if(!key.value.trim()||!model.value.trim())return hint.textContent=tr('请填写模型 ID 和密钥。');
   const config={url:target.href,host:target.host,model:model.value.trim(),token:key.value.trim()};
   key.value='';
   modal(tr('启用联网回答？'),el('p','copy',config.url+tr('\n模型 · ')+config.model),
    tr('仅向可信服务提供密钥。接下来点「联网发送」或按快捷键会直接发送输入框内容和最近 6 轮联网对话，不再逐条询问。模型可能出错。'));
   bottom(button(tr('取消'),dismiss),button(tr('启用联网'),()=>{
     dismiss();toggleApi(false);replySwitch(false);onlineChat=chatService.connect(config);
     press($('onlyWrite'),false);press($('online'),true);
     $('say').firstChild.nodeValue=tr('联网发送 ');
     $('sendHelp').textContent=tr('回车换行');
     $('ioNote').textContent=tr('联网 · ')+config.model;
     $('infoText').textContent=tr('发送至 ')+config.host+tr(' · 最近 6 轮');
     msg.oninput();if(current==="preferences")page("now");
   },'primary'));
 },'primary'));
}
function cancelApi(){
 chatService.cancel();msg.oninput()
}
function forgetApi(){cancelApi();endpoint=modelName=''}
function askApi(entry){
 if(!apiEnabled||chatService.busy)return;
 const url=field(tr('完整 HTTPS 地址，含 /chat/completions'),'url'),model=field(tr('模型名称')),key=apiSecret(tr('API Key（仅本次使用）'));
 url.value=endpoint;model.value=modelName;
 const hint=el('p','muted');hint.role='alert';
 modal(tr('问外部 API'),tr('仅支持允许跨域的 Chat Completions 接口。请使用可信地址和临时限额密钥。服务商可能保留内容或收费。'),url,model,key,hint);
 bottom(button(tr('取消'),dismiss),button(tr('预览发送内容'),()=>{
   let target;
   try{
     target=serviceURL(url.value,model.value,key.value);
   }catch{return hint.textContent=tr('请输入无账号、参数和片段的完整 HTTPS 地址。')}
   if(!model.value.trim()||!key.value.trim())return hint.textContent=tr('请填写模型和密钥。');
   const token=key.value.trim();key.value='';
   endpoint=target.href;modelName=model.value.trim();
   modal(tr('仅发送这一条？'),el('p','copy',endpoint+tr('\n模型 · ')+modelName),el('p','copy',entry.text),
    tr('密钥会随请求发给上述地址。没有附带其他对话或收藏。模型可能出错，取消等待无法撤回已发送的内容。'));
   bottom(button(tr('取消'),dismiss),button(tr('确认发送'),()=>{
     dismiss();sendApi(entry,{url:endpoint,model:modelName,token});
   },'primary'));
 },'primary'));
}
async function sendApi(entry,once=null){
 if((once?!apiEnabled:!onlineChat)||chatService.busy||!log.includes(entry))return;
 if(once&&entry.text.includes(once.token))return toast(english?'Credential detected. Request blocked.':'消息含密钥，已阻止请求');
 const stop=button(tr('停止等待'),()=>{stop.remove();cancelApi();toast(tr('已停止等待'))});
 const reply=chatService.send(entry.text,once);
 entry.meta.append(stop);msg.oninput();bottomOfLog();
 all('.askApi').forEach(b=>b.disabled=true);
 try{
   const text=await reply;
   if(text&&log.includes(entry))append('api',text);
 }catch{
   toast(tr('未取得有效回复，请检查地址、密钥、模型和跨域权限。未重试。'));
 }finally{
   stop.remove();msg.oninput();
   if(!chatService.busy)all('.askApi').forEach(b=>b.disabled=false);
 }
}
