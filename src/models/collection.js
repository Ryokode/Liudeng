// Only confirmed selections enter storage. No messages, drafts or searches are saved automatically.
const sizeMax=1800000,countMax=2000,encoder=new TextEncoder();
function collectionBytes(items){return encoder.encode(JSON.stringify(items)).length}
function checked(a){
 if(!Array.isArray(a)||a.length>countMax)throw Error('length');
 for(const v of a){
   if(!v||typeof v!=='object'||typeof v.text!=='string'||!v.text.trim()||v.text.length>9100||
      typeof v.kind!=='string'||v.kind.length>32||!Number.isSafeInteger(v.time)||v.time<0||v.time>9000000000000)throw Error('invalid');
 }
 const clean=a.map(({text,kind,time,tag,addr,pinned,archived,expires})=>{
   const row={text,kind,time};
   if(pinned===true)row.pinned=true;
   if(archived===true)row.archived=true;
   if(expires!==undefined){
     if(!Number.isSafeInteger(expires)||expires<=0||expires>9000000000000)throw Error('expiry');
     row.expires=expires;
   }
   if(tag!==undefined){
     if(typeof tag!=='string'||tag.length>32)throw Error('tag');
     if(tag.trim())row.tag=tag.trim();
   }
   if(kind==='未寄信'&&Number.isInteger(addr)&&addr>=0&&addr<=64)row.addr=addr;
   return row;
 });
 if(collectionBytes(clean)>sizeMax)throw Error('capacity');
 return clean;
}
function same(a,b){return a.text===b.text&&a.kind===b.kind&&(a.kind!==moodKind||a.time===b.time)}

// Editing a selected row needs a stricter match than deduplication.
function sameSavedRow(a,b){
 return same(a,b)&&a.time===b.time&&a.expires===b.expires&&a.addr===b.addr&&a.tag===b.tag&&
   a.pinned===b.pinned&&a.archived===b.archived;
}

// Only the generated salutation is localized. A line typed into the body
// (including a legacy letter without addr) must never be guessed from prose.
function letterHeading(record,bodyLimit=Infinity){
 const match=record.text.match(/^(?:给|To) ([^\r\n]{1,64})\n\n/);
 // Only the editor may split an oversized legacy letter to fit the page.
 const legacy=record.addr===undefined&&record.text.length>bodyLimit;
 return match&&(match[1].length===record.addr||legacy)?match:null;
}
function sameContent(a,b){
 if(a.kind!=='未寄信'||b.kind!=='未寄信')return same(a,b);
 if(a.text===b.text)return a.addr===b.addr||a.addr===undefined||b.addr===undefined;
 if(!a.addr||a.addr!==b.addr||a.text[0]===b.text[0])return false;
 const left=letterHeading(a),right=letterHeading(b);
 return !!left&&!!right&&left[1]===right[1]&&a.text.slice(left[0].length)===b.text.slice(right[0].length);
}

// Narrow bulk comparisons to possible matches. Only sameContent decides
// equality, including whether the prefix really belongs to the address.
function indexSaved(items){
 const groups=new Map();
 function group(item){
   const key=item.kind==='未寄信'?item.text.replace(/^(?:给|To) /,''):item.text;
   if(!groups.has(key))groups.set(key,[]);
   return groups.get(key);
 }
 function add(item){group(item).push(item)}
 for(const item of items)if(!item.expires)add(item);
 return {add,has:item=>group(item).some(x=>sameContent(x,item))};
}

// An edit keeps its creation time. A matching time and civil day are only a
// reason to ask, never enough to replace a check-in without a choice.
function planImport(local,incoming){
 const live=indexSaved(local),moods=new Map(),additions=[],conflicts=[];
 const keyFor=row=>{
   const mood=moodDetails(row);
   return mood&&mood.day+'/'+row.time;
 };
 for(const [index,row] of local.entries()){
   const key=!row.expires&&keyFor(row);
   if(!key)continue;
   if(!moods.has(key))moods.set(key,{index,local:[],variants:new Set()});
   moods.get(key).local.push(row);
 }
 let duplicates=0;
 for(const row of incoming){
   if(row.expires)continue;
   // An exact match still counts as a version in the backup. Count the
   // different texts before deduplicating so input order cannot affect safety.
   const group=moods.get(keyFor(row));
   if(group)group.variants.add(row.text);
   if(live.has(row)){duplicates++;continue}
   live.add(row);
   if(group)conflicts.push({group,row});
   else additions.push(row);
 }
 // Previous versions could already contain several variants. Do not
 // guess which entry to replace in a many-to-one or one-to-many match.
 const candidates=conflicts.map(({group,row})=>({
   local:group.local,backup:row,
   replaceable:group.local.length===1&&group.variants.size===1
 }));
 function resolve(choices=[]){
   const items=local.concat(additions);
   let replaced=0;
   conflicts.forEach(({group,row},i)=>{
     if(choices[i]==='both')items.push(row);
     if(choices[i]==='backup'){
       if(!candidates[i].replaceable)throw Error('ambiguous');
       const {index}=group,{pinned,archived}=local[index];
       items[index]={...row,pinned,archived};replaced++;
     }
   });
   return {count:items.length-local.length,replaced,items:checked(items.sort((a,b)=>b.time-a.time))};
 }
 return {count:additions.length,duplicates,conflicts:candidates,resolve};
}

function planRestore(items,targets,now){
 const live=indexSaved(items),restore=[];
 let expired=0,duplicates=0;
 for(const item of targets){
   if(!item.expires||item.expires<=now){expired++;continue}
   if(live.has(item)){duplicates++;continue}
   restore.push(item);live.add(item);
 }
 return {restore,expired,duplicates};
}
