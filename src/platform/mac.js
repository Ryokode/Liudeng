if(macHost){
 // The host may hide this view and ask whether closing needs confirmation.
 // Do not expose drafts, keys or transcript text through the lifecycle API.
 const control=Object.freeze({
  blur(){backgroundCloud();flushDraft();mute();document.body.classList.add('sleeping');if(autoCover)conceal()},
  wake(){document.body.classList.remove('sleeping');foregroundCloud()},
  curtain(){conceal()},
  quitState(){
    flushDraft();
    if(shelfBusy||draftBusy||activeCloud?.committing)return 'busy';
    return $('moodNote')||msg.value.trim()||letter.value.trim()||to.value.trim()||log.some(x=>x.type==='user')?'draft':'empty';
  }
 });
 Object.defineProperty(globalThis,'ldWindow',{value:control});
}
