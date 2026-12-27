const styleNames={auto:'随话题',quiet:'安静倾听',friend:'日常朋友',warm:'温柔陪伴',joy:'分享喜悦',sort:'帮忙梳理'};
let chosenStyle='auto';
function stylePicker(){
 const label=el('label','','短句风格'),select=el('select');
 select.id='stylePicker';
 for(const [id,name] of Object.entries(styleNames))select.add(new Option(name,id));
 select.value=chosenStyle;
 select.onchange=()=>{
   chosenStyle=state.style=select.value;
   replySwitch(showReplies);
 };
 label.append(select);return label;
}
function field(name,type='text'){
 const input=el('input');input.type=type;input.placeholder=name;input.setAttribute('aria-label',name);
 input.autocomplete=type==='password'?'new-password':'off';input.spellcheck=false;
 input.autocapitalize='off';input.maxLength=1024;return input;
}

// Keep only the endpoint and model in this window. A key is for one request.
let apiEnabled=false;
function addApiButton(entry){
 const ask=button('问 API',()=>askApi(entry),'textBtn askApi');
 ask.disabled=!!pendingApi;entry.meta.append(ask);
}
function toggleApi(value){
 apiEnabled=value;
 $('infoText').textContent=value?'放在这里仍离线 · 问 API 需单独确认':'仅在此窗口 · 确认收藏才会保存';
 all('.askApi').forEach(b=>b.remove());
 if(value)log.filter(e=>e.type==='user').forEach(addApiButton);
 else forgetApi();
 bottomOfLog();
}
let endpoint='',modelName='',pendingApi=null;
function cancelApi(){
 if(pendingApi){pendingApi.abort();pendingApi=null}
}
function forgetApi(){cancelApi();endpoint=modelName=''}
function askApi(entry){
 if(!apiEnabled||pendingApi)return;
 const url=field('完整 HTTPS 地址，含 /chat/completions','url'),model=field('模型名称'),key=field('API Key（仅本次使用）','password');
 url.value=endpoint;model.value=modelName;
 const hint=el('p','muted');hint.role='alert';
 modal('问外部 API','仅支持允许跨域的 Chat Completions 接口。请使用可信地址和临时限额密钥。服务商可能保留内容或收费。',url,model,key,hint);
 bottom(button('取消',dismiss),button('预览发送内容',()=>{
   let target;
   try{
     target=new URL(url.value);
     if(target.protocol!=='https:'||target.username||target.password||target.search||target.hash)throw Error();
   }catch{return hint.textContent='请输入无账号、参数和片段的完整 HTTPS 地址。'}
   if(!model.value.trim()||!key.value.trim())return hint.textContent='请填写模型和密钥。';
   const token=key.value.trim();key.value='';
   endpoint=target.href;modelName=model.value.trim();
   modal('仅发送这一条？',el('p','copy',endpoint+'\n模型 · '+modelName),el('p','copy',entry.text),
    '密钥会随请求发给上述地址。没有附带其他对话或收藏。模型可能出错，取消等待无法撤回已发送的内容。');
   bottom(button('取消',dismiss),button('确认发送',()=>{
     dismiss();sendApi(entry,token);
   },'primary'));
 },'primary'));
}
async function sendApi(entry,token){
 if(!apiEnabled||pendingApi||!log.includes(entry))return;
 const controller=pendingApi=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),30000);
 const stop=button('停止等待',()=>{cancelApi();toast('已停止等待')});
 entry.meta.append(stop);
 all('.askApi').forEach(b=>b.disabled=true);
 try{
   const res=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
     referrerPolicy:'no-referrer',signal:controller.signal,
     headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
     body:JSON.stringify({model:modelName,messages:[{role:'user',content:entry.text}]})});
   if(!res.ok)throw Error();
   const text=(await res.json()).choices?.[0]?.message?.content;
   if(typeof text!=='string'||!text.trim()||text.length>9100)throw Error();
   if(pendingApi===controller&&log.includes(entry))append('api',text);
 }catch{
   if(pendingApi===controller)toast('未取得有效回复，请检查地址、密钥、模型和跨域权限。未重试。');
 }finally{
   clearTimeout(timeout);stop.remove();
   if(pendingApi===controller)pendingApi=null;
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
   toast('已恢复收藏');
 }catch{toast('恢复失败，请检查容量和锁定状态')}
 finally{$('undo').disabled=false}
});

if(android){
 window.roomTheme=()=>document.documentElement.classList.toggle('roomNight',RoomHost.night());
 window.roomTheme();
 $('sendHelp').textContent='回车换行';
 window.roomLockChanged=()=>{
   if($('appLock'))$('appLock').textContent=RoomHost.protectedRoom()?'关闭应用锁':'开启应用锁 · 指纹或设备锁';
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
