// Voluntary, fictional conversation practice. No names, accounts or send action.
const scenes=()=>([
 {title:tr('遇到不太熟的同学'),context:tr('下课后一起往楼下走，刚巧同路。'),short:tr('你也往这边走呀？'),specific:tr('你也从这个门走吗？我最近才发现从这儿出去近好多。'),
  yes:[tr('嗯，我平常都走这边。'),tr('早知道我也走这条了。')],busy:[tr('我得赶去另一栋楼，先走啦。'),tr('好，回头见。')]},
 {title:tr('在活动现场排队'),context:tr('你们站在同一列队伍里，前面刚换了一张海报。'),short:tr('新换这张还挺好看的。'),specific:tr('我本来没打算买的，看见实物又有点心动了。你也是来看这个的吗？'),
  yes:[tr('是啊，我刚才在那边转了一圈才过来的。'),tr('我还没逛到那边，等会儿去看看。')],busy:[tr('嗯，我在回消息。'),tr('好，你先忙。')]},
 {title:tr('分享一个小发现'),context:tr('今天路过一家店，看到一件你觉得对方可能也会喜欢的小事。'),short:tr('这家店的猫咪店长上班啦。'),specific:tr('刚看见这家小店门口站了只猫，坐得跟店长似的，感觉你会喜欢。'),
  yes:[tr('哈哈哈，店长今天上班呢。'),tr('看门五分钟，睡觉两小时。')],busy:[tr('哈哈，我这会儿有点忙，等下再看。'),tr('好呀，先忙你的。')]},
 {title:tr('想找个人吃顿饭'),context:tr('挑一个你也愿意自己去的地方，让对方有时间考虑。'),short:tr('这周有空一起吃个饭吗？'),specific:tr('我周四傍晚想去试试新开的那家面馆，要不要一起？不方便也没关系。'),
  yes:[tr('行呀，几点？'),tr('六点左右怎么样？也可以等你忙完。')],busy:[tr('最近排得太满了，下次吧。'),tr('行呀，那我先去尝尝。')]},
 {title:tr('想有人听我说会儿'),context:tr('选一个让你觉得踏实、愿意互相听听的人。先给对方一个选择。'),short:tr('你现在方便听我说两句吗？'),specific:tr('今天心里有点堵，想找人聊十分钟。你有空吗？听我说说就好，不用帮我想办法。'),
  yes:[tr('行，你说。'),tr('谢谢。事情有点乱，我从最后那一小段开始说吧。')],busy:[tr('今天实在有点累，可能听不太进去。'),tr('明白，你先歇会儿。')]},
 {title:tr('有分歧，想缓一缓'),context:tr('只适合双方都愿意继续沟通的时候。可以先说明自己的节奏。'),short:tr('我想先缓一会儿，晚点再聊这件事，可以吗？'),specific:tr('这件事我挺在意的，怕现在说会太冲。我们先歇会儿，晚饭后再接着说，好吗？'),
  yes:[tr('行，那晚点聊。'),tr('好，我也会想想自己最想说清楚的是什么。')],busy:[tr('今晚不想聊这件事。'),tr('好，今天先到这儿。')]}
]);
function startPractice(){
 const grid=el('div','quickGrid');
 scenes().forEach(example=>grid.append(button(example.title,()=>practiceScene(example),'secondary')));
 modal(tr('先练一句'),tr('选一个虚构场景，试试怎么开口或收尾。这里不会读取联系人，也没有发送按钮。'),grid,
       el('small','',tr('只在双方都愿意联系时开口。如果对方说过不想联系，就留在草稿里。')));
 bottom(button(tr('今天先算了'),dismiss,'secondary'));
}
function practiceScene(scene){
 const area=el('textarea','practiceLine');area.id='practiceLine';area.value=scene.short;area.maxLength=320;
 area.spellcheck=false;area.autocomplete='off';area.setAttribute('aria-label',tr('开场白草稿，随时可修改'));
 const options=el('div','between'),lineLabel=el('label','',tr('你的开场白'));lineLabel.htmlFor=area.id;
 const wording=button(tr('说得具体些'),()=>{
    const planned=area.value===scene.short?scene.specific:scene.short;
    if(area.value!==scene.short&&area.value!==scene.specific&&area.value.trim())return;
    area.value=planned;wording.textContent=planned===scene.short?tr('说得具体些'):tr('短一点');
    clearResult();changed();
 });
 options.append(lineLabel,wording);
 const branches=el('div','pills paths'),card=el('section','practiceReply');
 card.setAttribute('aria-live','polite');card.hidden=true;
 const save=button(tr('放进未寄信'),()=>insertPractice(area.value.trim()),'primary');save.id='intoLetter';
 const variants=[['yes',tr('愿意聊')],['busy',tr('正忙')],['silent',tr('没回音')],['decline',tr('不想联系')]];
 function clearResult(){
   card.hidden=true;card.replaceChildren();
   for(const b of branches.children)press(b,false);
 }
 function changed(){
   const empty=!area.value.trim();
   save.disabled=empty;
   wording.disabled=!!area.value.trim()&&area.value!==scene.short&&area.value!==scene.specific;
   for(const b of branches.children)b.disabled=empty;
 }
 area.oninput=()=>{clearResult();changed()};
 for(const [name,label] of variants){
   const b=button(label,()=>{
     clearResult();press(b,true);card.hidden=false;
     if(scene[name]){
       const [their,ours]=scene[name];
       card.append(el('small','',tr('对方可能会说')),el('p','sample',their),
                   el('small','',name==='busy'?tr('可以这样收住'):tr('你可以这样接')),el('p','sample ours',ours));
     }else if(name==='silent'){
       card.append(el('h3','',tr('先让话停在这里。')),el('p','',tr('还没等到回应，可以暂时去忙自己的事。没必要补发一句解释，也不用替对方猜原因。')));
     }else{
       card.append(el('h3','',tr('尊重这句话，就停在这里。')),el('p','',tr('不再发消息。还没说完的那部分，可以写给自己，留在未寄信里。')));
     }
     card.scrollIntoView({block:'nearest'});
   },'');b.dataset.path=name;press(b,false);branches.append(b);
 }
 modal(scene.title,el('p','muted',scene.context),options,area,el('small','',tr('试一种可能的回应 · 仅为虚构示例')),branches,card);
 bottom(button(tr('换个场景'),startPractice),button(tr('到这里就好'),dismiss),save);
}
function insertPractice(text){
 if(!text)return;
 const old=letter.value,combined=old?old+'\n\n'+text:text;
 if(combined.length>letter.maxLength)return toast(tr('信纸放不下这句话，请先把原草稿整理好'));
 const insert=()=>{
   if(!old&&!to.value)chooseLetter('reach');
   letter.value=combined;letterChanged();page('write');
   letter.focus({preventScroll:true});letter.setSelectionRange(combined.length,combined.length);
   letter.scrollTop=letter.scrollHeight;
   toast(tr('留在了未寄信里，没有发送'));
 };
 if(old||to.value){
   const previous=[...$('modalActions').children];
   const summary=el('p','appendNote',tr('未寄信里已有草稿，继续会把这句话加在原文末尾。'));
   const restore=()=>{summary.remove();bottom(...previous)};
   const ok=button(tr('追加到信纸'),()=>{dismiss();insert()},'primary');
   $('content').append(summary);bottom(button(tr('取消追加'),restore),ok);
   ok.focus();
   $('practiceLine').addEventListener('input',restore,{once:true});
   $('content').querySelector('.between button').addEventListener('click',restore,{once:true});
 }else{dismiss();insert()}
}
click('practice',startPractice);
