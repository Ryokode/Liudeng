const chatService=createChatService((url,options)=>fetch(url,options));
const collection=createCollectionRepository(native?{
 read(){
   if(!shelf)throw Error('locked');
   return shelf.items;
 },
 write:persistShelf
}:{
 read(){
   const raw=localStorage.getItem(keyName);
   return raw===null?[]:JSON.parse(raw);
 },
 write(items){
   if(items.length)localStorage.setItem(keyName,JSON.stringify(items));
   else localStorage.removeItem(keyName);
 }
});
let draftSession=null;
let onlineChat=null;
let mode='share',letterType='self',showReplies=true;
const log=[];
let state=conversationState();
const time=new Date().getHours();
$('timeTag').textContent=time<5?tr('夜深了'):time<11?tr('早上好'):time<14?tr('中午好'):time<18?tr('下午好'):tr('晚上好');
if(time<18&&time>=5)$('caption').textContent=tr('窗外的雨，不知道下到了哪一站。');
