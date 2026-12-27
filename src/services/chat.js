// Validate before preview. Never include the bearer credential in visible metadata.
function serviceURL(address,model,credential){
 const raw=address.trim(),secret=credential.trim();
 if(!/^https:\/\//i.test(raw)||/[?#\\\s]/.test(raw)||!/^\S+$/.test(secret)||
    /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(model)||
    /[^\x21-\x7e]/.test(secret)||model.length>150)throw Error();
 const target=new URL(raw);
 if(target.protocol!=='https:'||target.username||target.password||
    decodeURIComponent(target.href).includes(secret)||model.includes(secret))throw Error();
 return target;
}

// Owns the active request, credential and history. Pages see only endpoint metadata.
function createChatService(transport){
 let active=null,session=null;
 function cancel(){
   if(active)active.abort();
   active=null;
 }
 function disconnect(){cancel();session=null}
 function connect(config){
   const {url,model,token}=config;
   const {host}=serviceURL(url,model,token);
   disconnect();
   session={url,model,token,history:[]};
   return Object.freeze({url,model,host});
 }
 function containsKey(text){return !!session&&text.includes(session.token)}
 async function send(content,once=null){
   const target=once||session;
   if(!target||active||content.includes(target.token))throw Error('invalid request');
   if(once)serviceURL(target.url,target.model,target.token);
   const controller=active=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),30000);
   const messages=[...(once?[]:target.history),{role:'user',content}];
   try{
     const res=await transport(target.url,{method:'POST',credentials:'omit',redirect:'error',
       cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal,
       headers:{'Content-Type':'application/json',Authorization:'Bearer '+target.token},
       body:JSON.stringify({model:target.model,messages})});
     if(!res.ok||res.redirected||Number(res.headers?.get('content-length'))>1048576)throw Error();
     const text=(await res.json()).choices?.[0]?.message?.content;
     if(active!==controller)return null;
     if(controller.signal.aborted||typeof text!=='string'||!text.trim()||
        text.length>9100||text.includes(target.token))throw Error();
     if(!once)target.history=[...messages,{role:'assistant',content:text}].slice(-12);
     return text;
   }catch{
     if(active===controller)throw Error('request failed');
     return null;
   }finally{
     clearTimeout(timeout);
     if(active===controller)active=null;
   }
 }
 return Object.freeze({connect,disconnect,cancel,send,containsKey,get busy(){return !!active}});
}
