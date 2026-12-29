if(ios){
 $('sendHelp').textContent=tr('回车换行');
 window.roomPause=()=>{flushDraft();mute();if(autoCover)conceal()};
}
