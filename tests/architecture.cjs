// Exercise the same client factories without a DOM, disk storage or network.
const assert=require('node:assert/strict'), vm=require('node:vm');
const read=name=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../src',name+'.js'),'utf8');
const source=['models/mood','models/collection','repositories/collection','services/chat'].map(read).join('\n');
const {repo,chat,planRestore,sameContent,sameSavedRow}=vm.runInNewContext(source+'\n({repo:createCollectionRepository,chat:createChatService,planRestore,sameContent,sameSavedRow})',
 {URL,TextEncoder,AbortController,setTimeout,clearTimeout});

async function test(){
 const {moodTrend}=vm.runInNewContext(read('models/mood')+';({moodTrend})');
 const entry=(d,kind='开心')=>({text:d+' · '+kind,kind:'心情',time:1});
 const series=[entry('2024-02-29'),entry('2024-03-01'),entry('2024-03-01','疲惫'),
   entry('2024-03-02'),{...entry('2024-03-01'),expires:1},entry('2024-02-30')];
 const month=moodTrend(series,'2024-03-01','month','2024-03-01');
 assert.deepEqual([...month.counts],[1,0,0,1,0]);
 assert.equal(month.previousUntil,'2024-02-01');assert.equal(month.prior[0],0);
 assert.equal(month.days.size,1);assert.equal(month.bins.length,5);
 const week=moodTrend(series,'2024-03-01','week','2024-03-31');
 assert.equal(week.start,'2024-02-26');assert.equal(week.end,'2024-03-03');
 assert.deepEqual([...week.counts],[3,0,0,1,0]);
 assert.equal(moodTrend(series,'2024-03-30','month','2024-03-30').previousUntil,'2024-02-29');
 assert.equal(moodTrend([],'2025-01-01','week','2025-01-01').start,'2024-12-30');
 assert.equal(moodTrend([],'2025-02-01','month','2025-04-01').bins.length,4);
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
 const exact=Array.from({length:200},(_,time)=>({...row,time,text:'星'.repeat(2980)}));
 exact.push({...row,text:'x'});
 exact.at(-1).text+='x'.repeat(1800000-Buffer.byteLength(JSON.stringify(exact)));
 await records.save(exact);assert.equal(Buffer.byteLength(JSON.stringify(records.read())),1800000);
 exact.at(-1).text+='x';await assert.rejects(records.save(exact),/capacity/);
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

 const local={kind:'心情',time:200,text:'2026-10-01 · 安心\n散步回来',tag:'现在',pinned:true,archived:true};
 const before={kind:'心情',time:200,text:'2026-10-01 · 平常\n散步',tag:'旧版'};
 await records.save([local]);
 const review=records.merge([before,before,{...local,tag:'从前'},{...before,expires:300}]);
 assert.equal(review.count,0);assert.equal(review.duplicates,2);assert.equal(review.conflicts.length,1);
 // If the backup also contains the local text, it represents two versions.
 // Replacing one with the other would drop an entry on each reimport.
 for(const incoming of [[before,local],[local,before],[before,before,local]]){
   const mixed=records.merge(incoming);
   assert.equal(mixed.conflicts[0].replaceable,false);
   assert.throws(()=>mixed.resolve(['backup']),/ambiguous/);
   assert.equal(mixed.resolve(['both']).items.length,2);
 }
 assert.equal(records.merge([before,before]).conflicts[0].replaceable,true);
 assert.deepEqual({...review.resolve().items[0]},local);
 assert.equal(review.resolve(['both']).count,1);
 assert.equal(records.merge([{...before,time:201}]).count,1);
 assert.equal(records.merge([{...before,text:'2026-10-02 · 平常'}]).count,1);
 assert.equal(records.merge([{...before,text:'unsupported legacy text'}]).count,1);
 assert.equal(records.merge([before,{...before,text:before.text+'!'}]).conflicts[0].replaceable,false);
 await records.save([{...local,tag:'另外的标签'}]);
 await assert.rejects(review.commit(['backup']),/changed/);
 assert.equal(records.read()[0].tag,'另外的标签');
 await records.merge([before]).commit(['backup']);
 assert.deepEqual({...records.read()[0]},{...before,pinned:true,archived:true});
 await records.merge([local]).commit(['both']);
 assert.equal(records.read().length,2);assert.equal(records.merge([local,before]).conflicts.length,0);
 const ambiguous=records.merge([{...before,text:before.text+'!'}]);
 assert.throws(()=>ambiguous.resolve(['backup']),/ambiguous/);
 await records.save([{...local,expires:300}]);
 assert.equal(records.merge([before]).count,1);
 await records.save([local,...many.slice(1)]);
 const full=records.merge([before]);
 assert.throws(()=>full.resolve(['both']),/length/);
 await assert.rejects(full.commit(['both']),/length/);
 assert.deepEqual({...records.read()[0]},local);
 assert.equal(full.resolve(['backup']).items.length,2000);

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
