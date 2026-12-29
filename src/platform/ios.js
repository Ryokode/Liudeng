if(ios){
 window.roomPause=()=>{backgroundCloud();flushDraft();mute();roomSleep(true);if(autoCover)conceal()};
 window.roomResume=()=>{roomSleep(false);foregroundCloud()};
}
