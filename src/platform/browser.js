// Encrypted local storage for the portable Windows, iOS and Android versions. Use Web Locks when
// available to avoid a collision between tabs. Never revert to plaintext.
const browserKey=ios?'liudeng.ios.shelf.1':android?'liudeng.android.shelf.1':'liudeng.win.shelf.1';
const autoStoreKey=browserKey+'.auto.1';
let knownBrowserArchive=null,knownAutoBox=null;
function browserShelf(action,box,guard){
 if(!windows&&!handheld)throw Error('not portable');
 const read=()=>localStorage.getItem(browserKey)??'';
 const readAuto=()=>localStorage.getItem(autoStoreKey)??'';
 const current=()=>knownBrowserArchive!==null&&knownBrowserArchive===read();
 const sameProfile=()=>knownAutoBox!==null&&knownAutoBox===readAuto();
 if(action==='autoRead'){
   knownAutoBox=readAuto();
   if(knownAutoBox.length>autoLimit){
     knownAutoBox=null;
     throw Error('profileTooLarge');
   }
   return knownAutoBox;
 }
 if(action==='autoCurrent')return current()&&sameProfile()?'current':'changed';
 if(action==='autoClear'||action==='autoWrite'){
   const expected=knownAutoBox;
   const change=()=>{
     if(action==='autoClear'){
       localStorage.removeItem(autoStoreKey);knownAutoBox='';return 'saved';
     }
     if(guard)guard();
     if(!current()||!sameProfile()||expected!==knownAutoBox)return 'changed';
     autoParts(box);
     localStorage.setItem(autoStoreKey,box);knownAutoBox=box;return 'saved';
   };
   return navigator.locks?navigator.locks.request(browserKey,change):change();
 }
 if(action==='read'){
    const current=read();
    if(current.length>2700000)throw Error('oversize');
    knownBrowserArchive=current;return current;
 }
 if(action==='current')return current()?'current':'changed';
 if(action!=='commit')throw Error('not available');
 function storeBox(){
   if(guard)guard();
   if(!current())throw Error('changed');
   const obj=JSON.parse(box);
   if(obj.format!=='liudeng-1'||box.length>2700000||typeof obj.data!=='string'||
      typeof obj.iv!=='string'||typeof obj.salt!=='string'||Object.keys(obj).length!==4)throw Error('invalid');
   localStorage.setItem(browserKey,box);knownBrowserArchive=box;return 'saved';
 }
 return navigator.locks?navigator.locks.request(browserKey,storeBox):storeBox();
}
if(windows){
 addEventListener('storage',ev=>{
   if((ev.key===browserKey||ev.key===null)&&!shelfBusy&&shelf){
      closeShelf();toast(english?'Another window changed Saved. Unlock it again.':'其他窗口修改了收藏，请重新解锁。');
   }
 });
 addEventListener('beforeunload',e=>{
   flushDraft();
   if(shelfBusy||draftBusy||activeCloud?.committing||$('moodNote')||msg.value.trim()||letter.value.trim()||to.value.trim()||log.some(x=>x.type==='user')){
     e.preventDefault();e.returnValue=true;
   }
 });
}
