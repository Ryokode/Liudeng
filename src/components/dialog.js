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
function dismiss(){for(const field of all('#content input[type=password]'))field.value='';$('modal').close();$('content').replaceChildren();$('modalActions').replaceChildren()}
function modal(title,...items){
 $('dialogTitle').textContent=title;
 $('content').replaceChildren(...items.map(x=>typeof x==='string'?el('p','',x):x));
 $('modalActions').replaceChildren();
 if(!$('modal').open)$('modal').showModal();
 $('content').scrollTop=0;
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
 modal(tr('请手动复制'),t,android?tr('长按文字复制。'):windows?tr('请手动按 Ctrl + C 复制。'):tr('请手动按 ⌘ C 复制。'));t.select();return false}
}
function field(name,type='text'){
 const input=el('input');input.type=type;input.placeholder=name;input.setAttribute('aria-label',name);
 input.autocomplete=type==='password'?'new-password':'off';input.spellcheck=false;
 input.autocapitalize='off';input.maxLength=1024;return input;
}
