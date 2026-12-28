// The user can choose a helpful sentence without having to explain the day.
// A selection is always labelled as a selection; never simulate typed messages.
const quietCards=()=>([
 [tr('想被人惦记'),tr('有时想听的只是很日常的一句，“后来呢，你昨天说的那件事怎么样了？”')],
 [tr('今天有点累'),tr('想象一下，玄关留着盏小灯，门一关，今天终于可以不用再赶了。')],
 [tr('刚才有点开心'),tr('也许没有什么大事发生，但这几秒钟，你是真的挺高兴的。')],
 [tr('脑袋停不下来'),tr('桌上有张空便签，先把最吵的那个念头写在上面，别的暂时不用排队。')],
 [tr('心里有点堵'),tr('卡在那儿的那句话，也可以一会儿再说。先缓口气。')],
 [tr('就想有人在旁边'),tr('两个人各忙各的，偶尔抬头说一句“哎你看这个”。有时就想要这么平常的一小会儿。')]
]);
// Preview only. Nothing joins the log until the reader explicitly adds the card.
function companyMenu(){
 const grid=el('div','companyGrid'),buttons=new Map();
 const line=el('p','companyLine');
 line.setAttribute('aria-live','polite');
 let currentCard;
 function select(card){
   currentCard=card;
   for(const [item,b] of buttons)press(b,item===card);
   line.textContent=tr(next(card.lines));
 }
 for(const [key,card] of Object.entries(companyCards)){
   const b=button(tr(card.title),()=>select(card),'secondary');
   b.dataset.company=key;buttons.set(card,b);grid.append(b);
 }
 const preview=el('div','companyPreview');
 preview.append(line,button(tr('换一句'),()=>select(currentCard)));
 const note=el('small','',tr('本地短句 · 选一张就能读，不会自动保存或发送。'));
 modal(tr('这会儿，哪一句更像你？'),note,grid,preview);
 select(companyCards.quiet);
 bottom(button(tr('静静看窗外'),()=>{dismiss();watch(true)}),
   button(tr('放到此刻'),()=>{
     dismiss();
     append('picked',tr(currentCard.title));append('reply',line.textContent);
     state.companyCard=currentCard;
     state.thread=state.previous=currentCard===companyCards.share?'noReceiver':'company';
     state.bridged=false;
   },'primary'));
}
click('company',companyMenu);
function quietMenu(){
 modal(tr('不打字也可以'),
   button(tr('想要个拥抱'),()=>{dismiss();state.previous='hug';append('reply',english?next(enHugs):next(lines.hug))},'secondary'),
   button(tr('想听个小故事'),()=>{dismiss();append('story',tr(next(pieces)))},'secondary'),
   button(tr('说不上来，挑一句相近的'),wordCards,'secondary'),
   button(tr('想聊天，帮我准备一句开场白'),()=>chatDraft(true),'secondary'),
   Object.assign(button(tr('想有人陪'),companyMenu,'secondary'),{id:'companyShortcut'}),
   button(tr('先自己练一句开场白'),startPractice,'secondary'),
   button(tr('不想说话，只看窗外'),()=>{dismiss();watch(true)},'secondary'));
}
function wordCards(){
 const grid=el('div','quickGrid');
 for(const [caption,line] of quietCards()){
   grid.append(button(caption,()=>{
     dismiss();
     append('picked',caption);
     append('reply',line);
   },'secondary'));
 }
 modal(tr('有点像哪一句？'),tr('任选一句就好，选过的字条只在这一页里，不会自动带去聊天。'),grid);
 bottom(button(tr('返回'),quietMenu),button(tr('先不选'),dismiss,'secondary'));
}
const bridges=()=>([
 [tr('随便聊聊'),tr('我想随便聊会儿。像平常发消息那样，先接住一个具体的小细节，别急着下结论。短短的中文就好，不用每次都以提问结尾。')],
 [tr('先听我说'),tr('我想把一件事说完。先听我讲，简短回应你听到的那一点就好。先别急着分析、安慰或给建议，不确定的地方别替我补。')],
 [tr('轻松一点'),tr('想聊点不费脑子的日常。给我一个轻松、具体、容易接话的小话题就好。可以讲个微型故事，虚构的记得说是故事。')],
 [tr('一起想想'),tr('陪我把下面的状况理一理。先分清楚我提到的事情和还没确定的猜测，别替别人判断动机。接着给我一个今天就能试的小办法就好。')],
 [tr('只要原话'),'']
]);
function chatDraft(empty=false){
 const messages=empty?[]:ownWords().slice(-8);
 let active=empty?2:({share:0,listen:1,story:2,sort:3}[mode]||0);
 let manual=false;
 const t=el('textarea','bridgePreview');
 t.id='bridgeText';t.setAttribute('aria-label',tr('将复制的文字，可直接编辑'));
 t.spellcheck=false;t.autocomplete='off';t.setAttribute('autocorrect','off');
 const pills=el('div','pills bridgeModes'),boxes=[];
 const choice=el('details','bridgeLines'),summary=el('summary');
 choice.append(summary);
 const note=el('small','copyNote',tr('不会自动发送。复制后，你可以自己粘贴到 ChatGPT。剪贴板可能在设备间同步。'));
 const footer=el('div','between'),label=el('label','',tr('复制前可以直接改字'));label.htmlFor=t.id;
 const reset=button(tr('恢复选取的内容'),()=>{manual=false;refresh()});reset.hidden=true;footer.append(label,reset);
 const copy=button(tr('仅复制预览文字'),async()=>{
    const ok=await copyText(t.value);if(ok&&t.isConnected)dismiss();
 },'primary');copy.id='bridgeCopy';
 function refresh(){
   for(const [i,b] of [...pills.children].entries()){press(b,i===active);b.disabled=manual}
   for(const box of boxes)box.disabled=manual;
   const chosen=messages.filter((_,i)=>boxes[i].checked);
   summary.textContent=tr('带上自己的哪几句 · 已选 ')+chosen.length+' / '+messages.length;
   t.value=[bridges()[active][1],...chosen].filter(Boolean).join('\n\n');
   t.scrollTop=0;reset.hidden=true;copy.disabled=!t.value.trim();
   label.textContent=tr('复制前可以直接改字');
 }
 for(const [i,[title]] of bridges().entries()){
   if(!messages.length && (i===3||i===4))continue;
   const b=button(title,()=>{active=i;refresh()},'');
   pills.append(b);
 }
 messages.forEach((m,i)=>{
    const row=el('label'),box=el('input');box.type='checkbox';box.checked=i===messages.length-1;box.onchange=refresh;
    boxes.push(box);
    row.append(box,el('span','',m));choice.append(row);
 });
 t.oninput=()=>{
    manual=true;reset.hidden=false;copy.disabled=!t.value.trim();
    label.textContent=tr('已手动编辑');
    for(const b of [...pills.children,...boxes])b.disabled=true;
 };
 refresh();
 const description=el('small','',messages.length?tr('默认只带最后一句，可从最近八句里选。草稿、字条和留灯的回应都不会带上。'):tr('选一句合适的开场白，没有带入任何对话内容。'));
 if(!messages.length)choice.hidden=true;
 modal(empty?tr('准备一句开场白'):tr('带一段去聊天'),description,pills,choice,footer,t,note);
 bottom(button(tr('取消'),dismiss),copy);
}
