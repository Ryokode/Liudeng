// Writes are observable only after a successful commit. Callers receive clean copies.
function createCollectionRepository(store){
 const listeners=new Set();
 function read(){return checked(store.read())}
 async function save(records,guard){
   await store.write(checked(records),guard);
   for(const notify of listeners)notify();
 }
 function subscribe(notify){
   listeners.add(notify);
   return ()=>listeners.delete(notify);
 }
 function merge(incoming){
   const snapshot=read(),plan=planImport(snapshot,checked(incoming));
   async function commit(choices){
     const current=read();
     if(current.length!==snapshot.length||current.some((row,i)=>!sameSavedRow(row,snapshot[i])))throw Error('changed');
     const result=plan.resolve(choices);
     if(result.count||result.replaced)await save(result.items);
     return result;
   }
   return {...plan,commit};
 }
 return Object.freeze({read,save,subscribe,merge});
}
