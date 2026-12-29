// Exercise the same client factories without a DOM, disk storage or network.
const assert=require('node:assert/strict'), vm=require('node:vm');
const read=name=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../src',name+'.js'),'utf8');
const source=['models/mood','models/collection','repositories/collection','services/chat'].map(read).join('\n');
const {repo,chat,planRestore,sameContent,sameSavedRow}=vm.runInNewContext(source+'\n({repo:createCollectionRepository,chat:createChatService,planRestore,sameContent,sameSavedRow})',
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

 const zh={kind:'未寄信',text:'给 A🐈\n\n正文\nTo me',addr:3,time:1,tag:'原文'};
 const en={...zh,text:'To A🐈\n\n正文\nTo me',time:2};
 for(const [a,b] of [[zh,en],[en,zh]]){
   await records.save([a]);
   assert.equal(records.merge([b]).count,0);
   assert.deepEqual({...records.read()[0]},a);
   for(const changed of [{addr:0},{addr:undefined},{addr:2},{text:b.text+'!'},
     {text:b.text.replace('A','B')},{kind:'你'}]){
     assert.equal(records.merge([{...b,...changed}]).count,1);
   }
 }
 assert.ok(!sameContent({...zh,addr:0},{...en,addr:0}));
 assert.ok(!sameContent(zh,{...zh,addr:0}));
 assert.ok(!sameSavedRow(zh,{...zh,addr:0}));
 assert.ok(!sameSavedRow(zh,{...zh,tag:'另一份'}));
 assert.ok(!sameSavedRow(zh,{...zh,expires:200}));
 assert.ok(!sameContent({...zh,kind:'心情'},{...zh,kind:'心情',time:2}));
 const trashed={...en,expires:200},unique={...row,expires:300,pinned:true,archived:true};
 const expired={...row,text:'expired',expires:100};
 for(const selection of [[trashed,unique],[unique,trashed]]){
   const plan=planRestore([zh,trashed,unique,expired],[...selection,expired],100);
   assert.equal(plan.duplicates,1);assert.equal(plan.expired,1);
   assert.equal(plan.restore.length,1);assert.equal(plan.restore[0],unique);
   assert.equal(unique.expires,300);
 }
 const pair=[trashed,{...zh,expires:300}];
 assert.equal(planRestore(pair,pair,100).restore.length,1);
 assert.equal(planRestore([zh,...pair],pair,100).duplicates,2);
 await records.save([]);
 assert.equal(records.merge([en,zh]).count,1);
 const letters=many.map(r=>({...zh,text:zh.text+r.time,time:r.time}));
 await records.save(letters);
 assert.equal(records.merge(letters.map(r=>({...r,text:r.text.replace(/^给 /,'To ')}))).count,0);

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
