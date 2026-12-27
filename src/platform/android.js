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
