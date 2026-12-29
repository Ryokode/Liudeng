let selectedDay=localDay(Date.now()),moodScope='month';
const dateLabel=(day,options)=>noon(day).toLocaleDateString(english?'en-US':'zh-CN',options);
const feelingName=index=>feelings[index][english?1:0];

function entryText(record){
 if(record.kind===timeKind)return envelopeLabel(record);
 const detail=moodDetails(record);
 if(!detail)return record.text;
 return detail.day+' · '+feelingName(detail.index)+(detail.label?' · '+detail.label:'')+(detail.note?'\n'+detail.note:'');
}

// Five drawn faces carry meaning even with the colors removed.
function face(index){
 const ns='http://www.w3.org/2000/svg';
 const s=document.createElementNS(ns,'svg');
 s.setAttribute('class','face');s.setAttribute('viewBox','0 0 40 40');s.setAttribute('aria-hidden','true');
 const path=(d,fill,stroke='none')=>{
   const p=document.createElementNS(ns,'path');
   for(const [k,v] of Object.entries({d,fill,stroke,'stroke-width':2.3,'stroke-linecap':'round','stroke-linejoin':'round'}))p.setAttribute(k,v);
   s.append(p);
 };
 path('M2 21Q2 3 20 2Q38 2 38 21Q38 38 20 38T2 21',feelings[index][2]);
 path('M8 13Q10 8 16 8','none','#ffffff91');
 const ink='#413545';
 path([
   'M10 18q3-6 6 0M24 18q3-6 6 0M13 23q7 11 14 0Z',
   'M10 17q3 4 6 0M24 17q3 4 6 0M16 24q4 4 8 0',
   'M13 17v2M27 17v2M17 25h6',
   'M10 18l6 1M24 19l6-1M17 26q3-4 6 0M11 13l4-1M25 12l4 1',
   'M10 16q3 0 5-3M25 13q2 3 5 3M13 19v1M27 19v1M15 28q5-7 10 0'
 ][index],index===0?ink:'none',ink);
 if(index===4)path('M29 22q-5 7 0 7q5 0 0-7','#5e88bf');
 return s;
}
function faceChoices(active,onPick,showNames){
 return feelings.map((_,i)=>{
   const b=button('',()=>onPick(i),'faceButton');
   b.title=feelingName(i);b.setAttribute('aria-label',b.title);
   b.append(face(i));if(showNames)b.append(el('span','',feelingName(i)));
   b.dataset.feeling=i;
   if(showNames)press(b,i===active);
   return b;
 });
}
function renderHomeFaces(){
 $('homeFaces').replaceChildren(...faceChoices(null,i=>requestMood(localDay(Date.now()),i),false));
}
click('todayMood',()=>openDay(localDay(Date.now())));
click('checkIn',()=>requestMood(localDay(Date.now()),null));
click('moodLock',closeShelf);
function openDay(day){selectedDay=day;page('calendar')}
function refreshLibrary(){
 if(current==='preferences')renderSettings();
 renderKeeps({preserve:current==='keeps'&&!!shelf});
 if(current==='calendar')renderCalendar();
}
function selectDay(day,focus=false){
 if(!validDay(day)||day>localDay(Date.now())||day<'1900-01-01')return;
 selectedDay=day;renderCalendar();
 if(focus)document.querySelector('.day[aria-pressed=true]')?.focus({preventScroll:true});
}
function monthGrid(items,locked,today){
 const start=monthStart(selectedDay);
 const calendar=el('section','monthCard');
 const toolbar=el('div','monthBar');
 const prev=iconAction('left',english?'Previous month':'上个月',()=>selectDay(monthStart(start,-1)));
 prev.id='prevMonth';prev.disabled=start<='1900-01-01';
 const nextMonth=iconAction('right',english?'Next month':'下个月',()=>selectDay(monthStart(start,1)));
 nextMonth.id='nextMonth';nextMonth.disabled=start>=monthStart(today);
 const jump=button(dateLabel(start,{month:'long',year:'numeric'}),()=>{
   const input=field(english?'Go to date':'选择日期','date');
   input.value=selectedDay;input.min='1900-01-01';input.max=today;input.required=true;
   const select=button(english?'Go':'查看',()=>{
     if(!input.reportValidity()||!validDay(input.value))return;
     dismiss();selectDay(input.value,true);
   },'primary');
   modal(english?'Go to date':'选择日期',input);bottom(button(tr('取消'),dismiss),select);
 },'jumpMonth');
 jump.id='jumpMonth';jump.append(glyph('right'));
 const now=button(english?'Today':'今天',()=>selectDay(localDay(Date.now()),true),'todayButton');
 now.id='returnToday';toolbar.append(prev,jump,nextMonth,now);
 const grid=el('div','monthDays');
 grid.setAttribute('role','group');grid.setAttribute('aria-label',jump.textContent);
 for(const name of english?['Mo','Tu','We','Th','Fr','Sa','Su']:'一二三四五六日')grid.append(el('span','weekday',name));
 const offset=(noon(start).getDay()+6)%7;
 const byDay=new Map();
 for(const r of items){
   const detail=moodDetails(r),key=detail?.day||dayNoteDetails(r)?.day||localDay(r.time);
   if(!byDay.has(key))byDay.set(key,{moods:[],saved:0});
   const v=byDay.get(key);
   if(detail)v.moods.push(detail.index);else v.saved++;
 }
 const n=noon(addDays(monthStart(start,1),-1)).getDate();
 for(let i=0;i<n;i++){
   const day=addDays(start,i),data=byDay.get(day),moods=data?.moods||[];
   const cell=button('',()=>selectDay(day,true),'day');
   if(!i)cell.style.gridColumnStart=String(offset+1);
   cell.dataset.date=day;cell.disabled=day>today;
   cell.tabIndex=day===selectedDay?0:-1;
   press(cell,day===selectedDay);
   if(day===today)cell.setAttribute('aria-current','date');
   cell.append(el('span','',String(i+1)));
   let label=dateLabel(day,{dateStyle:'full'});
   if(moods.length){
     cell.style.setProperty('--dayMood',feelings[moods[0]][2]);
     const marks=el('span','marks');
     for(const value of moods.slice(0,3)){
       const dot=el('i');dot.style.backgroundColor=feelings[value][2];marks.append(dot);
     }
     cell.append(marks);cell.classList.add('logged');
     label+=' · '+moods.length+(english?' check-ins':' 次记录')+' · '+[...new Set(moods)].map(feelingName).join(' / ');
   }
   if(data?.saved){cell.classList.add('hasSaved');label+=english?' · Saved items':' · 有收藏'}
   cell.title=label;cell.setAttribute('aria-label',label);
   cell.onkeydown=e=>{
     const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
     if(!delta||e.ctrlKey||e.metaKey||e.altKey)return;
     e.preventDefault();selectDay(addDays(day,delta),true);
   };
   grid.append(cell);
 }
 calendar.append(toolbar,grid);
 if(!locked)calendar.append(el('small','calendarKey',english?'Color dots show moods. A corner mark means other saved items.':'彩点表示心情，右上角小点表示当天还有收藏。'));
 return calendar;
}
function moodChart(trend){
 const chart=el('div','moodTrend'),columns=el('div','trendColumns'),detail=el('div','trendDetail');
 const sum=values=>values.reduce((a,b)=>a+b,0);
 const countLabel=n=>english?n+(n===1?' check-in':' check-ins'):n+' 次记录';
 const describe=values=>values.map((n,i)=>n?feelingName(i)+' '+n:'').filter(Boolean).join(' · ');
 const {bins,days,prior,previous,previousUntil,until}=trend;
 const peak=Math.max(1,...bins.map(bin=>sum(bin.counts)));
 const week=bins.length===7;
 const label=d=>dateLabel(d,{month:'short',day:'numeric'});
 const title=el('div','between');
 title.append(el('strong','',week?(english?'By day':'逐日变化'):(english?'By date range':'按日期分段')),
   el('small','',english?'Days logged: '+days.size:'记录了 '+days.size+' 天'));
 columns.setAttribute('role','group');
 columns.setAttribute('aria-label',english?'Choose an interval':'选择日期段');
 const buttons=[];
 function focusBin(i){
   buttons.forEach((b,j)=>press(b,j===i));
   const {dates,counts}=bins[i];
   const last=dates.at(-1)>until?until:dates.at(-1);
   const heading=label(dates[0])+(last===dates[0]?'':' – '+label(last));
   detail.replaceChildren(el('strong','',heading+' · '+countLabel(sum(counts))));
   if(sum(counts))detail.append(el('span','',describe(counts)));
   const jumps=el('div','trendDays');
   for(const d of dates){
     if(!days.has(d))continue;
     const jump=button(label(d),()=>{
       selectDay(d);
       const h=document.querySelector('.dayTitle');
       if(h){h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:'nearest'})}
     });
     jump.dataset.jump=d;jump.setAttribute('aria-label',label(d)+' · '+describe(days.get(d)));jumps.append(jump);
   }
   if(jumps.childElementCount)detail.append(jumps);
 }
 detail.setAttribute('aria-live','polite');
 bins.forEach(({dates,counts},i)=>{
   const future=dates[0]>until,n=sum(counts);
   const caption=week?dateLabel(dates[0],{weekday:'short'}):
     String(noon(dates[0]).getDate())+(dates.length>1?'–'+noon(dates.at(-1)).getDate():'');
   const b=button('',()=>focusBin(i),'trendBin'),bar=el('span','trendBar');
   b.disabled=future;
   const range=label(dates[0])+(week?'':' – '+label(dates.at(-1)));
   b.setAttribute('aria-label',range+' · '+(future?(english?'Future':'未到日期'):describe(counts)||countLabel(0)));
   for(const [j,value] of counts.entries())if(value){
     const slice=el('i');slice.style.height=(100*value/peak)+'%';slice.style.backgroundColor=feelings[j][2];bar.append(slice);
   }
   b.append(el('span','',future?'–':String(n)),bar,el('span','',caption));
   columns.append(b);buttons.push(b);
 });
 focusBin(bins.findIndex(b=>b.dates.includes(selectedDay)));
 chart.append(title,columns,detail);
 if(previous>='1900-01-01'){
   const compare=el('details','trendCompare');
   compare.append(el('summary','',(english?'Previous: ':'上一期 · ')+label(previous)+' – '+label(previousUntil)+' · '+countLabel(sum(prior))));
   const table=el('table','trendTable'),head=table.createTHead().insertRow();
   for(const label of (english?['Feeling','Previous','Selected']:['心情','上一期','本期'])){
     const cell=el('th','',label);cell.scope='col';head.append(cell);
   }
   const body=table.createTBody();
   feelings.forEach((feeling,i)=>{
     const row=body.insertRow(),name=el('th','',feelingName(i));name.scope='row';
     name.prepend(face(i));row.append(name);
     row.insertCell().textContent=prior[i];row.insertCell().textContent=trend.counts[i];
   });
   compare.append(table);
   chart.append(compare);
 }
 chart.append(el('small','',english?'Each check-in counts once. Colors show feelings, not intensity. Gaps mean no record.':'同一天可有多次记录。颜色表示类别，柱高表示次数，空白只表示未记录。'));
 return chart;
}
function periodCard(items){
 const panel=el('section','periodCard'),heading=el('div','between');
 const title=el('h3'),graph=el('div','totals');
 const choices=choiceGroup(english?'Period':'回顾范围',[['week',english?'Week':'按周'],['month',english?'Month':'按月']],moodScope,key=>{moodScope=key;draw()});
 heading.append(title,choices);
 const span=el('small','periodDates');
 function draw(){
   const trend=moodTrend(items,selectedDay,moodScope,localDay(Date.now()));
   const {start,until,counts}=trend,total=counts.reduce((a,b)=>a+b,0);
   title.textContent=english?total+(total===1?' check-in':' check-ins'):total+' 次心情记录';
   const label=d=>dateLabel(d,{month:'short',day:'numeric'});
   span.textContent=label(start)+' – '+label(until);
   graph.replaceChildren();
   counts.forEach((count,i)=>{
     const col=el('div','totalItem'),bar=el('div','countBar'),fill=el('span');
     fill.style.width=(total?100*count/total:0)+'%';fill.style.backgroundColor=feelings[i][2];bar.append(fill);
     col.append(face(i),el('span','',feelingName(i)),el('b','',String(count)),bar);
     graph.append(col);
   });
   const next=moodChart(trend),current=panel.querySelector('.moodTrend');
   if(current)current.replaceWith(next);else panel.append(next);
 }
 panel.append(heading,span,graph);draw();return panel;
}
function renderCalendar(){
 const container=$('calendarBody'),today=localDay(Date.now());
 if(selectedDay>today)selectedDay=today;
 const locked=!shelf;
 $('moodLock').hidden=locked;
 let items=[];
 try{if(!locked)items=collection.read().filter(r=>!r.expires).sort((a,b)=>b.time-a.time)}
 catch{container.replaceChildren(el('p','blank',tr('当前无法读取本机收藏，已停止写入。请使用原来的浏览器和文件位置。')));return}
 const section=el('section','dayCard'),bar=el('div','between');
 const year=selectedDay.slice(0,4)===today.slice(0,4)?undefined:'numeric';
 const title=el('h2','dayTitle',dateLabel(selectedDay,{year,weekday:'short',day:'numeric',month:'short'}));
 const add=button(english?'Check in':'记心情',()=>requestMood(selectedDay,null),'primary');
 add.id='newMood';add.prepend(glyph('plus'));bar.append(title,add);section.append(bar);
 container.replaceChildren(monthGrid(items,locked,today),section);
 if(locked){
   const open=button(english?'Unlock calendar':'解锁日历',()=>unlockShelf(),'secondary');
   open.id='openCalendar';open.prepend(glyph('lock'));
   section.append(el('p','muted',english?'Moods and saved items share a passphrase. Unlock to view entries.':'心情和收藏共用一个口令，解锁后才能看到记录。'),open);
   return;
 }
 const entries=items.filter(r=>entryDay(r)===selectedDay),moods=entries.filter(moodDetails),notes=entries.filter(dayNoteDetails);
 if(!entries.length)section.append(el('p','muted',english?'Nothing here yet. You can check in more than once a day.':'这一天还没有记录。同一天可以记下不同的感受。'));
 for(const record of moods)section.append(moodRow(record));
 for(const record of notes)section.append(dayNoteRow(record));
 const actions=el('div','libraryRow');
 const addNote=button(english?'Add a note':selectedDay===today?'给今天留一句':'给那天补一句',()=>addDayNote(selectedDay),'secondary');
 addNote.id='addDayNote';addNote.prepend(glyph('pen'));actions.append(addNote);
 if(entries.length>moods.length){
   const see=button(english?'See saved items for this day':'查看这一天的收藏',()=>openCalendarItems(selectedDay),'textBtn');
   see.id='seeDaySaved';see.append(glyph('right'));actions.append(see);
 }
 section.append(actions);
 const undo=button(tr('撤销移除'),()=>$('undo').click());
 undo.id='undoMood';undo.hidden=!canUndoDay(removed);section.append(undo);
 container.append(periodCard(items));
}
function canUndoDay(record){
 return !!record&&(moodDetails(record)||dayNoteDetails(record))?.day===selectedDay;
}
