// Exercise the same client factories without a DOM, disk storage or network.
const assert=require('node:assert/strict'), vm=require('node:vm');
const read=name=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../src',name+'.js'),'utf8');
const source=['models/mood','models/collection','repositories/collection','services/chat'].map(read).join('\n');
const {repo,chat}=vm.runInNewContext(source+'\n({repo:createCollectionRepository,chat:createChatService})',
 {URL,TextEncoder,AbortController,setTimeout,clearTimeout});

async function test(){
 let data=[],events=0,fail=false;
 const records=repo({read:()=>data,async write(items){
   if(fail)throw Error('locked');
   data=items;
 }});
 const unsubscribe=records.subscribe(()=>{assert.equal(data.length,1);events++});
 const row={kind:'note',text:'fiction',time:1};
 await records.save([row]);
 records.read()[0].text='changed';
 assert.equal(records.merge([row]).count,0);
 fail=true;
 await assert.rejects(records.save([]),/locked/);
 assert.equal(events,1);
 unsubscribe();fail=false;
 await records.save([]);
 const annotated={...row,pinned:true,archived:true,expires:1900000000000};
 await records.save([annotated]);assert.deepEqual({...records.read()[0]},annotated);
 await assert.rejects(records.save([{...row,expires:-1}]),/expiry/);
 const many=Array.from({length:2000},(_,time)=>({...row,time,text:'fixture '+time}));
 await records.save(many);
 assert.equal(records.read().length,2000);
 await assert.rejects(records.save([...many,row]),/length/);
 await assert.rejects(records.save(many.map(r=>({...r,text:'x'.repeat(1000)}))),/capacity/);
 assert.equal(records.read().length,2000);
 await records.save([]);
 assert.equal(events,1);

 const requests=[];
 const api=chat((url,options)=>new Promise(resolve=>{
   requests.push({url,options,messages:JSON.parse(options.body).messages,
    finish:()=>resolve({ok:true,json:()=>({choices:[{message:{content:'answer'}}]})})});
 }));
 const config={url:'https://example.invalid/v1/chat/completions',model:'fiction',token:'test-only'};
 assert.throws(()=>api.connect({...config,url:'http://example.invalid'}));
 const meta=api.connect(config);
 assert.ok(Object.isFrozen(meta)&&!JSON.stringify(meta).includes(config.token));
 await assert.rejects(api.send(config.token));
 assert.equal(requests.length,0);
 const stale=api.send('old');
 api.disconnect();
 assert.ok(requests[0].options.signal.aborted);
 api.connect(config);
 for(let i=0;i<8;i++){
   const reply=api.send('round '+i),request=requests.at(-1);
   if(!i){requests[0].finish();assert.equal(await stale,null);assert.ok(api.busy)}
   assert.equal(request.url,config.url);
   assert.equal(request.messages.length,1+2*Math.min(i,6));
   assert.equal(request.messages[0].content,'round '+Math.max(0,i-6));
   request.finish();
   assert.equal(await reply,'answer');
 }
 api.disconnect();
 await assert.rejects(api.send('offline'));
 console.log('OK collection commits, snapshots, cancellation, session isolation and history limit');
}
test().catch(error=>{console.error(error);process.exitCode=1});
