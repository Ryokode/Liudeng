// Only explicit setup creates a local profile. Its schema and authenticated
// context are distinct from exports, drafts and the file shared over WebDAV.
const autoFormat='liudeng-auto-1',autoLimit=131072;
function autoCipher(iv,part){
 return {name:'AES-GCM',iv,additionalData:encoder.encode(autoFormat+'/'+part)};
}
function autoParts(box){
 if(!box||typeof box!=='string'||box.length>autoLimit)throw Error('profile');
 const obj=JSON.parse(box);
 if(obj.format!==autoFormat||Object.keys(obj).length!==3)throw Error('profile');
 const iv=from64(obj.iv),data=from64(obj.data);
 if(iv.length!==12||data.length<18)throw Error('profile');
 return {iv,data};
}
async function importSyncKey(bytes){
 if(bytes.length!==32)throw Error('profile');
 return crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['encrypt','decrypt']);
}
// Derive the same cloud key as a manual sync. Keep only the non-extractable
// live key and a sealed copy, never the sync passphrase or raw bytes.
async function prepareAuto(localKey,config,password,salt,cached=null){
 let bytes;
 if(cached){
   if(to64(cached.salt)!==to64(salt)||cached.bytes?.length!==32)throw Error('keyChanged');
   bytes=cached.bytes.slice();
 }else{
   const seed=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
   bytes=new Uint8Array(await crypto.subtle.deriveBits(backupParams(salt),seed,256));
 }
 try{
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const sealed=await crypto.subtle.encrypt(autoCipher(iv,'key'),localKey,bytes);
   const keys={salt,key:await importSyncKey(bytes)};
   return {config,keys,wrapped:{iv:to64(iv),data:to64(new Uint8Array(sealed))}};
 }finally{bytes.fill(0)}
}
async function sealAuto(localKey,{config,keys,wrapped},seen){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const clear=encoder.encode(JSON.stringify({config,salt:to64(keys.salt),wrapped,seen}));
 try{
   const data=await crypto.subtle.encrypt(autoCipher(iv,'profile'),localKey,clear);
   const box=JSON.stringify({format:autoFormat,iv:to64(iv),data:to64(new Uint8Array(data))});
   if(box.length>autoLimit)throw Error('profile');
   return box;
 }finally{clear.fill(0)}
}
async function openAuto(localKey,box){
 const {iv,data}=autoParts(box);
 const clear=new Uint8Array(await crypto.subtle.decrypt(autoCipher(iv,'profile'),localKey,data));
 const decoder=new TextDecoder('utf-8',{fatal:true});
 let value;
 try{value=JSON.parse(decoder.decode(clear))}finally{clear.fill(0)}
 const {config:{url,auth},wrapped,seen}=value;
 const login=decoder.decode(from64(auth)),split=login.indexOf(':');
 if(split<1||!url.endsWith('/'+syncFile))throw Error('profile');
 const config=webDAVConfig(url.slice(0,-syncFile.length),login.slice(0,split),login.slice(split+1));
 const salt=from64(value.salt),nonce=from64(wrapped.iv),payload=from64(wrapped.data);
 if(config.url!==url||config.auth!==auth||salt.length!==16||nonce.length!==12||payload.length!==48||
    !Array.isArray(seen)||seen.length>2*countMax||
    seen.some((n,i)=>!Number.isSafeInteger(n)||n<0||n>9000000000000||(i&&n<=seen[i-1])))throw Error('profile');
 const bytes=new Uint8Array(await crypto.subtle.decrypt(autoCipher(nonce,'key'),localKey,payload));
 try{return {config,keys:{key:await importSyncKey(bytes),salt},wrapped,seen}}
 finally{bytes.fill(0)}
}
