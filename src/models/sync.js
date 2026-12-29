// A cloud file is a normal encrypted collection. There are no deletion
// markers in that format, so absence on one device never authorizes removal.
function planSync(localRows,remoteRows){
 const local=checked(localRows),remote=checked(remoteRows);
 if(remote.some(x=>x.expires))throw Error('cloudFormat');
 const downloads=[],uploads=[],conflicts=[];
 const used=new Set(),paired=new Set(),identical=new Map(),byText=new Map(),byEdit=new Map();
 const edits=row=>[moodKind,dayNoteKind].includes(row.kind)?row.kind+'/'+row.time:'';
 const textKey=row=>row.kind==='未寄信'?row.text.replace(/^(?:给|To) /,''):row.text;
 const add=(map,key,i)=>{
   if(!map.has(key))map.set(key,[]);
   map.get(key).push(i);
 };
 const pair=(i,j)=>{used.add(i);paired.add(j)};
 let skipped=0,common=0;
 const trashed=local.filter(r=>r.expires);
 const removed=indexSaved(trashed.map(({expires,...row})=>row));
 const removedEdits=new Set(trashed.map(edits).filter(Boolean));
 local.forEach((row,i)=>{
   if(row.expires)return;
   add(identical,JSON.stringify(row),i);add(byText,textKey(row),i);
   if(edits(row))add(byEdit,edits(row),i);
 });
 // Reserve exact matches first. This is important after "keep both": neither
 // member of an existing pair should look like a fresh edit on the next sync.
 remote.forEach((row,j)=>{
   const i=identical.get(JSON.stringify(row))?.pop();
   if(i!==undefined){pair(i,j);common++}
 });
 function compare(i,j,canCopy){
   pair(i,j);
   const here=local[i],there=remote[j];
   if(!canCopy&&here.tag===there.tag&&here.pinned===there.pinned&&here.archived===there.archived){
     common++;return;
   }
   conflicts.push({here,there,i,j,canCopy});
 }
 remote.forEach((row,j)=>{
   if(paired.has(j))return;
   const candidates=byText.get(textKey(row))||[];
   const i=candidates.find(i=>!used.has(i)&&sameContent(local[i],row));
   if(i!==undefined)compare(i,j,false);
 });
 remote.forEach((row,j)=>{
   if(paired.has(j))return;
   if(removed.has(row)||removedEdits.has(edits(row))){skipped++;return}
   const i=byEdit.get(edits(row))?.find(i=>!used.has(i));
   if(i!==undefined)compare(i,j,true);
   else downloads.push(row);
 });
 local.forEach((row,i)=>{if(!row.expires&&!used.has(i))uploads.push(row)});
 function resolve({receive=true,send=true,choices=[]}={}){
   const here=local.slice(),there=remote.slice();
   let pulled=0,pushed=0;
   const selected=(rows,choice)=>rows.filter((row,i)=>choice===true||choice?.has?.(i));
   here.push(...selected(downloads,receive));
   there.push(...selected(uploads,send));
   conflicts.forEach(({here:a,there:b,i,j,canCopy},n)=>{
     switch(choices[n]){
       case 'here':there[j]=a;pushed++;break;
       case 'there':here[i]=b;pulled++;break;
       case 'both':
         if(!canCopy)throw Error('ambiguous');
         here.push(b);there.push(a);break;
       case undefined:case 'skip':break;
       default:throw Error('ambiguous');
     }
   });
   const sorted=rows=>checked(rows.sort((a,b)=>b.time-a.time));
   return {local:sorted(here),remote:sorted(there),pulled,pushed,
     incoming:here.length-local.length,outgoing:there.length-remote.length};
 }
 const reserved=new Set(trashed.map(row=>row.time));
 used.forEach(i=>reserved.add(local[i].time));
 paired.forEach(j=>reserved.add(remote[j].time));
 return {downloads,uploads,conflicts,common,skipped,resolve,reserved};
}

// Creation times survive edits and are only used to veto automatic adds.
// Include *both* sides, even unselected entries and trash. This prevents a
// later poll from undoing a manual exclusion or restoring a removed copy.
function syncBaseline(local,remote,earlier=[]){
 const times=new Set([...local,...remote].map(row=>row.time));
 // Keep recent exclusions if a record disappears on both sides and then
 // returns in a stale copy. Current entries always take priority.
 for(let i=earlier.length-1;i>=0&&times.size<2*countMax;i--)times.add(earlier[i]);
 return [...times].sort((a,b)=>a-b);
}
function automaticSelection(plan,seen){
 const held=new Set([...seen,...plan.reserved]),candidates=new Set();
 for(const {time} of [...plan.uploads,...plan.downloads]){
   if(candidates.has(time))held.add(time);
   candidates.add(time);
 }
 const select=rows=>new Set([...rows.keys()].filter(i=>!held.has(rows[i].time)));
 const send=select(plan.uploads),receive=select(plan.downloads);
 const pending=plan.uploads.length-send.size+plan.downloads.length-receive.size+plan.conflicts.length;
 return {send,receive,pending};
}
