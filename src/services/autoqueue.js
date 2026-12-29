// One foreground timer and at most one transfer per unlocked collection.
// A failed login, unknown write or unrecognized file needs manual review.
function createAutoQueue({eligible,execute,report,justChecked=false}){
 const period=120000,backoff=[30000,120000,300000];
 let timer=null,task=null,stopped=false,failures=0,retryAt=0;
 let last=justChecked?Date.now():0,next=Date.now()+(justChecked?period:1500);
 function arm(){
   clearTimeout(timer);timer=null;
   if(stopped||task||!eligible())return;
   timer=setTimeout(run,Math.max(0,Math.max(next,retryAt)-Date.now()));
 }
 function pause(){
   clearTimeout(timer);timer=null;
   if(task)task.abort();
 }
 function stop(){stopped=true;pause()}
 function wake(resumed=false){
   if(stopped)return;
   if(!eligible())return pause();
   if(resumed)next=Math.min(next,Math.max(last+30000,Date.now()+1500));
   arm();
 }
 function edited(){
   if(stopped)return;
   next=Date.now()+4000;
   pause();arm();
 }
 async function run(){
   timer=null;
   if(stopped||task||!eligible())return;
   task=new AbortController();
   const {signal}=task;
   report('busy');
   try{
     const pending=await execute(signal);
     if(signal.aborted)return;
     last=Date.now();next=last+period;failures=retryAt=0;
     report('done',{pending,last});
   }catch(error){
     if(signal.aborted)return;
     const reason=error?.message;
     if(reason==='busy'){
       next=Date.now()+4000;report('waiting');
     }else if(['network','timeout','rate','remoteChanged'].includes(reason)&&failures<backoff.length){
       retryAt=Date.now()+backoff[failures++];next=retryAt;report('retry',{reason});
     }else{
       stopped=true;report('stopped',{reason});
     }
   }finally{
     if(signal.aborted&&!stopped)report('waiting');
     task=null;arm();
   }
 }
 arm();
 return {wake,edited,pause,stop};
}
