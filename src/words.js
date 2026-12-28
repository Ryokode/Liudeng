// Hand-written snippets. Keep the routing descriptive and local. It has no model,
// contact list, account, network access or conversation history outside this tab.
const used=new WeakMap();
function next(lines){
 const i=used.get(lines)||0;
 used.set(lines,(i+1)%lines.length);
 return lines[i];
}
// Shared by the optional cards and the offline reply router. No personal history.
const companyCards={
 meal:{title:'一个人吃饭',
   zh:/不想(?:再)?一个人吃|又是?一个人吃(?:饭|晚饭|午饭|早餐)|(?:没(?:有)?人陪|想有人陪).{0,4}吃饭|一个人吃饭.*(?:孤单|孤独|没意思)/,
   en:/\b(?:eat(?:ing)? alone|no one to eat with|dinner (?:alone|for one))\b/,
   lines:[
     '有时候就想有人坐对面，尝一口，然后说，“哎，这个好吃。”',
     '两个人吃饭，连“你那碗里放葱了吗”都能聊上几句。',
     '哪怕各吃各的，偶尔碰一下筷子，也挺热闹。'
   ]},
 home:{title:'回家没人应声',
   zh:/(?:回到?家|到家|进门|开门).{0,12}(?:没人|没有人|空落|空荡|太安静|好安静|只有我|就我一个)|(?:没人|没有人).{0,4}等我回家/,
   en:/\b(?:(?:come|coming|came|get|got) home (?:to (?:an )?(?:empty|quiet)|to (?:no one|nobody))|no one (?:is )?home to greet me)\b/,
   lines:[
     '回来啦。把东西放下，先坐会儿吧。',
     '“我回来了。”要是门里也有一声“哎，回来啦”，多好。',
     '钥匙一放下，屋里就静了。那一刻，特别想听见一点人声。'
   ]},
 first:{title:'总是我先开口',
   zh:/想被(?:人|谁)?惦记|没(?:有)?人(?:惦记|在乎|关心)我|(?:总是|一直是|每次都?是|老是)我(?:先|主动)(?:联系|发|找|开口|聊天)|我不主动.{0,8}(?:没人|没有人|就不)|(?:没人|没有人|从来没人)(?:会)?(?:主动|先)(?:来)?(?:找|联系|给我发)/,
   en:/\b(?:nobody checks (?:on me|in)|always (?:the (?:one|first) to )?(?:text|message|reach out) first|no one (?:ever )?(?:texts|messages) me first)\b/,
   lines:[
     '也想有一次，手机亮起来，是有人先问你“在干嘛呀”。',
     '每次都得自己找个话头，久了，也会有点累。',
     '你也想试试被人想起、被人主动找的感觉。'
   ]},
 share:{title:'小事不知道发给谁',
   zh:/(?:没人|没有人)(?:可以|能)?分享|不知道.{0,5}(?:发|分享|说|讲)给谁|找不到人分享|没(?:有)?人可以听/,
   en:/\b(?:no one to (?:tell|share|talk to)|nobody to (?:tell|share|talk to))\b/,
   lines:[
     '刚才那件小事，还想讲的话，就从你最想让人知道的那一秒说起吧。',
     '有时候拍下一张照片，心里那句“快看”比快门还早。',
     '哪怕只是路边碰见一只猫，也值得有人停下来听听。'
   ]},
 night:{title:'夜深了，想说说话',
   zh:/(?:今晚|夜里|深夜|晚上|半夜|夜深|睡前|凌晨|睡不着).{0,14}(?:孤独|孤单|寂寞|想.{0,4}(?:陪|聊|说说话)|没人说话)|(?:都睡了|都睡着了).{0,8}(?:只剩我|就我|只有我)/,
   en:/\b(?:lonely (?:at night|tonight)|(?:at night|tonight|late).{0,20}(?:lonely|someone to talk to)|everyone else is asleep)\b/,
   lines:[
     '到了这个点，连发一句“睡了吗”都要想好久。',
     '白天没来得及说的那些话，一安静下来，又冒出来了。',
     '夜这么静，说半句，停一会儿，也好。'
   ]},
 quiet:{title:'不用聊，坐一会儿',
   zh:/没(?:有)?人陪(?:我|着|$)|想有人(?:在旁边|在身边|陪着|陪我坐)|陪我(?:坐|待|呆)一会|陪陪我|想有个人在|想要陪伴|只想有人在/,
   en:/\b(?:keep me company|sit (?:here )?with me|someone (?:beside me|to sit with))\b/,
   lines:[
     '窗边还有一把椅子。今天可以什么都不讲。',
     '各自做点小事，偶尔听见旁边翻过一页书。这样就挺好。',
     '让小猫再睡一会儿吧。你也不用急着找话说。'
   ]}
};
// null marks explicit solitude preferences. undefined allows the general fallback.
function companyMatch(text,lang){
 if(lang==='zh'?/不(?:太|再|觉得)?(?:孤独|孤单|寂寞)|不(?:想|需要)有人陪|不想陪我|不想(?:再)?聊|不想说话|(?:喜欢|享受)一个人(?:吃|待|走|住|的时光)|享受独处|一个人吃饭.*(?:开心|舒服|自在)|(?:不用|不必|别)陪陪?我|不想要陪伴|不需要陪伴|不需要人陪/.test(text):
   /\b(?:not|never|no longer) (?:feeling |feel )?(?:alone|lonely)|(?:enjoy|love|like|prefer) (?:eating|being|to eat|to be) alone|(?:don't|don’t|do not) (?:want|need) company/.test(text))return null;
 return Object.values(companyCards).find(card=>card[lang].test(text));
}
const lines={
 hello:['嗨，窗边有个空位。','你好呀。今天想从哪句开始都行。','晚上也好，白天也好，进来歇会儿吧。'],
 morning:['早呀。窗帘拉开的时候，给眼睛留两秒钟适应一下。','早安，祝你今天能吃到喜欢的早餐。','早。今天不用一睁眼就跑起来。'],
 home:['回来啦。包先放下，歇一会儿。','到家了呀，终于可以换上舒服的衣服了。','回来了。今天在外面辛苦啦。'],
 night:['晚安。今天就说到这里吧。','晚安，祝你被窝里刚好暖和。','好，睡个好觉。剩下的事情明天再说。'],
 stop:['好，就停在这儿。','嗯，不往下问了。','好。'],
 hear:['嗯，只听这一段，不急着出主意。','好，先不分析。','行，不追问。'],
 mistaken:['嗯，刚才那句没对上。先把它放到一边。','好，收回刚才的猜测。','那就不顺着这个猜法往下讲了。'],
 quiet:['嗯。','慢慢来。','先空一会儿也行。','没想好就先放着。'],
 unsure:['说不上来，也是一种很准确的说法。','没关系，先留个空白。','有时候只能说出个大概，这样也够了。'],
 hug:['想要那种能把下巴搁在对方肩上，很久都不用松开的拥抱。','有时候一个结结实实的拥抱，就比一长串话管用。','想靠一下，哪怕只是两个人肩膀挨着肩膀坐会儿。','嗯，今天好想被好好抱一下啊。'],
 touch:['并肩走的时候，手背偶尔碰到一起，就会觉得这段路可以再长一点。','有个人愿意挨着坐，胳膊靠着胳膊，连发呆都舒服。','有些亲近就藏在过马路时伸过来的那只手里。'],
 friendless:['想随手发句“今天好累啊”，翻了一圈也不知道找谁。那一下挺不好受的。','想有个能聊几句日常的人，哪怕只是互相说说晚饭吃了什么。','有时最想要的，是不用想开场白就能聊起来的那种熟悉。'],
 company:['嗯，想找个人待一会儿。就算一时说不出为什么，也可以。','最想有人陪的时候，哪怕各忙各的，抬头能看到对方也好。','想被人放在心上，连“回来的路上冷不冷”也想有人问一声。','有时候一天里最想有人在的，就是忙完之后，突然安静下来的那几分钟。'],
 noReceiver:['拿起手机的那一刻还挺想分享的，到了选联系人那一步，忽然就空了。','那点分享的兴致还在，却一时想不到能把它递给谁。','有些小事，碰巧有人接上一句，味道就很不一样。'],
 sharing:['喜欢那种随手丢过去一件小事，对面也随手回你一件的日子。','哪怕一句“哈哈我也碰到过”，也能把这件小事接住。','能把路上看见的一点有趣的事，毫无负担地发出去，确实很让人想念。'],
 missing:['偶尔会被一个熟悉的细节带回去。那时候的日子确实存在过。','会想起以前，也可以让今天照常往下过。','有的回忆平时很安静，偏偏会在某个特别普通的瞬间冒出来。'],
 waiting:['等一句回复的时候，屏幕亮一下，心里也会跟着动一下。','一直没有下文，那种悬在半空的感觉挺难熬。','当下能确定的只有还没等到消息。对方心里怎么想，可以先留白。'],
 repair:['两个人闹了别扭，也想等对方往自己这边走一步。','一句“我们待会儿接着说”，有时候能让沉默没那么难等。','在乎这段关系，也会有不想再一个人撑起和好的时候。'],
 limits:['不想勉强自己开口的话，今天先不发。','可以在这里写完，就留在这里。','好，先把主动联系这件事放一边。'],
 nervous:['想跟人熟一点，又怕第一句落空。光在输入框里来回改就够累了。','要开口的那一下，有时比后面聊十分钟都难。','不必一下子聊到心里去。慢慢熟起来，也是一种舒服的速度。'],
 worries:['脑子里排了好多种可能，连最糟的那种都已经过了一遍。','事情还没落定，一直惦记着也挺耗力气。','心里悬着一件事，做别的也总会分一点神过去。'],
 worn:['嗯，今天辛苦了。','能歇的时候，先靠一会儿。','累得连讲讲今天发生了什么，都要攒点力气。','今天也可以有几分钟，什么都不用完成。'],
 awake:['明明周围安静下来了，脑子还不肯下班。','夜里醒着，时间好像比白天走得慢一点。','暂时没睡意也不用赶着讲什么。'],
 sad:['唉，碰上这种心情，确实不太好过。','难过的时候，话说一半也没关系。','今天不一定得有个开心的结尾。','不用急着把这点难受咽下去。'],
 angry:['气还没消的时候，真不想听一长串道理。','嗯，这会儿就是很烦。','有些火气，要过一会儿才有空听听它底下那句委屈。'],
 mixed:['有点高兴，又有点不好受。两种心情可以挤在同一天里。','真是个说不清该高兴还是该叹气的时刻。','这两种感觉都可以留着，不用现在选一个。'],
 relief:['呼，终于有一点能松口气的感觉了。','好一点点也挺好。今天这一小段就算没白过。','那就先享受一下这片刻的轻松。'],
 effort:['做成了！那一瞬间应该特别想找人说一句“看！”','终于弄好了，值得给自己留点高兴的时间。','从卡住到做成，中间那段工夫可真没白花。'],
 proud:['今天这点努力，值得有人认真说一句，做得好。','肯在今天往前走这一步，已经花了心思。','有些事看着不大，真轮到自己动手才知道有多费劲。'],
 happy:['好耶，替今天在旁边画一颗小星星。','嘿，这句读起来都带着笑。','啊，想把这一刻装进透明的小盒子里。','这种小小的开心，值得特意说一声。'],
 delicious:['吃到第一口就想再来一份的那种快乐。','嘿，这家值得在地图上点个星。','好吃这件事，有时候比计划里那一整天都让人期待。'],
 meal:['一说到吃饭，脑子里就有了热气腾腾的画面。','今天这一顿，也算给忙碌按了个暂停。','想起小店里那种刚摆上桌、还得等一等才能入口的热气。'],
 hungry:['肚子在提醒你该顾一顾自己啦。','饿起来的时候，连路过面包店都变得好难。'],
 cat:['小猫出现在今天的故事里了。','路边遇见一只小猫，走过去了都想回头再看一眼。','这个片段旁边很适合画一只小爪印。'],
 dog:['小狗出现了，感觉这段话一下子有了摇来摇去的尾巴。','遇见小狗，路上的几分钟都变得有意思了。'],
 weather:['有些天色，照片拍出来总差那么一点点。','忍不住抬头多看几眼的天空，很适合记在今天这一页。','光落在楼顶的那几分钟，走慢一点才舍得。'],
 rain:['雨天的背景音，总让窗里和窗外像两个世界。','想起雨点在伞面上噼里啪啦，一进屋，声音突然变小的那一下。'],
 ordinary:['嗯，这一小段也算今天的花絮。','有时候就想随口说一句，刚才在干嘛。','这段留在今天，过些天也许还能想起当时的样子。','嗯，讲到哪儿都行。','这一句先好好放在这里。'],
 listen:['嗯，慢慢讲。','说到这里也行。','想说的那部分，按自己的节奏来。','嗯。','不急着给这件事下结论。'],
 continue:['嗯，刚才那段还可以接着说。','好，就从这里往下。','慢慢来，想到一小段就写一小段。'],
 thanks:['不客气。','嗯，能有点用就好。','好呀。'],
 identity:['这里是留灯。当前回应是本地预写短句，想自由聊天可以点「接着聊」，选好想带走的话。'],
 talk:['有时候只是想随便聊两句，哪怕从今天吃了什么开始也很好。','可以先讲一件很小的事，讲着讲着再看想往哪儿聊。'],
 grounded:['把这件事里你能确定的部分先写下来，不知道的地方留空。','要是只留一句“我希望……”，你想在后面填什么？','今天有哪一小步是你愿意做的？还没想好也可以先搁着。'],
 quietAfter:['嗯，这句话先放在这儿。','好，不急着往下走。','先停一停。']
};
const follow={
 noReceiver:['原本只要几秒钟就能说完的小事，找一个听的人反而挺难。','那个想分享的瞬间，本身就值得留下来。'],
 company:['有人记得自己随口提过的一件小事，过几天又主动问起，光想想就挺暖。','能放松地和一个人挨着坐，哪怕不说话，也很难得。'],
 hug:['嗯，想安安稳稳地靠一会儿。','那种不用急着松开，也不用解释为什么的感觉。'],
 missing:['回忆里很舍不得的，往往是当时觉得再平常不过的小事。','想一会儿就好，不必因此做什么决定。'],
 sharing:['来来回回的几句，就能把很普通的一天串起来。','那些看起来没什么要紧的废话，恰恰最像两个人的日常。'],
 repair:['想看到一点对方也愿意好好谈的意思。','心里那句“这次能不能也主动找找我”，说出口有时候挺难。'],
 waiting:['一直猜答案的那部分，尤其消耗人。','可以先让聊天框安静一会儿。'],
 nervous:['有时候真希望能跳过打招呼，直接从熟一点的那天开始。','互相都自在的节奏，慢一点也挺好。'],
 sad:['嗯，难受这件事，说一遍也不一定会过去。','先不用找理由说服自己没事。'],
 worn:['那就先少做一件事，少说两句也行。','嗯，今天已经够长了。'],
 effort:['把这句“做到了”单独记一笔，回头看应该还会很高兴。','光是想想终于不用再跟它较劲，就能松一口气。']
};
const flags={
 noAnswer:/^(?:这[条句次]|你|这一[条句次])?(?:请|先)?(?:别回(?:我|复我|复)?|不要回(?:我|复我|复)?|不用回(?:我|复我|复)?|不用回应|不要回应|不需要回复|只记下来)(?:了|吧|哦|哈|啦)?$/u,
 stop:/^(?:我|现在|今天|那)?(?:先|暂时|就)?(?:不想说(?:话)?|不想聊|不聊|不说|想一个人待(?:一会儿?)?|想安静(?:一下|会儿)?|到这里|到这儿|打住|停一下|停|别说了|算了不说了|闭嘴|别吵)(?:这个|这件事|这事)?(?:了|啦|吧|啊|哦)?$/u,
 noAdvice:/别(?:再|一直)?(?:分析|问|讲道理|劝|建议|教育)|不要(?:再|一直)?(?:问|分析|说教|劝|给.*建议)|先听我说|只想(?:说说|倾诉|吐槽)|不用(?:问|劝|分析|给.*建议|解决)|不想(?:分析|听建议|听道理|被分析|被问|回答)|不需要(?:建议|安慰)|别给.*建议/,
 noContact:/不想(?:找|联系|打扰|发给|发消息|跟.{0,5}聊)|不(?:要|必|用|再|能)(?:再)?(?:联系|发消息|打扰)|别(?:去|让我|再)?(?:找|联系|发|打扰)|不方便联系|对方.*拒绝|不希望我联系/,
 repair:/总是我主动|都[是得]我(?:先|主动|去道歉)|吵架|闹别扭|冷战|和好|道歉|不理我|靠猜|让我猜/,
 noReceiver:/没(?:有)?(?:什么|一个|合适的)?人(?:能|可|好|陪|听|回|说|讲|聊|分享|理)|找不到(?:能|人|可以)|不知道(?:该|能)?(?:发|讲|说|分享)给谁|不知道(?:还能|能|该)?(?:和|跟)谁(?:聊|说|讲|分享)|无人(?:分享|倾诉)|没地方说|没人懂|分享给谁|点开.*联系人/,
 share:/分享的感觉|有人(?:听我|回应|可.{0,2}分享)|互相分享|想(?:跟|和|要)?(?:人|谁)?分享|被喜欢的感觉|日常的亲密/,
 intimacy:/一个人(?:吃饭|走|在家|待着|过节).*(?:无聊|没意思|空)|孤独|寂寞|空落|空荡荡|空虚|心里.*空|孤单|想(?:有|找)个?人|想被(?:喜欢|在乎|爱|关心|惦记)|想谈恋爱|缺爱|想要陪伴|陪陪我|想有人陪|好想有个|不想一个人/,
 success:/终于.{0,14}(?:完成|好了|做完|搞定|弄完|做出来|成功|解决|跑通|交了|通过|考过|熬过|结束)|做到了|搞定了|跑通了|赢了|拿奖|拿到.{0,6}(?:证书|奖|offer)|通过了|过关了/,
 joyful:/开心|太好啦|好高兴|好耶|太棒|真棒|好快乐|好幸福|特别喜欢|太喜欢|好看[啊呀！!]|太美|好漂亮|好美|超棒|好幸运|好兴奋|哈哈哈哈/,
 sad:/难过|不(?:是很|怎么|太)?(?:开心|高兴|好受|顺利|快乐|舒服)|难受|糟糕|失落|委屈|想哭|哭了|伤心|失望|搞砸|失败|没(?:考过|通过|做好|成功)|闷闷的|心情(?:不太好|不好|差)|崩溃|好惨|想躲起来|尴尬|倒霉|淋湿|生病|去世|走丢|丢了|受伤|离开了|死了|很丧|太糟|难吃|分开了/,
 danger:/不想(?:再|继续)?活|活不下去|想(?:要)?结束(?:自己的|自己|我的)?生命|想去死|想死(?:了|掉|啊|[，,。？！!?；;…]|$)|想(?:要)?(?:自杀|自残|轻生|跳楼|跳下去|伤害自己)|我(?:已经|刚|刚刚)?(?:割腕|吃了很多药|吞了很多药|伤害了自己|受不了想死)|准备(?:去死|自杀|跳楼|结束生命)|打算(?:自杀|轻生|跳楼)|没有活下去的理由|活着没意思/
};
const crisisText='这段话需要真人及时听到。留灯只能显示本地文字，无法联系救援。如果你刚刚伤害了自己，或觉得很快会有危险，请马上联系当地急救或让身边的人陪你去急诊。先到有人在的地方，远离可能伤到自己的东西。可以直接说“我现在一个人不太安全，能来陪我一下吗？”';
function conversationState(){return {previous:'',steps:0,hearOnly:false}}
function routeReply(input,mode,state){
 const s=input.trim().replace(/[\s\u200b-\u200f]/gu,'').toLowerCase();
 const t=s.replace(/[。？！.?!~～，,、…呀啊噢呢]+$/u,'');
 const end=s.split(/[，,。？！!?；;]/u).filter(Boolean).pop()||t;
 const single=t.replace(/^(?:嗯|好吧|那个)?[，,]/,'');
 const hit=(re)=>re.test(t);
 const say=(topic,set=lines[topic],type='reply')=>{
   state.previous=topic;
   return {type,topic,text:next(set)};
 };
 const direct=(topic,text,type='reply')=>{state.previous=topic;return {topic,type,text}};
 const checked=t.replace(/(?:并|我)?(?:没有|没|不)(?:想|要)(?:去死|死|自杀|自残|轻生|跳楼|伤害自己)|(?:笑|美|困|累|尬|热|冷|帅|萌|烦|气|爱|疼|痛|急|饿|想|吓|忙|爽|可爱|担心)死我了?|想死你了|想死他了|想死她了/g,'');
 if(flags.danger.test(checked))return direct('safety',crisisText,'safety');
 if(flags.noAnswer.test(single)||flags.noAnswer.test(end)){state.previous='';return null}
 if(flags.stop.test(single)||flags.stop.test(end))return say('stop');
 if(hit(/^(?:你是(?:真人|谁|人吗|机器人|ai|什么)|你会(?:一直陪我|爱我)吗|你真的懂我吗|(?:你)?(?:能|愿意|可以|想)?做我(?:女|男)朋友|你是真人吗)/))return say('identity');
 if(hit(/答偏|人机味|你好像没懂|你没懂|不是这个意思|我没这么说|你误会|猜错|没说到点上|别瞎猜|不对[呀啊吧了]?$|^不是的?$|别装懂|别乱说/)){
   state.hearOnly=true;return say('mistaken')
 }
 if(hit(flags.noAdvice)){state.hearOnly=true;return say('hear')}
 if(/^(?:先|那|好啦|好|那我|我|我先)?(?:晚安|睡了|睡觉了|去睡(?:觉)?了?|准备睡了|要去睡(?:觉)?了|睡啦|去睡啦|先睡了)(?:吧|啦|咯)?$/.test(end.replace(/[~～呀啊]+$/u,'')))return say('night');
 if(hit(/^(?:嗨|在吗|在不在|你好|晚上好|下午好|哈[喽啰]|嗨嗨|hi|hey|hello|有人吗)[嘛吗呀啊哈]*$/iu))return say('hello');
 if(hit(/^(早|早上好|早安|早呀|早啊|早哇)$/u))return say('morning');
 if(hit(/^(?:谢了|谢谢(?:你|啦|了)?|多谢|thanks|谢啦)$/))return say('thanks');
 if(hit(/^(?:嗯嗯|是|是啊|是的|就是|没错|对啊|对呀|是呀|对|对的|就这样|确实|嗯对|大概吧|差不多)$/)&&follow[state.previous])return say(state.previous,follow[state.previous]);
 if(hit(/^(?:我也?)?(?:不知道|不知道怎么说|没想好|说不清|说不上来|说不上什么感觉|不清楚|不知道说什么|还没想好)(?:了|吧)?$/))return say('unsure');
 if(hit(/^(?:[唉嗯啊喔哦哈好…。、呃. ]+|没事|没什么|没啥|算了|行|随便|算啦|都有|没有|是的|有过|好的吧|对|好吧)(?:吧|了)?$/))return say('quiet');
 if(hit(flags.noContact))return say('limits');
 if(hit(/(?:来个|想听|再来|再讲|讲个|说个).{0,3}(?:小故事|故事|轻松的)|^换个话题$|^再来一段$/))return say('story',pieces,'story');
 if(hit(/(?:不想|不要|拒绝|别|不喜欢)(?:被人|被|要|别人)?(?:碰|抱|牵|靠近|肢体接触)/))return direct('boundary','你不想被碰，这句话本身就够清楚了。');
 if(hit(/(?:想|来|要|先|就|只|能|可以)?抱怨|想吐槽|想发发牢骚/))return say('listen');
 if(hit(/想.{0,12}拥抱|想.{0,4}抱(?:一抱|一下|着|住|我)?|抱抱|抱一下|来个拥抱|被(?:人)?抱|要个抱|想靠(?:靠|在|一)/))return say('hug');
 if(hit(/牵(?:个|牵)?手|挨着坐|肢体接触|贴贴|十指相扣/))return say('touch');
 if(hit(/夸(?:夸|一下)我|想听(?:一句)?(?:夸奖|鼓励)|鼓励(?:一下)?我/))return say('proud');
 if(mode==='sort'&&!state.hearOnly){
   if(state.steps<lines.grounded.length)return direct('sort',lines.grounded[state.steps++]);
   return say('quietAfter');
 }
 const success=hit(flags.success)&&!hit(/(?:没|未)(?:有|能|能顺利)?(?:拿到|拿奖|搞定|解决|完成|做好|做到|跑通|赢|通过|过关|成功|考过)/);
 const pain=hit(flags.sad),joy=hit(flags.joyful)||success;
 if(hit(/好多了|好些了|松了?一?口气|不那么难过|没那么(?:难受|累|糟糕)|放心了|轻松多了|没事了|已经不难过|不再难过|不难过了|不孤单了|总算过去了/))return say('relief');
 if(!hit(/(?:不|没)(?:太|是很|怎么)?(?:开心|高兴|快乐)/)&&pain&&joy&&hit(/但|可是|不过|又|一边|有点.*有点/))return say('mixed');
 const card=companyMatch(t,'zh');
 if(card){
   state.companyCard=card;
   return say(card===companyCards.share?'noReceiver':'company',card.lines);
 }
 if(hit(/没睡着|睡不着|失眠|醒了.{0,8}睡不|睡不回|睡不下/))return say('awake');
 if(card!==null&&hit(/(?:我没(?:有)?(?:什么|一个)?朋友|连个说话的人都没有|找不到人说话|身边没(?:有)?朋友)/)&&!hit(/挺好|开心|自在|享受/))return say('company',lines.friendless);
 if(hit(flags.noReceiver))return say('noReceiver');
 if(hit(flags.repair))return say('repair');
 if(hit(/不回(?:我|消息)|没回(?:我|消息)|没理我|等(?:他|她|消息|回复)|已读不回|没收到回复/))return say('waiting');
 if(hit(flags.share))return say('sharing');
 if(hit(/(?:不再|没再|没有|并不|不是|不怎么|没那么|不太|已经不)(?:想念|怀念|想起|想)(?:她|他|那|以前|从前)|我想[他她](?:只|也|可能|应该|大概|或许|就是|有)/))return say('listen');
 if(hit(/想(?:起)?(?:她|他|从前|以前)|怀念|前任|分手|过去那段|放不下|想念/))return say('missing');
 if(hit(/社恐|社交.{0,2}(?:怕|慌|紧张)|不敢.{0,5}(?:发|说|开口|打招呼)|怕打扰|开不了口|不知道怎么(?:开口|打招呼|找人聊天)|怕尴尬/))return say('nervous');
 if(card!==null&&hit(flags.intimacy)&&!hit(/不(?:觉得|再)?空虚/))return say('company');
 if(hit(/烦(?:躁|透|死|得很|人|了|$)|生气|气死|火大|很气|恼火|发火|受够/))return say('angry');
 if(pain)return say('sad');
 if(hit(/焦虑|有点慌|害怕|担心|紧张|怕自己|怕明天|心慌|忐忑/))return say('worries');
 if(success)return say('effort');
 if(hit(/好累|累(?:坏|瘫|了|死)|疲惫|累得|好困|困死|好疲倦|没力气|没精神|很累|好乏|好忙|加班|筋疲力尽|电量耗尽/))return say('worn');
 if(hit(/^(?:我|刚|我刚|终于)?(?:回来了|到家了|到家啦|回到家了|回来啦|刚到家)$/))return say('home');
 if(hit(/好吃|太香|超香|真香|美味|好喝/)&&!hit(/不(?:太)?好吃|不(?:太)?好喝/))return say('delicious');
 if(hit(/好饿|饿了|饿死|肚子饿/))return say('hungry');
 if(hit(/吃了|吃饭|食堂|做饭|早餐|晚饭|午饭|宵夜|夜宵|面包|火锅|泡面/))return say('meal');
 if(hit(/小猫|猫咪|小橘|小狸花|只猫|撸猫|小奶猫|遇到猫|猫猫/))return say('cat');
 if(hit(/小狗|狗狗|金毛|柯基|只狗|小柴犬/))return say('dog');
 if(hit(/夕阳|天空|落日|日落|晚霞|火烧云|彩虹|月亮|晚风|星空/))return say('weather');
 if(hit(/下雨|大雨|雨声|雨天|撑伞|雨点|细雨/))return say('rain');
 if(joy)return say('happy');
 if(hit(/聊聊天|陪我聊|说说话|聊两句|好无聊|无聊死/))return say('talk');
 if(mode==='story'&&!state.hearOnly)return say('story',pieces,'story');
 if(hit(/^然后|^接着|^后来|^继续说/))return say('continue');
 return say(mode==='listen'||state.hearOnly?'listen':'ordinary');
}

const tones={
 quiet:['嗯，你接着说','听到了','慢慢说就好','嗯嗯'],
 friend:{
   worn:['今天这电量怕是只剩一格了','忙到现在，够累的呀'],
   angry:['啊，这也太烦了吧','光听着都觉得窝火'],
   happy:['哇，快说说！','隔着字都能感觉到你在笑'],
   effort:['可以啊，拿下了！','终于搞定啦！'],
   ordinary:['后来呢？','嗯哼，还有吗？'],
   waiting:['是不是手又忍不住去点开聊天框了','等一条消息，时间过得好慢啊']
 },
 warm:['这一会儿不用赶，想说多少都好','辛苦啦，先靠一会儿吧','今天已经够不容易了'],
 joy:['好耶！这一刻值得记下来','真好呀，想听听最开心的那一小段','今天多了一件值得庆祝的小事！'],
 sort:['这件事里，哪一部分最让你挂心？','如果只挑一件事说，会是哪一件？','你希望接下来发生什么？']
};
const threads={
 stillWaiting:['又看了一眼，还是没动静啊。','等得久了，每次点开都盼着能多出一句。'],
 sharedSky:['原来是想把那一刻的天空也分给谁看。','抬头看到的那片天，也想让另一个人看见。'],
 quietCompany:['嗯，就这么坐一会儿。','那就听一会儿窗外的声音吧。'],
 music:['第一遍顺下来时，有没有忍不住又弹了一遍？','那段终于连起来了呀'],
 practice:['原来这一遍背后，已经练了这么久','这么多遍，终于听到自己想要的效果了'],
 replyArrived:['等的那条消息终于来了','刚刚还在等，现在看到回复了呀'],
 longDay:['这么晚才收工啊','忙到这个点，今天真的好长'],
 catDetail:['那只小猫听起来好可爱','原来它长这样呀']
};
function chooseReply(input,mode,state){
 const prior=state.thread,priorCard=state.companyCard;
 state.companyCard=null;
 const result=routeReply(input,mode,state);
 const t=input.trim().replace(/[。！!]+$/,'');
 state.thread=null;
 if(!result||result.type!=='reply'||state.hearOnly||mode==='sort'||mode==='story')return result;
 const topic=result.topic;
 const plain=['ordinary','listen','continue','quiet'].includes(topic);
 let detail;
 if((plain||['effort','happy'].includes(topic))&&!/[没不难]/.test(t)&&/(弹顺|弹下来|练成|弹会|弹通)了/.test(t))detail='music';
 else if(prior==='music'&&plain&&/^(?:我)?(?:都|已经)?练了(?:快|足足|将近)?[一二三四五六七八九十两半数几\d]+个?(?:星期|月|周|天|小时|礼拜|晚上)了?$/.test(t))detail='practice';
 else if(prior==='waiting'&&/^(?:可|可是)?(?:还是|依然|到现在都)没(?:有)?(?:回(?:我|消息)?|动静|消息|回复)$/.test(t))detail='stillWaiting';
 else if(prior==='noReceiver'&&topic==='weather')detail='sharedSky';
 else if(prior==='company'&&/^(?:就|只要)?(?:坐一会儿?|这样就好|安静地坐着|不用说话)$/.test(t))detail='quietCompany';
 else if(prior==='waiting'&&plain&&/^(?:他|她|对方)?(?:终于|刚刚|刚)?回(?:了|我了|消息了)$/.test(t))detail='replyArrived';
 else if(prior==='worn'&&(plain||topic==='home')&&/^(?:我)?(?:现在|刚刚|刚)?才?(?:下班|到家)了?$/.test(t))detail='longDay';
 else if(prior==='cat'&&(plain||topic==='cat')&&/^(?:它是|是)?(?:一只)?(?:橘|白|黑|三花|狸花)(?:色|的|猫|小猫)+$/.test(t))detail='catDetail';
 const bridge=prior&&!state.bridged&&/^(嗯嗯|对呀|是啊)$/.test(t);
 state.thread=detail||(bridge?prior:topic);
 state.bridged=!!bridge;
 const difficult=['worn','worries','sad','angry','nervous','waiting','missing','company','noReceiver'].includes(topic);
 const joyful=['effort','happy','sharing'].includes(topic);
 if(priorCard&&/^(嗯|嗯嗯|对|对呀|是啊|是的|就是|没错|对啊|对的|就是这样)$/.test(t)){
   state.previous=state.thread=priorCard===companyCards.share?'noReceiver':'company';
   result.topic=state.previous;
   result.text=next(state.style==='quiet'?tones.quiet:priorCard.lines);
   return result;
 }
 if(state.style==='quiet'&&(plain||difficult||joyful||detail))result.text=next(tones.quiet);
 else if(detail)result.text=next(threads[detail]);
 else if(state.style==='friend'&&tones.friend[topic])result.text=next(tones.friend[topic]);
 else if(state.style==='warm'&&difficult)result.text=next(tones.warm);
 else if(state.style==='joy'&&['effort','happy'].includes(topic))result.text=next(tones.joy);
 else if(state.style==='sort'&&(plain||difficult))result.text=next(tones.sort);
 return result;
}
