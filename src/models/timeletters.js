// A time letter stays in the existing encrypted collection. This is a local
// reading convention, not a cryptographic lock. Legacy readers see regular text.
const timeKind='时光信';
function timeRecord(day,name,body,now){
 if(!validDay(day)||day<=localDay(now)||/[\r\n]/.test(name)||name.length>64||
   !body.trim()||body.length>9000)throw Error('invalid letter');
 // Both line separators are unambiguous. A missing name leaves an empty line.
 return {kind:timeKind,time:now,text:day+'\n'+name+'\n'+body};
}
function timeEnvelope(row){
 if(row.kind!==timeKind||row.text[10]!=='\n')return null;
 const day=row.text.slice(0,10),end=row.text.indexOf('\n',11);
 if(!validDay(day)||end<11||end>75||row.text.slice(11,end).includes('\r')||
    row.text.length>end+9001||!row.text.slice(end+1).trim())return null;
 return {day,end};
}
function mailInterval(from,to){
 // Count local dates, including days that are 23 or 25 hours long.
 return (Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000;
}
function mailMonth(day,months){
 const target=monthStart(day,months),last=addDays(monthStart(target,1),-1);
 return target.slice(0,8)+(day.slice(8)<last.slice(8)?day.slice(8):last.slice(8));
}
function readTimeLetter(row,today){
 const envelope=timeEnvelope(row);
 if(!envelope||row.expires||!validDay(today)||envelope.day>today)return null;
 return {day:envelope.day,name:row.text.slice(11,envelope.end),body:row.text.slice(envelope.end+1)};
}
