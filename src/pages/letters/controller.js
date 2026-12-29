// Track entry identity for this sheet only. Repeated wording can be intentional.
let addedToLetter=new WeakSet();
function replaceLetter(name,body,type){
 addedToLetter=new WeakSet();
 to.value=name;letter.value=body;chooseLetter(type);letterChanged();
}
click('turnLetter',()=>{
 const entries=ownEntries(),previous=letter.value;
 if(!entries.length)return;
 const lengthOf=rows=>rows.reduce((n,r)=>n+(n?2:0)+r.text.length,previous.length);
 function appendSelected(rows){
   letter.value=previous+(previous?'\n\n':'')+rows.map(r=>r.text).join('\n\n');
   for(const row of rows)addedToLetter.add(row);
   letterChanged();page('write');
   letter.setSelectionRange(letter.value.length,letter.value.length);letter.scrollTop=letter.scrollHeight;
 }
 if(!previous&&!to.value&&lengthOf(entries)<=letter.maxLength)return appendSelected(entries);
 const list=el('div','bridgeLines letterLines'),hint=el('small','muted');
 hint.role='status';
 const boxes=entries.map(entry=>{
   const row=el('label'),box=el('input'),added=addedToLetter.has(entry);
   box.type='checkbox';box.checked=!added;box.onchange=update;
   row.append(box,el('span','',entry.text));
   if(added)row.append(el('small','muted',english?'Added':'已带入'));
   list.append(row);return box;
 });
 const chosen=()=>entries.filter((_,i)=>boxes[i].checked);
 const confirm=button('',()=>{
   const rows=chosen();
   if(!rows.length||lengthOf(rows)>letter.maxLength)return;
   dismiss();appendSelected(rows);
 },'primary');
 function update(){
   const rows=chosen(),over=lengthOf(rows)>letter.maxLength;
   confirm.textContent=english?'Append '+rows.length:'追加 '+rows.length+' 段';
   confirm.disabled=over||!rows.length;
   hint.textContent=over?(english?'Too long for this letter. Select fewer paragraphs.':'信纸放不下这么多字，可以少选几段。')
     :!rows.length?(english?'Select a paragraph to add it again.':'还没选中段落。勾选后可以再带入一次。')
     :(english?'Only your selected words will be appended.':'只追加选中的文字，不带回复。');
 }
 update();
 modal(tr('写成信'),english?'New messages are selected for this letter.':'默认选中还没带入这封信的段落。',list,hint);
 bottom(button(tr('取消'),dismiss),confirm);
});
click('handoff',()=>chatDraft());
const to=$('to'),letter=$('letter');
// Keep one live textarea, selection and undo history. Changing the layout
// must never create a draft, touch the clipboard, or replace the letter.
let writingFocus=false,letterPanelTop=0,letterScroll=0;
function focusOnLetter(on,moveFocus=true){
 if(current!=='write'||on===writingFocus)return;
 const panel=matchMedia('(max-width:820px)').matches?$('home'):document.querySelector('.paper');
 if(on)letterPanelTop=panel.scrollTop;
 const range=letter.scrollHeight-letter.clientHeight;
 if(on||range>0)letterScroll=range>0?letter.scrollTop/range:0;
 writingFocus=on;
 document.body.classList.toggle('writingFocus',on);
 press($('focusLetter'),on);
 if(!moveFocus)return;
 panel.scrollTop=on?0:letterPanelTop;
 letter.focus({preventScroll:true});
 letter.scrollTop=letterScroll*(letter.scrollHeight-letter.clientHeight);
 if(!on){
   const bounds=letter.getBoundingClientRect();
   if(bounds.top>=innerHeight||bounds.bottom<=0)letter.scrollIntoView({block:'nearest'});
 }
}
click('focusLetter',()=>focusOnLetter(!writingFocus));
click('coverLetter',()=>conceal());
function draftStatus(saved=false){
 const hasText=!!(letter.value||to.value);
 $('draftState').textContent=hasText?(saved?tr('此版本已收藏'):tr('未保存的草稿')):tr('空白信纸');
 $('draftState').dataset.state=hasText?(saved?'saved':'draft'):'empty';
}
function letterChanged(){
 if(!letter.value)addedToLetter=new WeakSet();
 queueDraft();draftStatus();
 $('length').textContent=Array.from(letter.value).length+tr(' 字');
 $('sealLetter').disabled=$('copyLetter').disabled=$('storeLetter').disabled=!letter.value.trim();
 $('shred').disabled=!(letter.value||to.value);
}
letter.oninput=to.oninput=letterChanged;letterChanged();
function chooseLetter(key){
 if(letterType!==key)queueDraft();
 letterType=key;$('practiceStrip').hidden=key!=='reach';for(const e of all('[data-letter]'))press(e,e.dataset.letter===key);
 to.placeholder={self:tr('今晚的自己'),them:tr('留空就好'),reach:tr('一个想打招呼的人')}[key];
 letter.placeholder={self:tr('有件小事，我想先和你说…'),them:tr('那天没来得及说的是…'),reach:tr('嗨，最近过得怎么样？')}[key];
 $('starter').hidden=true;
}
all('[data-letter]').forEach(e=>e.onclick=()=>chooseLetter(e.dataset.letter));
click('lead',()=>{
 const line=tr(next(leads[letterType]));const holder=$('starter');holder.hidden=false;
 holder.replaceChildren(el('p','',line),button(tr('加到正文末尾'),()=>{
 const value=letter.value+(letter.value?'\n':'')+line;
 if(value.length>letter.maxLength)return toast(tr('正文已满'));
 letter.value=value;letterChanged();holder.hidden=true;letter.focus();letter.setSelectionRange(value.length,value.length);
 }));
});
function letterText(){return (to.value.trim()?tr('给 ')+to.value.trim()+'\n\n':'')+letter.value.trim()}
function currentLetter(){return {kind:'未寄信',text:letterText(),addr:to.value.trim().length}}
click('copyLetter',()=>copyText(letterText()));
click('storeLetter',()=>keep(currentLetter()));
click('shred',()=>confirmAction(tr('放下这封信？'),tr('只清空目前的称呼和正文。已收藏的版本和单独加密的草稿会保留。'),tr('清空草稿'),()=>{
 stopDraft();to.value='';letter.value='';$('starter').hidden=true;letterChanged();
},true));
