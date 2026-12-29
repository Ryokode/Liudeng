// A tag stays in the existing field on its entry. Never persist a separate
// index, recent searches, or the active filter.
let savedTag='';
const tagKey=label=>label.normalize('NFC').toLowerCase();
function tagLabels(text=''){
 const result=new Map();
 for(const part of text.split(/[,，、]/)){
   const name=part.trim(),key=tagKey(name);
   if(name&&!result.has(key))result.set(key,name);
 }
 return result;
}
function openCalendarItems(day='',tag=''){
 savedView='all';batchMode=false;savedTag=tag;
 $('dayFilter').value=day;$('kindFilter').value=$('query').value='';
 page('keeps');
}
function chooseTag(name){
 if(!shelf)return;
 if(current==='calendar')openCalendarItems('',name);
 else{savedTag=name;renderKeeps()}
 const target=$('clearTag')||$('browseTags')||$('clearFilters');
 target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});
}
function rowTags(text){
 const group=el('span','tagGroup');
 for(const name of tagLabels(text).values()){
   const b=button(name,()=>chooseTag(name),'tag');
   b.setAttribute('aria-label',(english?'Filter by tag ':'按标签查看 ')+name);
   group.append(b);
 }
 return group.childElementCount?group:el('span','tag',text);
}
function tagPicker(items){
 const counts=new Map();
 for(const row of items){
   if(!row.tag)continue;
   for(const [key,name] of tagLabels(row.tag)){
     if(!counts.has(key))counts.set(key,{key,name,count:0});
     counts.get(key).count++;
   }
 }
 const order=new Intl.Collator(english?'en':'zh-CN',{numeric:true});
 const entries=[...counts.values()].sort((a,b)=>b.count-a.count||order.compare(a.name,b.name));
 const search=field(english?'Find a tag':'搜索标签','search');search.id='findTag';search.maxLength=32;
 const list=el('div','tagChoices'),hint=el('small','muted');hint.role='status';
 function draw(){
   const term=tagKey(search.value.trim()),matched=entries.filter(t=>t.key.includes(term));
   hint.textContent=english?'Tags in these results · '+matched.length:'当前筛选范围内的标签 · '+matched.length;
   list.replaceChildren();
   function append(start){
     for(const {name,count} of matched.slice(start,start+48)){
       const option=button('',()=>{dismiss();chooseTag(name)},'tagOption');
       option.append(el('span','',name),el('small','',String(count)));
       press(option,tagKey(name)===tagKey(savedTag));list.append(option);
     }
     if(start+48<matched.length){
       const more=button(english?'More tags':'更多标签',()=>{
         more.remove();append(start+48);list.children[start+48].focus();
       },'textBtn');
       list.append(more);
     }
   }
   append(0);
 }
 search.oninput=draw;draw();
 modal(english?'Filter by tag':'按标签查看',search,hint,list);
 bottom(button(tr('取消'),dismiss));search.focus();
}
function tagControls(bar,scope,count){
 if(scope.some(r=>r.tag&&tagLabels(r.tag).size)){
   const browse=button(english?'Tags':'按标签',()=>tagPicker(scope));browse.id='browseTags';
   bar.append(browse);
 }
 if(savedTag){
   const clear=button('',()=>chooseTag(''),'tagFilter');
   clear.id='clearTag';clear.setAttribute('aria-label',(english?'Remove tag filter ':'移除标签筛选 ')+savedTag);
   clear.append(el('span','',savedTag),el('small','',String(count)),el('span','','×'));
   bar.append(clear);
 }
}
