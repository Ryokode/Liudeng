const run=require('./browser.cjs');
const assert=require('node:assert/strict');
run(async({ev,load,resize,wait,shot,fit})=>{
  await resize(1080,720);await load('out/Windows/Liudeng.html');
  const stats=()=>ev(`(()=>{
   const list=document.getElementById('entries'), last=list.lastElementChild;
   return [list.scrollHeight,list.clientHeight,list.scrollTop,Math.ceil(last.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom)]
  })()`);
  for(const [w,h] of [[1080,720],[1440,900],[390,844],[320,568]]){
    await resize(w,h);
    await ev(`(()=>{for(let i=0;i<10;i++){ const t=document.getElementById('message');t.value='今天的内容，第 '+i+' 段。天色有点晚了，刚从便利店拎了面包回来。';t.oninput();document.getElementById('say').click()}})()`);
    await wait(40);await fit();
    const result=await stats();console.log(w,h,result);
    await shot('long-'+w,.55);
    if(process.argv.includes('--check'))assert.ok(result[3]<=2,'last entry should stay visible');
  }
}).catch(e=>{console.error(e.message);process.exitCode=1});
