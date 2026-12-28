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
function setting(title,checked,change,id=''){
 const label=el('label','switchRow'),box=el('input');box.type='checkbox';box.checked=checked;
 if(id)box.id=id;box.setAttribute('role','switch');
 box.onchange=()=>change(box.checked);label.append(box,el('span','',title));return label;
}
function replySwitch(v){
 if(onlineChat){
   onlineChat=null;chatService.disconnect();press($('online'),false);
   $('say').firstChild.nodeValue=tr('放在这里 ');
   $('infoText').textContent=tr('仅手动暂存或收藏才会保存');
   $('sendHelp').textContent=handheld?tr('回车换行'):(windows?'Ctrl':'⌘')+tr(' ↵ 放下 · 回车换行');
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
     setAppearance('size',size);
     for(const option of group.children)press(option,option===b);
     if(followBottom)requestAnimationFrame(bottomOfLog);
   },'');
   b.dataset.font=size;press(b,(document.body.dataset.size||'regular')===size);group.append(b);
 }
 wrapper.append(group);return wrapper;
}

function settingsCard(symbol,title,...controls){
 const section=el('section','preferenceCard'),heading=el('h2','settingTitle',title);
 heading.prepend(glyph(symbol));
 section.append(heading,...controls);
 return section;
}
function choiceGroup(title,choices,active,change){
 const group=el('div','segmented');group.role='group';group.setAttribute('aria-label',title);
 for(const [key,text] of choices){
   const b=button(text,()=>{
     change(key);
     for(const v of group.children)press(v,v===b);
   },'');
   b.dataset.value=key;press(b,key===active);group.append(b);
 }
 return group;
}
function palettePicker(){
 const group=el('div','palettePicker');
 group.setAttribute('role','group');group.setAttribute('aria-label',english?'Color theme':'颜色主题');
 const automatic=themeNames().filter(([id])=>!palettes[id]);
 const choices=choiceGroup(group.getAttribute('aria-label'),[...automatic,['manual',english?'Custom':'自选']],
   palettes[appearance.theme]?'manual':appearance.theme,id=>{
     const next=id==='manual'?currentPalette():id;
     setAppearance('theme',next);sync();
   });
 choices.id='themePolicy';
 const tiles=el('div','paletteTiles');
 const description=el('p','preferenceHint');
 function sync(){
   for(const v of tiles.children)press(v,appearance.theme===v.dataset.theme);
   for(const v of choices.children)press(v,v.dataset.value===(palettes[appearance.theme]?'manual':appearance.theme));
   description.textContent=appearance.theme==='clock'?(english?'Woodland from 06:00, After rain from 11:00, Autumn from 17:00, Midnight from 20:00.':'早上 6 点换森林，11 点换雨后，傍晚 5 点换秋色，晚上 8 点换深夜。'):
     (english?'Tap a swatch to keep that theme on this device.':'轻点色卡，固定使用喜欢的配色。');
 }
 for(const [id,p] of Object.entries(palettes)){
   const swatch=button(p[english?1:0],()=>{setAppearance('theme',id);sync()},'paletteTile');
   swatch.dataset.theme=id;
   const sample=el('span','paletteSample');
   for(const [prop,index] of [['--swatch',2],['--hill',6],['--sun',11],['--cloud',8]])sample.style.setProperty(prop,p[index]);
   swatch.prepend(sample);tiles.append(swatch);
 }
 group.append(choices,tiles,description);sync();return group;
}
function brightnessControl(prefix=''){
 const row=el('label','brightnessControl');
 const slider=el('input');slider.type='range';slider.min='10';slider.max='100';slider.step='10';
 slider.id=prefix+'brightness';slider.value=appearance.brightness;
 const output=el('span','',appearance.brightness+'%');output.id=prefix+'brightnessValue';output.className='brightnessValue';
 slider.oninput=()=>{
   appearance.lampOff=false;
   setAppearance('brightness',slider.value);
   if($('lampSwitch'))$('lampSwitch').checked=true;
 };
 row.append(el('span','',english?'Lamp brightness':'台灯亮度'),slider,output);
 return row;
}
function motionControl(prefix=''){
 const options=choiceGroup(english?'Motion':'动态效果',[
   ['full',english?'Full':'生动'],['gentle',english?'Low power':'省电'],['off',english?'Still':'静止']
 ],appearance.motion,key=>setAppearance('motion',key));
 options.id=prefix+'motionOptions';options.classList.add('motionChoices');
 if(stillMedia.matches){
   for(const b of options.children){press(b,b.dataset.value==='off');b.disabled=true}
 }
 return options;
}
function renderSettings(){
 const panel=$('settingsBody');
 const general=el('div','languageRow');
 general.append(el('span','',english?'Language':'界面语言'),languageButton());
 const appearanceCard=settingsCard('palette',english?'Appearance':'外观',general,palettePicker());
 const viewPicker=landscapeTiles(false);
 const room=settingsCard('window',english?'Window & motion':'窗景与动效',viewPicker,
   el('p','preferenceHint',english?'By time adds seasonal details and switches at 06:00, 16:00 and 20:00.':'随时间模式带有四季点缀，每天 6 点、16 点和 20 点自动换景。'),
   setting(english?'Desk lamp':'点亮台灯',!appearance.lampOff,v=>setAppearance('lampOff',!v),'lampSwitch'),
   brightnessControl(),
   setting(english?'Weather effects':'窗外天气动效',!appearance.dry,v=>setAppearance('dry',!v),'weatherSwitch'),
   motionControl(),el('p','preferenceHint',stillMedia.matches?(english?'Reduced motion is enabled on your device.':'系统已开启减少动态效果。'):
    (english?'Low power keeps gentle movement. Still stops all animation.':'省电模式只保留轻微动态，静止模式关闭动画。')));
 room.append(button(english?'Ambience & sleeping cat':'环境声与猫咪鼾声',openMixer,'secondary'));
 const reading=settingsCard('text',english?'Reading':'阅读与显示',sizes(),
    setting(tr('增强文字与按钮对比度'),appearance.contrast,v=>setAppearance('contrast',v),'contrastSwitch'));
 const local=settingsCard('pen',english?'Local replies':'本地短句',
    setting(tr('写下文字后显示本地短句'),showReplies,v=>{
      const connected=!!onlineChat;replySwitch(v);
      if(connected)renderSettings();
    },'localReplies'),stylePicker());
 const privacy=settingsCard('lock',english?'Privacy & backups':'隐私与备份',
    setting(english?'Cover text when leaving':'离开应用时自动遮住文字',autoCover,v=>{autoCover=v},'autoCoverSwitch'));
 if(android){
   const lock=button('',()=>RoomHost.lockSetting(),'secondary');
   lock.id='appLock';privacy.append(lock);
 }
 const archive=button(english?'Saved items & encrypted backups':'管理收藏与加密备份',()=>page('keeps'),'secondary');
 privacy.append(archive,el('p','preferenceHint',english?'Saved items and moods lock after 15 idle minutes unless editing. They share one passphrase. Drafts are separate. Back up before moving or uninstalling.':'心情与收藏共用口令，闲置 15 分钟后锁定，编辑中暂缓。草稿单独加密。迁移或卸载前请先备份。'));
 const model=button(onlineChat?tr('联网模型 · 更换或断开'):tr('配置联网聊天模型'),configureChat,'secondary');
 model.id='modelSetup';
 const online=settingsCard('cloud',english?'Online services':'联网服务',model,
   onlineChat?el('p','preferenceHint',tr('联网模式会直接发送新消息，切换到只写或短句即可断开。')):
   setting(tr('显示「问 API」入口（仅本次打开，逐条确认）'),apiEnabled,toggleApi,'allowAsk'),
   el('p','preferenceHint',english?'Offline by default. A provider may retain submissions or charge for requests. Session keys are never part of backups.':'默认离线。服务商可能留存提交的内容或收费。会话密钥不写入备份。'));
 const about=settingsCard('info',english?'About this room':'关于留灯',
   el('p','preferenceHint',tr('留灯是一页离线文字工具。短句和故事是预先写好的，按关键词和选项展示，有时会答非所问。「问 API」可单次连接自选服务，可能收费。')),
   el('p','preferenceHint',english?'Language and appearance stay on this device. Reply, sound and cover settings last for this session. Covering the screen does not lock saved items.':'语言和外观保存在本机。回应、声音与自动遮挡设置仅本次有效。遮挡画面不会锁定收藏。'),
   el('p','preferenceHint',ios?tr('回车换行，点「放在这里」提交。'):android?tr('回车换行，点「放在这里」提交。系统返回键可退出窗景。'):(windows?tr('快捷键  Ctrl'):tr('快捷键  ⌘ / Ctrl'))+tr(' + 回车放下文字，回车换行。按 Esc 遮住文字，只看窗景时按 Esc 返回。')));
 panel.replaceChildren(appearanceCard,room,reading,local,privacy,online,about);
 if(android)window.roomLockChanged();
}
