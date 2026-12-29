// A civil date is part of the entry text so travelling does not move check-ins.
// Keep the original collection envelope readable by older versions.
const moodKind='心情',dayNoteKind='日历补记';
const feelings=[
 ['开心','Happy','#ffda88'],['安心','Calm','#a3dfc9'],['平常','Okay','#bfd9fa'],
 ['疲惫','Tired','#d3c3ee'],['难过','Sad','#ffbfae']
];
function localDay(epoch){
 const d=new Date(epoch);
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function noon(day){return new Date(day+'T12:00:00')}
function validDay(day){
 return typeof day==='string'&&/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)&&localDay(noon(day))===day;
}
function addDays(day,n){
 const d=noon(day);d.setDate(d.getDate()+n);return localDay(d);
}
function monthStart(day,offset=0){
 const d=noon(day);d.setDate(1);d.setMonth(d.getMonth()+offset);return localDay(d);
}
function moodRecord(day,index,label,note,tag,time){
 if(!validDay(day)||!Number.isInteger(index)||!feelings[index])throw Error('invalid check-in');
 const name=label.trim(),detail=note.trim();
 if(name.length>20||/[\r\n]/.test(name)||detail.length>600||tag.length>32)throw Error('too long');
 const text=day+' · '+feelings[index][0]+(name?' · '+name:'')+(detail?'\n'+detail:'');
 return {kind:moodKind,time,text,...(tag.trim()?{tag:tag.trim()}:{})};
}
function moodDetails(item){
 if(item.kind!==moodKind)return null;
 const [line,...rest]=item.text.split('\n');
 const [day,emotion,...suffix]=line.split(' · ');
 const index=feelings.findIndex(f=>f[0]===emotion),label=suffix.join(' · '),note=rest.join('\n');
 if(index<0||!validDay(day)||label.length>20||note.length>600||line.includes('\r'))return null;
 return {day,index,label,note};
}
// The first line keeps the selected day readable even in older clients.
// Creation time stays separate. These notes are never mood observations.
function dayNoteRecord(day,body,tag,time){
 const detail=body.trim();
 if(!validDay(day)||!detail||detail.length>600||tag.length>32)throw Error('invalid note');
 return {kind:dayNoteKind,time,text:day+'\n'+detail,...(tag.trim()?{tag:tag.trim()}:{})};
}
function dayNoteDetails(item){
 if(item.kind!==dayNoteKind||item.text[10]!=='\n')return null;
 const day=item.text.slice(0,10),body=item.text.slice(11);
 return validDay(day)&&body.trim()&&body.length<=600?{day,body}:null;
}
function entryDay(item){return moodDetails(item)?.day||dayNoteDetails(item)?.day||localDay(item.time)}
function moodCounts(records,start,end){
 const totals=feelings.map(()=>0);
 for(const item of records){
   const mood=moodDetails(item);
   if(mood&&mood.day>=start&&mood.day<=end)totals[mood.index]++;
 }
 return totals;
}
