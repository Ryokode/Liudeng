if(android){
 window.roomTheme=()=>applyAppearance();
 window.roomTheme();
 window.roomLockChanged=()=>{
   if($('appLock'))$('appLock').textContent=RoomHost.protectedRoom()?tr('关闭应用锁'):tr('开启应用锁 · 指纹或设备锁');
 };
 window.roomPause=()=>{backgroundCloud();flushDraft();mute();roomSleep(true);if(autoCover)conceal()};
 window.roomResume=()=>{roomSleep(false);foregroundCloud()};
 window.roomBack=()=>{
   if(veil.open)return false;
   if($('modal').open){dismiss();return true}
   if(watching){watch(false);return true}
   if(writingFocus){focusOnLetter(false);return true}
   if(closeHomePanel())return true;
   if(current!=='now'){page('now');return true}
   return false;
 };
 for(const input of [msg,letter,to]){
   input.addEventListener('focus',()=>setTimeout(()=>{
     if(document.activeElement!==input)return;
     if(input===msg&&narrowHome.matches)revealComposer();
     else input.scrollIntoView({block:'center'});
   },330));
 }
}
