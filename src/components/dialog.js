const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const click=(id,fn)=>$(id).addEventListener('click',fn);
function el(tag,cls='',str=''){const e=document.createElement(tag);e.className=cls;e.textContent=str;return e}
function button(label,fn,cls='textBtn'){
 const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
}
function press(e,val){e.setAttribute('aria-pressed',String(!!val))}
function isOn(e){return e.getAttribute('aria-pressed')==='true'}
let toastHandle;
function toast(msg){
 $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(toastHandle);
 toastHandle=setTimeout(()=>$('toast').hidden=true,3200);
}
let onDismiss=null;
function dismiss(){
 cancelPhrase();
 const cleanup=onDismiss;onDismiss=null;cleanup?.();
 for(const field of all('#content input[type=password]'))field.value='';
 $('modal').close();$('content').replaceChildren();$('modalActions').replaceChildren();
}
function modal(title,...items){
 cancelPhrase();
 $('dialogTitle').textContent=title;
 $('content').replaceChildren(...items.map(x=>typeof x==='string'?el('p','',x):x));
 $('modalActions').replaceChildren();
 if(!$('modal').open)$('modal').showModal();
 $('content').scrollTop=0;$('modal').scrollTop=0;
}
function bottom(...actions){$('modalActions').replaceChildren(...actions)}
function confirmAction(title,body,label,fn,destructive=false){
 modal(title,body);bottom(button(tr('取消'),dismiss),button(label,()=>{dismiss();fn()},destructive?'primary danger':'primary'));
}
click('x',dismiss);
$('dialogForm').onsubmit=e=>e.preventDefault();
$('modal').oncancel=e=>{e.preventDefault();dismiss()};
document.querySelectorAll('textarea, input').forEach(e=>{
 e.autocomplete='off';e.spellcheck=false;e.setAttribute('autocorrect','off');
});
async function copyText(s){
 try{await navigator.clipboard.writeText(s);toast(tr('已复制到剪贴板，未发送'));return true}
 catch {const t=el('textarea');t.value=s;t.readOnly=true;t.setAttribute('aria-label',tr('手动复制的内容'));
 modal(tr('请手动复制'),t,handheld?tr('长按文字复制。'):windows?tr('请手动按 Ctrl + C 复制。'):tr('请手动按 ⌘ C 复制。'));t.select();return false}
}
function field(name,type='text'){
 const input=el('input');input.type=type;input.placeholder=name;input.setAttribute('aria-label',name);
 input.autocomplete=type==='password'?'new-password':'off';input.spellcheck=false;
 input.autocapitalize='off';input.maxLength=1024;return input;
}

// Reuse the inline sprite without parsing HTML or treating user text as markup.
function glyph(name){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('class','ico');svg.setAttribute('aria-hidden','true');
 const use=document.createElementNS(svg.namespaceURI,'use');
 use.setAttribute('href','#i-'+name);svg.append(use);return svg;
}
function iconAction(name,label,fn,cls='icon'){
 const b=button('',fn,cls);
 b.title=label;b.setAttribute('aria-label',label);b.append(glyph(name));return b;
}
