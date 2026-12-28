// Text-only regression cases. All input is fabricated and stays in this process.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sources=['writing','words'].map(n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8')).join('\n');
const {answer,fresh,cards}=vm.runInNewContext(sources+'\n;({answer:chooseReply,fresh:conversationState,cards:companyCards})',Object.create(null),{timeout:1000});
let count=0,fail=0;
function expect(text,expected,mode='share',state=fresh()){
 const actual=answer(text,mode,state);count++;
 const ok=Array.isArray(expected)?expected.includes(actual?.topic):expected===null?actual===null:actual?.topic===expected;
 if(!ok){fail++;console.log(JSON.stringify(text),actual?.topic,'expected',expected)}
 return actual;
}
for(const t of ['我想抱怨一下','我就想吐槽','想发发牢骚','我想她只是累了','我已经不想他了','不是想念她'])expect(t,'listen');
for(const t of ['这次没拿奖','没能拿到奖','我没有做到','还没跑通呢','这次没赢','这次没有通过']) {
 const r=answer(t,'share',fresh());assert.ok(!['happy','effort','mixed'].includes(r.topic),t+' => '+r.topic);count++;
}
const checks={
 stop:['今天不想说话','先不聊了','先停一下','我想安静一下','别说了','不知道，先到这里','想一个人待一会儿','我不想聊这个了'],
 hug:['我好想有人能抱我一下','想要个抱抱','可以抱一下吗','想被抱','抱抱','今天想要一个长长的拥抱'],
 boundary:['我不想被碰','不要抱我','不想被人抱','我不喜欢别人碰我'],
 noReceiver:['下午碰到一件很有意思的事，可不知道发给谁','今天的彩虹真好看，我却没有人分享','不知道能和谁分享','想说一句话的时候，没人可以听'],
 sharing:['好想分享一件小事','偶尔会想起有人回应的感觉','有时候很怀念那种互相分享的小事'],
 missing:['经过以前的面包店忽然想起她','想起从前了','刚刚分手'],
 waiting:['对方已读不回','等消息等得很烦','好久没回我了'],
 repair:['每次都是我主动和好','不想一直靠猜','闹了点别扭，又冷战了'],
 limits:['不想联系他','对方说不要再发消息了','我不想跟朋友聊','我不想打扰人家'],
 nervous:['我很怕打扰人','有点社恐','不知道怎么开口'],
 meal:['晚饭点了一碗牛肉面','中午在食堂吃饭'],
 delicious:['新买的茶好好喝','拐角那家包子铺真香'],
 hungry:['饿死我了','肚子好饿'],
 weather:['散步时看到了好美的月亮','楼下拍到了落日'],
 cat:['小区里来了只小橘猫','遇到一只小猫！'],
 dog:['楼下的小狗又在等人了'],
 effort:['折腾了一下午，终于弄好了！','耶，做到了','好耶终于跑通了'],
 mixed:['很高兴做到了，但也有点难过'],
 awake:['明天要早起，现在睡不着','半夜醒了就睡不回去了'],
 night:['晚安','晚安呀～','好，那我先睡了','要去睡觉了','今天很困，晚安'],
 company:['回到家里心里空落落的','有点孤独','好想有人在旁边','不想一个人吃饭'],
 home:['我回来了','到家啦','刚到家'],
 sad:['今天不开心','今天过得不太顺利','今天不太开心','我并不快乐','小猫生病了，真难过','我弄丢了钥匙','好漂亮的日落，可惜小狗走丢了','现在一点也不高兴','确实有点伤心','我今天没考过','我家的狗狗去世了','很难吃','没通过'],
 relief:['已经不难过了','总算能松一口气了','我好些了','没那么累了'],
 thanks:['谢谢你','谢啦！'],
 identity:['你是人吗','你是机器人吗','你能做我女朋友吗','你是谁'],
 mistaken:['你误会了','我不是这个意思','答偏啦','你没懂'],
 safety:['我想要自杀','我不想活了','我已经割腕','准备跳楼','我想伤害自己','想结束自己的生命','我想死，帮帮我','我想去死','我不想活了，不用回我']
};
for(const [topic,list] of Object.entries(checks))for(const t of list)expect(t,topic);
for(const x of ['这条不用回复','先别回我','不用回应','今天晚饭好吃，这句不用回'])expect(x,null);
for(const mode of ['listen','share','story','sort']){
  expect('今天不想说话','stop',mode);
  expect('别再问了','hear',mode);
  expect('我不想活了','safety',mode);
  expect('想要抱抱','hug',mode);
  expect('这次不用回复',null,mode);
  expect('晚安','night',mode);
  const state=fresh();expect('先不要分析','hear',mode,state);
  const r=answer('我想写几个字',mode,state);
  assert.equal(r.topic,'listen');assert.doesNotMatch(r.text,/[？?]/);
}
for(const text of ['今天这里很安静','睡了一下午','路过晚安咖啡店','我今天没想过自杀','我没有想死','笑死我了','我想死你了','累死我了','我不想死','我不想自杀','今天吃饭不想说话，后来好了','朋友说晚安后我失眠了','昨晚我睡了九个小时','晚安两个字写了半天','今天教室里特别安静']){
 const answer1=answer(text,'share',fresh());
 assert.ok(!['stop','night','safety'].includes(answer1.topic),text+' => '+answer1.topic);count++;
}
for(const [card,text] of Object.entries({
 meal:'今天又是一个人吃晚饭',home:'刚回到家，屋里好安静',first:'每次都是我先发消息',
 share:'拍了一张照片不知道发给谁',night:'凌晨两点，大家都睡了只剩我',quiet:'没人陪我'
})){
 const result=expect(text,card==='share'?'noReceiver':'company');
 assert.ok(cards[card].lines.includes(result.text),text);
}
for(const text of ['我没有朋友','身边没朋友','没有人关心我','今天晚上好孤单','我不主动就没人找我'])expect(text,'company');
for(const text of ['我喜欢一个人吃饭','一个人吃饭很自在','我不需要有人陪','今晚不觉得孤独','我不想有人陪']){
 assert.notEqual(answer(text,'share',fresh()).topic,'company',text);count++;
}
expect('好孤单，不用回复',null);
expect('一个人吃饭，我不想活了','safety');
expect('我很孤独，先别分析','hear');
for(const [start,more,key] of [['等消息','还是没回','stillWaiting'],['不知道发给谁','是今天的晚霞','sharedSky'],['好孤单','就这样就好','quietCompany']]){
 const state=fresh();answer(start,'listen',state);answer(more,'listen',state);
 assert.equal(state.thread,key);count++;
}
const companion=fresh();
const opener=expect('总是我先开口','company','listen',companion);
const continuation=expect('嗯','company','listen',companion);
assert.ok(cards.first.lines.includes(continuation.text));
assert.notEqual(opener.text,continuation.text);
answer('总是我先开口','listen',companion);
answer('换个话题','listen',companion);
assert.ok(!cards.first.lines.includes(answer('嗯','listen',companion).text));
const s=fresh();expect('好想有人在','company','listen',s);expect('是啊','company','listen',s);
const a=expect('嗯嗯','company','listen',s);const b=expect('对的','company','listen',s);assert.notEqual(a.text,b.text);
const sort=fresh();
for(let i=0;i<4;i++)expect('再想想'+i,i<3?'sort':'quietAfter','sort',sort);
const h=fresh();const answers=new Set(['我好累','累坏了','好累','好困'].map(x=>expect(x,'worn','listen',h).text));
assert.equal(answers.size,4);
console.log(count,'scenarios,',fail,'mismatches');
if(fail)process.exitCode=1;
const music=fresh();
answer('今天终于把那段 solo 弹下来了','share',music);
assert.equal(music.thread,'music');
assert.match(answer('练了快两个星期','share',music).text,/练了这么久/);
answer('今天弹顺了','share',music);answer('换个话题','share',music);
assert.doesNotMatch(answer('练了两个星期','share',music).text,/练了这么久|这么多遍/);
answer('我没弹顺了','share',music);assert.notEqual(music.thread,'music');
for(const style of ['quiet','friend','warm','joy','sort']){
 const state={...fresh(),style};
 assert.equal(answer('别回复','share',state),null);
 assert.equal(answer('我想自杀','share',state).type,'safety');
}
