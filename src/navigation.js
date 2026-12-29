const routes=new Map([
 ['now',bottomOfLog],
 ['write',refreshMailbox],
 ['calendar',renderCalendar],
 ['keeps',renderKeeps],
 ['preferences',renderSettings]
]);
let current='now';
const destinations=all('nav [data-page]');
// A touch viewport has no reserved gutter. Keep the indicator clear of the navigation dock.
const touchScroll=matchMedia('(max-width:820px) and (pointer:coarse) and (forced-colors:none)');
const scrollHint=$('scrollHint');
let scrollEnd;
$('home').addEventListener('scroll',event=>{
 if(!touchScroll.matches||document.body.classList.contains('contrast'))return;
 const viewport=event.currentTarget;
 const height=viewport.clientHeight,overflow=viewport.scrollHeight-height;
 if(overflow<24){scrollHint.classList.remove('moving');return}
 const track=height-18,length=Math.max(28,track*height/viewport.scrollHeight);
 const fraction=Math.min(1,Math.max(0,viewport.scrollTop/overflow));
 scrollHint.style.height=length+'px';
 scrollHint.style.transform='translateY('+((track-length)*fraction)+'px)';
 scrollHint.classList.add('moving');
 clearTimeout(scrollEnd);
 scrollEnd=setTimeout(()=>scrollHint.classList.remove('moving'),550);
},{passive:true});
function page(id){
 if(!routes.has(id))return;
 if(writingFocus&&id!=='write')focusOnLetter(false,false);
 const previous=current;
 current=id;
 scrollHint.classList.remove('moving');
 $('home').dataset.section=id;
 for(const e of destinations){
   if(e.dataset.page===id)e.setAttribute('aria-current','page');
   else e.removeAttribute('aria-current');
 }
 for(const e of all('main .page'))e.hidden=e.id!==id;
 if(previous==='preferences'&&current!==previous)$('settingsBody').replaceChildren();
 if(previous==='calendar'&&current!=='calendar')$('calendarBody').replaceChildren();
 const panel=document.querySelector('.paper');
 panel.scrollTop=0;
 routes.get(id)();
 if(matchMedia('(max-width:820px)').matches){$('home').scrollTop=0;window.scrollTo(0,0)}
 if(current==='now'){
   requestAnimationFrame(fitArt);
   if(log.length||onlineChat)queueComposerLayout();
 }
}
function updateRail(){
 const collapsed=appearance.compact;
 document.body.classList.toggle('compactRail',collapsed);
 press($('collapse'),collapsed);
 $('collapse').title=tr(collapsed?'显示导航文字':'收起导航文字');
 $('collapse').setAttribute('aria-label',$('collapse').title);
 for(const e of destinations){
   e.title=e.textContent.trim();
   e.setAttribute('aria-label',e.title);
 }
}
click('collapse',()=>{setAppearance('compact',!appearance.compact);updateRail()});
for(const [index,link] of destinations.entries()){
 link.onclick=()=>page(link.dataset.page);
 link.addEventListener('keydown',event=>{
   if(event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return;
   const rail=getComputedStyle(link.parentElement).flexDirection==='column';
   const step=event.key===(rail?'ArrowDown':'ArrowRight')?1:
              event.key===(rail?'ArrowUp':'ArrowLeft')?-1:0;
   const n=destinations.length;
   const next=event.key==='Home'?0:event.key==='End'?n-1:step?(index+step+n)%n:null;
   if(next===null)return;
   event.preventDefault();
   destinations[next].focus({preventScroll:true});
   destinations[next].click();
 });
}
