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
function setting(title,checked,change){
 const label=el('label'),box=el('input');box.type='checkbox';box.checked=checked;
 box.onchange=()=>change(box.checked);label.append(box,el('span','',title));return label;
}
function replySwitch(v){
 if(onlineChat){
   onlineChat=null;chatService.disconnect();press($('online'),false);
   $('say').firstChild.nodeValue=tr('放在这里 ');
   $('infoText').textContent=tr('仅在此窗口 · 确认收藏才会保存');
   $('sendHelp').textContent=android?tr('回车换行'):(windows?'Ctrl':'⌘')+tr(' ↵ 放下 · 回车换行');
 }
 showReplies=v;
 if(!v){state=conversationState();state.style=chosenStyle}
 press($('onlyWrite'),!v);press($('shortWords'),v);
 $('ioNote').textContent=v?tr('本地短句 · ')+styleNames()[state.style||'auto']:tr('仅写下文字 · 不自动回应');
 msg.oninput();
}
click('onlyWrite',()=>replySwitch(false));click('shortWords',()=>replySwitch(true));
function sizes(){
 const wrapper=el('div','between textSizes');
 wrapper.append(el('span','',tr('阅读字号')));
 const group=el('div','pills');group.setAttribute('role','group');group.setAttribute('aria-label',tr('阅读字号'));
 for(const [size,name] of [['regular',tr('标准')],['large',tr('较大')],['larger',tr('更大')]]){
   const b=button(name,()=>{
     document.body.dataset.size=size;
     for(const option of group.children)press(option,option===b);
     if(followBottom)requestAnimationFrame(bottomOfLog);
   },'');
   b.dataset.font=size;press(b,(document.body.dataset.size||'regular')===size);group.append(b);
 }
 wrapper.append(group);return wrapper;
}
click('settings',()=>{
 modal(tr('这扇窗的设置'),
 setting(tr('写下文字后显示本地短句'),showReplies,replySwitch),
 setting(english?'Cover text when leaving':('离开'+(native?'应用':'标签页')+'时自动遮住文字'),autoCover,v=>{autoCover=v}),
 setting(tr('减少动态效果'),document.body.classList.contains('reduced')||matchMedia('(prefers-reduced-motion: reduce)').matches,v=>document.body.classList.toggle('reduced',v)),
 setting(tr('增强文字与按钮对比度'),document.body.classList.contains('contrast'),v=>document.body.classList.toggle('contrast',v)),
 sizes(),stylePicker(),
 button(onlineChat?tr('联网模型 · 更换或断开'):tr('配置联网聊天模型'),configureChat,'secondary'),
 onlineChat?tr('联网模式会直接发送新消息，切换到只写或短句即可断开。'):setting(tr('显示「问 API」入口（仅本次打开，逐条确认）'),apiEnabled,toggleApi),
 tr('留灯是一页离线文字工具。短句和故事是预先写好的，按关键词和选项展示，有时会答非所问。「问 API」可单次连接自选服务，可能收费。'),
 macHost?tr('雨声由这台 Mac 合成，离开应用会暂停。WebKit 运行需要网络客户端权限，页面允许 HTTPS 请求。设置只在本次打开生效。'):tr('雨声由设备合成，默认关闭。切到后台标签页会停止。设置只在本次打开生效。'),
 android?tr('收藏和草稿分别使用口令加密。应用锁使用系统指纹、面容或设备锁，不能代替口令。卸载前请导出收藏。'):windows?tr('此版本使用口令加密收藏，密文保存在当前浏览器中。清除浏览器数据、移动文件或换浏览器前请导出备份。'):native?tr('Mac 版收藏使用单独的口令加密。遮住画面不会锁上收藏，离开前可以在收藏夹点「锁上」。请留意剪贴板、输入法和共享屏幕。'):tr('收藏会以明文保存在这个浏览器里。清除浏览数据前可先导出加密备份。请留意剪贴板同步、浏览器扩展和系统输入法的隐私设置。'),
 android?tr('回车换行，点「放在这里」提交。系统返回键可退出窗景。'):(windows?tr('快捷键  Ctrl'):tr('快捷键  ⌘ / Ctrl'))+tr(' + 回车放下文字，回车换行。按 Esc 遮住文字，只看窗景时按 Esc 返回。'));
 if(android){
   const lock=button('',()=>RoomHost.lockSetting(),'secondary');
   lock.id='appLock';$('content').prepend(lock);window.roomLockChanged();
 }
 $('content').prepend(languageButton());
 bottom(button(tr('知道了'),dismiss,'primary'));
});
