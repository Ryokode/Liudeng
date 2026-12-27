// The user can choose a helpful sentence without having to explain the day.
// A selection is always labelled as a selection; never simulate typed messages.
const quietCards=[
 ['想被人惦记','有时想听的只是很日常的一句，“后来呢，你昨天说的那件事怎么样了？”'],
 ['今天有点累','想象一下，玄关留着盏小灯，门一关，今天终于可以不用再赶了。'],
 ['刚才有点开心','也许没有什么大事发生，但这几秒钟，你是真的挺高兴的。'],
 ['脑袋停不下来','桌上有张空便签，先把最吵的那个念头写在上面，别的暂时不用排队。'],
 ['心里有点堵','卡在那儿的那句话，也可以一会儿再说。先缓口气。'],
 ['就想有人在旁边','两个人各忙各的，偶尔抬头说一句“哎你看这个”。有时就想要这么平常的一小会儿。']
];
function quietMenu(){
 modal('不打字也可以',
   button('想要个拥抱',()=>{dismiss();state.previous='hug';append('reply',next(lines.hug))},'secondary'),
   button('想听个小故事',()=>{dismiss();append('story',next(pieces))},'secondary'),
   button('说不上来，挑一句相近的',wordCards,'secondary'),
   button('想聊天，帮我准备一句开场白',()=>chatDraft(true),'secondary'),
   button('先自己练一句开场白',startPractice,'secondary'),
   button('不想说话，只看窗外',()=>{dismiss();watch(true)},'secondary'));
}
function wordCards(){
 const grid=el('div','quickGrid');
 for(const [caption,line] of quietCards){
   grid.append(button(caption,()=>{
     dismiss();
     append('picked',caption);
     append('reply',line);
   },'secondary'));
 }
 modal('有点像哪一句？','任选一句就好，选过的字条只在这一页里，不会自动带去聊天。',grid);
 bottom(button('返回',quietMenu),button('先不选',dismiss,'secondary'));
}
const bridges=[
 ['随便聊聊','我想随便聊会儿。像平常发消息那样，先接住一个具体的小细节，别急着下结论。短短的中文就好，不用每次都以提问结尾。'],
 ['先听我说','我想把一件事说完。先听我讲，简短回应你听到的那一点就好。先别急着分析、安慰或给建议，不确定的地方别替我补。'],
 ['轻松一点','想聊点不费脑子的日常。给我一个轻松、具体、容易接话的小话题就好。可以讲个微型故事，虚构的记得说是故事。'],
 ['一起想想','陪我把下面的状况理一理。先分清楚我提到的事情和还没确定的猜测，别替别人判断动机。接着给我一个今天就能试的小办法就好。'],
 ['只要原话','']
];
function chatDraft(empty=false){
 const messages=empty?[]:ownWords().slice(-8);
 let active=empty?2:({share:0,listen:1,story:2,sort:3}[mode]||0);
 let manual=false;
 const t=el('textarea','bridgePreview');
 t.id='bridgeText';t.setAttribute('aria-label','将复制的文字，可直接编辑');
 t.spellcheck=false;t.autocomplete='off';t.setAttribute('autocorrect','off');
 const pills=el('div','pills bridgeModes'),boxes=[];
 const choice=el('details','bridgeLines'),summary=el('summary');
 choice.append(summary);
 const note=el('small','copyNote','不会自动发送。复制后，你可以自己粘贴到 ChatGPT。剪贴板可能在设备间同步。');
 const footer=el('div','between'),label=el('label','','复制前可以直接改字');label.htmlFor=t.id;
 const reset=button('恢复选取的内容',()=>{manual=false;refresh()});reset.hidden=true;footer.append(label,reset);
 const copy=button('仅复制预览文字',async()=>{
    const ok=await copyText(t.value);if(ok&&t.isConnected)dismiss();
 },'primary');copy.id='bridgeCopy';
 function refresh(){
   for(const [i,b] of [...pills.children].entries()){press(b,i===active);b.disabled=manual}
   for(const box of boxes)box.disabled=manual;
   const chosen=messages.filter((_,i)=>boxes[i].checked);
   summary.textContent='带上自己的哪几句 · 已选 '+chosen.length+' / '+messages.length;
   t.value=[bridges[active][1],...chosen].filter(Boolean).join('\n\n');
   t.scrollTop=0;reset.hidden=true;copy.disabled=!t.value.trim();
   label.textContent='复制前可以直接改字';
 }
 for(const [i,[title]] of bridges.entries()){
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
    label.textContent='已手动编辑';
    for(const b of [...pills.children,...boxes])b.disabled=true;
 };
 refresh();
 const description=el('small','',messages.length?'默认只带最后一句，可从最近八句里选。草稿、字条和留灯的回应都不会带上。':'选一句合适的开场白，没有带入任何对话内容。');
 if(!messages.length)choice.hidden=true;
 modal(empty?'准备一句开场白':'带一段去聊天',description,pills,choice,footer,t,note);
 bottom(button('取消',dismiss),copy);
}
