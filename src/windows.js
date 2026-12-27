// Encrypted local storage for the portable Windows version. Use Web Locks when
// available to avoid a collision between tabs. Never revert to plaintext.
const windowsKey=android?'liudeng.android.shelf.1':'liudeng.win.shelf.1';
let knownWinArchive=null;
function windowsShelf(action,box){
 if(!windows&&!android)throw Error('not portable');
 const read=()=>localStorage.getItem(windowsKey)??'';
 if(action==='read'){
    const current=read();
    if(current.length>2700000)throw Error('oversize');
    knownWinArchive=current;return current;
 }
 if(action!=='commit')throw Error('not available');
 function storeBox(){
   if(knownWinArchive===null||knownWinArchive!==read())throw Error('changed');
   const obj=JSON.parse(box);
   if(obj.format!=='liudeng-1'||box.length>2700000||typeof obj.data!=='string'||
      typeof obj.iv!=='string'||typeof obj.salt!=='string'||Object.keys(obj).length!==4)throw Error('invalid');
   localStorage.setItem(windowsKey,box);knownWinArchive=box;return 'saved';
 }
 return navigator.locks?navigator.locks.request(windowsKey,storeBox):storeBox();
}
if(windows){
 addEventListener('storage',ev=>{
   if((ev.key===windowsKey||ev.key===null)&&!shelfBusy&&shelf){
      closeShelf();toast('其他窗口修改了收藏，请重新解锁。');
   }
 });
 addEventListener('beforeunload',e=>{
   if(shelfBusy||draftBusy||msg.value.trim()||letter.value.trim()||to.value.trim()||log.some(x=>x.type==='user')){
     e.preventDefault();e.returnValue=true;
   }
 });
}
