// Only confirmed selections enter storage. No messages, drafts or searches are saved automatically.
const sizeMax=1800000,countMax=2000,encoder=new TextEncoder();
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
 if(encoder.encode(JSON.stringify(clean)).length>sizeMax)throw Error('capacity');
 return clean;
}
function same(a,b){return a.text===b.text&&a.kind===b.kind&&(a.kind!==moodKind||a.time===b.time)}
