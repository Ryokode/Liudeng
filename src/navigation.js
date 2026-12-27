const routes=new Map([
 ['now',bottomOfLog],
 ['write',()=>{}],
 ['keeps',renderKeeps]
]);
let current='now';
function page(id){
 if(!routes.has(id))return;
 current=id;
 for(const e of all('[data-page]')){
   if(e.dataset.page===id)e.setAttribute('aria-current','page');
   else e.removeAttribute('aria-current');
 }
 for(const e of all('main .page'))e.hidden=e.id!==id;
 document.querySelector('.paper').scrollTop=0;
 routes.get(id)();
}
for(const e of all('[data-page]'))e.onclick=()=>page(e.dataset.page);
