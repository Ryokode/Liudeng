click('turnLetter',()=>{
 const text=ownWords().join('\n\n');
 const previous=$('letter').value;
 const addition=(previous?'\n\n':'')+text;
 if(previous.length+addition.length>$('letter').maxLength)return toast(tr('信纸放不下这些字，请挑一小段手动复制'));
 const add=()=>{$('letter').value=previous+addition;letterChanged();page('write')};
 if(previous)confirmAction(tr('信纸上已经有文字'),tr('把本页你写的内容追加到原文之后？回复不会带过去。'),tr('追加'),add);
 else add();
});
click('handoff',()=>chatDraft());
const to=$('to'),letter=$('letter');
function draftStatus(saved=false){
 const hasText=!!(letter.value||to.value);
 $('draftState').textContent=hasText?(saved?tr('此版本已收藏'):tr('未保存的草稿')):tr('空白信纸');
 $('draftState').dataset.state=hasText?(saved?'saved':'draft'):'empty';
}
function letterChanged(){
 queueDraft();draftStatus();
 $('length').textContent=Array.from(letter.value).length+tr(' 字');
 $('copyLetter').disabled=$('storeLetter').disabled=!letter.value.trim();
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
