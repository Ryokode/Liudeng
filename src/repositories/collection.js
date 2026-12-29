// Writes are observable only after a successful commit. Callers receive clean copies.
function createCollectionRepository(store){
 const listeners=new Set();
 function read(){return checked(store.read())}
 async function save(records){
   await store.write(checked(records));
   for(const notify of listeners)notify();
 }
 function subscribe(notify){
   listeners.add(notify);
   return ()=>listeners.delete(notify);
 }
 function merge(incoming){
   const items=read(),old=items.length,live=indexSaved(items);
   for(const record of checked(incoming)){
     if(live.has(record))continue;
     items.push(record);live.add(record);
   }
   return {count:items.length-old,items:checked(items.sort((a,b)=>b.time-a.time))};
 }
 return Object.freeze({read,save,subscribe,merge});
}
