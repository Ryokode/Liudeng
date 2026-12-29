const format='liudeng-1';
function to64(bytes){
 let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)
}
function from64(s){
 if(typeof s!=='string'||s.length>2600000)throw Error('invalid');
 const raw=atob(s),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return bytes;
}
function backupParams(salt){
 return {name:'PBKDF2',hash:'SHA-256',salt,iterations:600000};
}
async function backupKey(password,salt){
 const seed=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey(backupParams(salt),seed,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(records,password){
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const key=await backupKey(password,salt);
 return sealWithKey(records,key,salt);
}
async function sealWithKey(records,key,salt){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(checked(records))));
 return JSON.stringify({format,salt:to64(salt),iv:to64(iv),data:to64(new Uint8Array(data))});
}
async function unseal(str,password){
 return (await readSealed(str,password)).items;
}
function sealedParts(str,strict=false){
 if(str.length>2700000)throw Error('large');
 const obj=JSON.parse(str);
 if(obj.format!==format||(strict&&Object.keys(obj).length!==4))throw Error('format');
 const salt=from64(obj.salt),iv=from64(obj.iv),data=from64(obj.data);
 if(iv.length!==12||salt.length!==16||data.length<18||data.length>sizeMax+16)throw Error('invalid');
 return {salt,iv,data};
}
async function readSealed(str,password,{strict=false,cached=null}={}){
 const {salt,iv,data}=sealedParts(str,strict);
 if(cached&&to64(cached.salt)!==to64(salt))throw Error('keyChanged');
 const key=cached?cached.key:await backupKey(password,salt);
 const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,data);
 const raw=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(clear));
 const items=checked(raw);
 // A sync may write the file back. Never drop unknown future fields,
 // noncanonical values or trash by applying a lossy import conversion.
 if(strict&&raw.some((row,i)=>row.expires||
   Object.keys(row).some(key=>!Object.hasOwn(items[i],key)||items[i][key]!==row[key])))throw Error('cloudFormat');
 return {items,key,salt};
}
