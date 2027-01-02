'use strict';
const $=id=>document.getElementById(id),page=$('page'),stage=$('stage');
const root='assets/', images={rabbit:'rabbit.png',panda:'panda.png',cat:'cat.png',dog:'dog.jpg',china:'china.png',market:'market.jpg',palace:'palace.jpg','post-office':'post-office.jpg',temple:'temple.jpg',carrot:'carrot.jpg',apple:'apple.jpg',balloon:'balloon.jpg',cake:'cake.jpg',gift:'gift.jpg',train:'train.jpg'};
const A=[{id:'rabbit',zh:'兔子',py:'tùzi',vi:'thỏ'},{id:'panda',zh:'熊猫',py:'xióngmāo',vi:'gấu trúc'},{id:'cat',zh:'小猫',py:'xiǎomāo',vi:'mèo'},{id:'dog',zh:'小狗',py:'xiǎogǒu',vi:'cún'}];
const N=['','一','二','三','四','五'],PY=['','yī','èr','sān','sì','wǔ'];const ASK='你叫什么名字？',ASKPY='Nǐ jiào shénme míngzi?',AGE='你几岁？',AGEPY='Nǐ jǐ suì?',ANS='我五岁。',ANSPY='Wǒ wǔ suì.';
const groups=['Chào Pu','Du lịch','Ôn hỏi tên','Video','Học số','Giỏ cà rốt','Nổ bóng','Vận động','Sinh nhật','Khách đến chơi','Hộp quà','Tàu hỏa','Điện thoại','Tìm cặp','Vòng quay','Kết thúc'];
let index=0,token=0,state={},rate=.75,showPinyin=true,stars=new Set(),speakEpoch=0,activeFx=null,musicOn=false,recordedVoice=null,useRecordings=true;
const bg=new Audio(root+'audio/music.mp3');bg.loop=true;bg.volume=.10;
const asset=id=>root+'images/'+images[id],pic=(id,cl='portrait',alt='')=>'<img class="'+cl+'" src="'+asset(id)+'" alt="'+(alt||A.find(a=>a.id===id)?.vi||id)+'">';
const btn=(label,fn,cl='primary',disabled=false)=>'<button class="'+cl+'" onclick="'+fn+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const title=(t,sub='')=>'<h2>'+t+'</h2>'+(sub?'<p class="sub">'+sub+'</p>':'');
const prompt=(zh,py='')=>'<div class="prompt"><div class="cn">'+zh+'</div>'+(py?'<div class="pinyin">'+py+'</div>':'')+'</div>';
const actions=(...items)=>'<div class="actions">'+items.join('')+'</div>';
const hearing=(phrase,caption='🔊 Nghe lại')=>btn(caption,'speak('+JSON.stringify(phrase).replaceAll('"','&quot;')+')','secondary');
const numberBtn=(v,fn,showDigit=true)=>'<button class="word" data-choice="'+v+'" onclick="'+fn+'('+v+')">'+N[v]+(showDigit?' <span style="font-family:PuLatin;font-size:.56em">'+v+'</span>':'')+'</button>';
const feedbackBox=()=>'<div id="feedback" class="feedback" role="status"></div>';
function notice(t){$('notice').textContent=t}
function stopSpeech(){speakEpoch++;if(recordedVoice){recordedVoice.pause();recordedVoice=null;}if(window.speechSynthesis)window.speechSynthesis.cancel();bg.volume=musicOn?.10:0}
function getVoice(){const voices=window.speechSynthesis?.getVoices()||[];const group=voices.filter(v=>/^(zh|cmn)(-|$)/i.test(v.lang.replaceAll('_','-'))&&!/(-HK|-TW|-MO|yue|Cantonese)/i.test(v.lang+' '+v.name));const mainland=group.filter(v=>/CN|Hans|Mandarin|普通话|普通話/i.test(v.lang+' '+v.name));const opts=mainland.length?mainland:group;return opts.find(v=>/Xiaoxiao|Xiaoyi|Google|Ting-Ting|Yaoyao|Huihui/i.test(v.name))||opts[0]}
async function speak(t){
 stopSpeech();const my=speakEpoch,at=token,synth=window.speechSynthesis;
 const num=N.indexOf(t);const isCount=t==='一、二、三、四、五。';
 if(useRecordings&&(num>0||isCount)){
  const a=new Audio(root+'audio/numbers/'+(isCount?'count-1-5':num)+'.mp3');recordedVoice=a;a.volume=.87;bg.volume=.02;
  a.onended=()=>{if(recordedVoice===a){recordedVoice=null;bg.volume=musicOn?.10:0}};
  try{await a.play();return true}catch(e){if(my!==speakEpoch)return false;recordedVoice=null;bg.volume=.1;notice('Bấm nghe lại nếu chưa phát được âm thanh.')}
 }if(!synth){notice('Cô đọc mẫu: '+t);return false}
 let voice=getVoice();if(!voice){await new Promise(r=>setTimeout(r,450));voice=getVoice()}
 if(my!==speakEpoch||at!==token)return false;if(!voice){notice('Chưa có giọng Mandarin. Cô đọc mẫu: '+t+' · Cài giọng Trung Quốc (zh-CN) trên thiết bị.');return false}
 const u=new SpeechSynthesisUtterance(t);u.voice=voice;u.lang='zh-CN';u.rate=rate;u.pitch=1;u.volume=1;bg.volume=.02;notice('');
 u.onend=()=>{if(my===speakEpoch)bg.volume=.10};u.onerror=e=>{if(my===speakEpoch){bg.volume=.10;if(e.error!=='canceled'&&e.error!=='interrupted')notice('Cô đọc mẫu: '+t)}};
 try{synth.speak(u);return true}catch(e){notice('Cô đọc mẫu: '+t);return false}
}
function stopFX(){if(activeFx){activeFx.pause();activeFx=null}}
function fx(name,vol=.50){stopFX();const a=new Audio(root+'audio/'+name+'.mp3');activeFx=a;a.volume=vol;a.play().catch(()=>{});a.onended=()=>{if(activeFx===a)activeFx=null}}
function later(f,ms){const t=token;setTimeout(()=>{if(t===token)f()},ms)}
function sparkle(){let c=$('confetti');c.innerHTML=Array.from({length:26},(_,i)=>'<i style="left:'+Math.random()*100+'%;background:'+['#e7b14d','#7da65f','#d5937c','#d7c97b'][i%4]+';animation-delay:'+Math.random()*.25+'s;--dx:'+(Math.random()*190-95)+'px"></i>').join('');setTimeout(()=>c.innerHTML='',2000)}
function award(id){stars.add(id);refreshFooter();fx('reward',.41);sparkle()}
function feed(t,ok=true){let e=$('feedback');if(e){e.textContent=t;e.className='feedback '+(ok?'good':'bad')}}
function correct(id,msg='真棒！ Đúng rồi!'){feed(msg,true);const e=page.querySelector('[data-choice="'+id+'"]');e?.classList.add('correct');award('p'+index+'-'+(state.round??state.r??0))}
function incorrect(id,msg='Nghe lại rồi thử nhé!'){feed(msg,false);const e=page.querySelector('[data-choice="'+id+'"]');e?.classList.remove('wrong');if(e){void e.offsetWidth;e.classList.add('wrong')}}
function refreshFooter(){ $('basket').innerHTML='<span class="star">🥕</span> Cà rốt: '+stars.size;$('pageNo').textContent=(index+1)+' / '+slides.length;const bar=$('lessonProgress');if(bar)bar.style.width=((index+1)/slides.length*100)+'%';$('prev').disabled=index===0;$('next').disabled=index===slides.length-1 }
function put(html,paper=false,turn=false){page.innerHTML=html;page.className='page'+(turn?' turn':'');stage.classList.toggle('paper',paper);page.querySelectorAll('.pinyin').forEach(e=>e.hidden=!showPinyin)}
const slides=[];
function add(g,title,when,note,draw,enter=null,extra=false){slides.push({g,title,when,note,draw,enter,extra})}
function go(i,turn=true){
 if(i<0||i>=slides.length)return;
 const v=$('lessonVideo');if(v)v.pause();stopSpeech();stopFX();token++;index=i;state={};notice('');if(turn)fx('page',.22);
 put(slides[i].draw(),slides[i].g==='Học số'||slides[i].g==='Vận động',turn);refreshUI();
 if(slides[i].g==='Video')setupVideo();else if(slides[i].enter)later(()=>slides[i].enter(),turn?480:180);
}
function refreshUI(){refreshFooter();$('nav').innerHTML=groups.map(g=>{const i=slides.findIndex(s=>s.g===g);return i<0?'':'<button class="'+(slides[index].g===g?'active':'')+'" onclick="go('+i+')">'+g+'</button>'}).join('');$('guideTime').textContent=slides[index].when;$('guideText').textContent=slides[index].note;$('jumpPage').value=String(index)}
function current(){put(slides[index].draw(),slides[index].g==='Học số'||slides[index].g==='Vận động',false);refreshUI()}
function progress(n,max){return '<div class="progress">'+Array.from({length:max},(_,i)=>'<i class="'+(i<n?'done':i===n?'active':'')+'">'+(i<n?'✓':i+1)+'</i>').join('')+'</div>'}
function choices(ids,fn,captions=false){return '<div class="choice-grid">'+ids.map(id=>'<button class="choice" data-choice="'+id+'" onclick="'+fn+'(\''+id+'\')">'+pic(id,'',A.find(a=>a.id===id)?.vi)+(captions?'<b>'+A.find(a=>a.id===id)?.zh+'</b>':'')+'</button>').join('')+'</div>'}
function voiceAnimal(id){const a=A.find(a=>a.id===id);speak('我叫'+a.zh+'。')}
function ageAnswer(n){speak('我'+N[n]+'岁。')}
function items(id,n,slots=0){return Array.from({length:n},()=>pic(id,'item appear')).join('')+Array.from({length:Math.max(0,slots-n)},()=>'<span class="item empty">·</span>').join('')}
function numberPrompt(n){return prompt(N[n],PY[n])}
function gameEnd(h='真棒，Pu！',sub='Pu đã hoàn thành nhiệm vụ.'){return '<div class="tag">Hoàn thành</div>'+pic('rabbit','portrait')+title(h,sub)+actions(btn('Chơi lại','go(index,false)','secondary'),btn('Trang tiếp theo →',index===slides.length-1?'goClosing()':'go(index+1)'))}
add('Chào Pu','Sinh nhật của Pu','0–4 phút','Chào Pu, hỏi bé nhớ 兔子 không. Nói 你好！, để bé đáp lại. Cho Pu biết hôm nay sẽ chuẩn bị sinh nhật.',()=>'<div class="split hero-grid"><div class="copy"><span class="tag">Bài 3</span><h1>Sinh nhật<br>của Pu</h1><div class="cn" style="margin-top:8px">生日快乐！</div><p class="sub">Cùng 兔子 đếm, chuẩn bị bánh và gặp bạn mới.</p>'+actions(btn('Bắt đầu →','go(1)'),hearing('你好！','🔊 Chào 兔子'))+'</div><div class="hero-img">'+pic('rabbit','portrait large')+pic('cake','cake-sticker')+'</div></div>');
add('Chào Pu','你好，Pu！','0–4 phút','Cô vẫy tay, nói 你好. Pu đáp lại. Ôn câu hỏi tên bằng lời nói nếu bé còn nhớ.',()=>'<div class="split"><div class="greet-rabbit">'+pic('rabbit','portrait large')+'<span class="wave" aria-hidden="true">👋</span></div><div>'+prompt('你好，Pu！','Nǐ hǎo, Pu!')+actions(hearing('你好！'),btn('Pu chào bạn rồi!','award(\'hello\');go(2)'))+'</div></div>',()=>speak('你好！'));
const places=[['china','Vạn Lý Trường Thành','中国'],['market','Chợ Bến Thành','越南'],['temple','Thiên Đàn · Bắc Kinh','中国'],['palace','Dinh Độc Lập · TP.HCM','越南'],['post-office','Bưu điện Trung tâm · TP.HCM','越南']];
for(const [id,label,answer] of places)add('Du lịch',label,'4–10 phút','Cho Pu nghe 兔子在哪里？ (Thỏ đang ở đâu?) và quan sát ảnh thật. Đợi Pu nói 中国 hoặc 越南 rồi mới cho chọn. Không yêu cầu bé thuộc từ mới trong câu hỏi.',()=>'<h2 class="cn" style="font-size:clamp(32px,4vw,54px)">兔子在哪里？</h2><div class="pinyin">Tùzi zài nǎlǐ?</div>'+'<div class="split"><div>'+pic(id,'photo contain',label)+'<p class="small">'+label+'</p></div><div class="copy">'+actions(hearing('兔子在哪里？','🔊 Nghe câu hỏi'))+'<div class="choice-grid two" style="gap:12px;width:100%;margin-top:16px"><button class="word" data-choice="中国" onclick="country(\'中国\',\''+answer+'\')">中国</button><button class="word" data-choice="越南" onclick="country(\'越南\',\''+answer+'\')">越南</button></div>'+actions(hearing('中国','🔊 中国'),hearing('越南','🔊 越南'))+feedbackBox()+'</div></div>',()=>speak('兔子在哪里？'));
function country(v,ans){if(state.correct)return;if(v===ans){state.correct=true;correct(v);later(()=>speak(v),500)}else incorrect(v)}
add('Ôn hỏi tên','兔子 hỏi tên','10–16 phút','Cô cho Pu nghe câu hỏi rồi tự trả lời 我叫 Pu。 Không hiện câu trả lời trước; cô xác nhận sau khi bé nói.',()=>'<div class="split">'+pic('rabbit','portrait large')+'<div>'+prompt(ASK,ASKPY)+actions(hearing(ASK),btn('Pu đã trả lời!','nameReveal()'))+'<div id="nameAnswer"></div></div></div>',()=>speak(ASK));
function nameReveal(){$('nameAnswer').innerHTML=prompt('我叫 Pu。','Wǒ jiào Pu.');award('name')}
const doors=['panda','cat','dog','rabbit'];
add('Ôn hỏi tên','Cánh cửa bí mật','10–16 phút','Pu chọn cửa, gõ ba lần, nghe 你叫什么名字？ rồi hỏi. Cô bấm mở khi Pu nói xong. Lặp với 4 bạn (熊猫, 小猫, 小狗, 兔子), không yêu cầu đọc chữ.',doorDraw);
function doorDraw(){if(!state.opened)state={opened:new Set(),pick:-1,knocks:0,locked:false};return title('Ai ở sau cánh cửa?','Gõ cốc cốc cốc!')+'<div class="doors">'+doors.map((id,i)=>'<div class="door-box '+(state.opened.has(i)?'open settled':'')+'" id="door'+i+'">'+pic(id,'')+'<button class="door-front" onclick="knock('+i+')" aria-label="Gõ cửa '+(i+1)+'">'+(i+1)+'<i></i></button></div>').join('')+'</div><div class="progress" id="knockDots">'+[1,2,3].map(n=>'<i class="'+(n<=state.knocks?'done':'')+'">'+n+'</i>').join('')+'</div><div id="doorCue" class="feedback">Chọn một cửa nhé!</div><div id="doorActions"></div>'}
function knock(i){if(state.locked||state.opened.has(i))return;if(state.pick!==i){state.pick=i;state.knocks=0}state.knocks++;const d=$('door'+i);page.querySelectorAll('.door-box').forEach(e=>e.classList.remove('selected'));d.classList.add('selected');d.classList.remove('knocking');void d.offsetWidth;d.classList.add('knocking');fx('knock',.6);$('knockDots').innerHTML=[1,2,3].map(n=>'<i class="'+(n<=state.knocks?'done':'')+'">'+n+'</i>').join('');$('doorCue').textContent='Cốc! '+state.knocks+'/3';if(state.knocks===3){state.locked=true;$('doorCue').innerHTML='<span class="cn" style="font-size:36px">'+ASK+'</span>';$('doorActions').innerHTML=actions(hearing(ASK),btn('Pu hỏi xong — mở cửa!','revealDoor()'));later(()=>{if(!state.opened.has(i))speak(ASK)},460)}}
function revealDoor(){const i=state.pick;if(i<0||state.knocks!==3||state.opened.has(i))return;state.opened.add(i);$('door'+i).classList.add('open');$('doorCue').textContent='Cửa đang mở…';$('doorActions').innerHTML='';fx('gateOpen',.5);later(()=>{fx('gateMagic',.43);$('doorCue').innerHTML='<span class="cn" style="font-size:40px">我叫'+A.find(a=>a.id===doors[i]).zh+'。</span>'},1800);later(()=>{voiceAnimal(doors[i]);$('doorActions').innerHTML=actions(btn('🔊 Nghe lại','voiceAnimal(\''+doors[i]+'\')','secondary'),btn(state.opened.size===doors.length?'Hoàn thành!':'Gặp bạn khác','nextDoor()'))},2750)}
function nextDoor(){if(state.opened.size===doors.length){award('doors');put(gameEnd('真棒，Pu！','Pu đã gặp cả bốn bạn.'));return}state.pick=-1;state.knocks=0;state.locked=false;current()}
add('Ôn hỏi tên','Pu tự giới thiệu','10–16 phút','Cho Pu tự giới thiệu bằng mẫu 我叫 Pu。. Cô nói tên mình để đổi vai; không bắt Pu đọc Pinyin.',()=>title('Đến lượt Pu!')+'<div class="split"><div class="prompt"><div class="cn">Pu</div><p class="sub">Bảng tên của con</p></div><div>'+prompt(ASK,ASKPY)+actions(hearing(ASK),btn('Pu đã nói tên!','selfIntro()'))+'<div id="selfAnswer"></div></div></div>',()=>speak(ASK));
function selfIntro(){$('selfAnswer').innerHTML=prompt('我叫 Pu。','Wǒ jiào Pu.');award('self')}
add('Video','Video: Đếm cùng 兔子','16–22 phút','Mở video 20 giây, gồm hai lượt đếm theo bản ghi từ video của cô. Dừng để Pu đếm theo, phát lại nếu cần.',()=>title('Cùng 兔子 đếm!','Xem và đếm theo bạn thỏ.')+'<div class="video-wrap"><video id="lessonVideo" controls preload="metadata" playsinline src="assets/video/dem-1-5.mp4"></video><div class="small"></div>'+actions(btn('▶ Phát video','playVideo()'),btn('↻ Xem lại','replayVideo()','secondary'))+'</div>',setupVideo);
function setupVideo(){const v=$('lessonVideo');if(!v)return;v.volume=.9;v.onplay=()=>{stopSpeech();bg.volume=.015};v.onpause=()=>{bg.volume=musicOn?.10:0};v.ontimeupdate=()=>{};v.onended=()=>{bg.volume=musicOn?.10:0;award('video')}}
function playVideo(){const v=$('lessonVideo');v.volume=.9;stopSpeech();v.play().catch(()=>notice('Bấm nút phát trên video để chạy.'))}
function replayVideo(){$('lessonVideo').currentTime=0;playVideo()}
for(let n=1;n<=5;n++)add('Học số','Số '+n+' · '+N[n],'16–22 phút','Lấy '+n+' đồ vật thật. Pu chạm lần lượt mỗi vật đúng một lần và nói số tương ứng. Tách việc học số khỏi mẫu câu hỏi tuổi; không cần viết chữ Hán.',()=>countDraw(n),()=>speak(N[n]));
function countDraw(n){
 if(state.count===undefined)state.count=0;
 const obj=n%2?'carrot':'apple',done=state.count>=n,vi=obj==='carrot'?'cà rốt':'táo';
 return title('Đếm cùng 兔子')+'<div class="num-layout"><div><div class="huge-cn">'+N[n]+'</div><div class="pinyin">'+PY[n]+'</div><div class="num-disc">'+n+'</div>'+actions(hearing(N[n],'🔊'))+'</div><div><div class="item-tray" id="countTray">'+items(obj,state.count,n)+'</div><div class="count-controls"><button class="count-pick '+(done?'count-finished':'')+'" onclick="countAdd('+n+')" aria-label="Thêm một '+vi+'" '+(done?'disabled':'')+'>'+pic(obj,'count-pick-image',vi)+'<span class="count-plus" aria-hidden="true">'+(done?'✓':'+')+'</span></button><span class="count-arrow" aria-hidden="true">↑</span><button class="count-reset" aria-label="Đếm lại" title="Đếm lại" onclick="go(index,false)">↻</button></div><div id="feedback" class="feedback count-feedback">'+(done?'真棒！ '+N[n]+' ✓':'')+'</div></div></div>'
}
function countAdd(n){if(state.count>=n)return;state.count++;current();speak(N[state.count]);if(state.count===n){stars.add('count'+n);refreshFooter();sparkle()}}
add('Học số','一 二 三 四 五','22–24 phút','Cho Pu chọn một số bất kỳ, nghe lại, chỉ số lượng đồ vật. Đổi thứ tự để kiểm tra bé không chỉ thuộc dãy số.',()=>title('Những con số của Pu','Chạm vào số để nghe và đếm.')+'<div class="number-strip">'+[1,2,3,4,5].map(n=>'<button class="num-card" onclick="speak(\''+N[n]+'\')"><span class="cn">'+N[n]+'</span><span class="digit">'+n+'</span><div class="little-items">'+Array.from({length:n},()=>pic('apple','')).join('')+'</div></button>').join('')+'</div>'+actions(hearing('一、二、三、四、五。','🔊 Đếm từ 1 đến 5')));
add('Giỏ cà rốt','Giỏ cà rốt','24–31 phút','Mỗi lượt cô bấm nghe số. Pu chọn số lượng cà rốt, chạm từng củ và kiểm tra. Nếu sai, cho bé đếm lại, không trừ điểm.',basketDraw,()=>speak(N[state.target]));
const basketOrder=[1,3,2,5,4];
function shuffled(){let a=[1,2,3,4,5];for(let i=4;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function basketDraw(){if(state.round===undefined)state={round:0,count:0,picks:[],order:shuffled(),checked:false};if(state.target===undefined)state.target=state.order[0];return title('Giỏ cà rốt của 兔子','Nghe số, bỏ đúng số củ vào giỏ.')+progress(state.round,5)+'<div class="game-grid"><div class="game-left">'+pic('rabbit','portrait')+actions(btn('🔊 Nghe số','speak(N[state.target])'))+ '<div class="carrot-source">'+Array.from({length:5},(_,i)=>'<button class="carrot-pick" onclick="basketAdd('+i+')" '+(state.picks.includes(i)||state.checked?'disabled':'')+'>'+pic('carrot','')+'</button>').join('')+'</div>'+'</div><div><div class="item-tray">'+items('carrot',state.count,5)+'</div>'+actions(btn('Bớt một củ','basketRemove()','secondary',state.count===0||state.checked),btn(state.checked?'Lượt tiếp theo →':'Kiểm tra','basketCheck()'))+feedbackBox()+'</div></div>'}
function basketAdd(i){if(state.checked||state.count===5)return;if(i===undefined)i=[0,1,2,3,4].find(x=>!state.picks.includes(x));if(state.picks.includes(i))return;state.picks.push(i);state.count=state.picks.length;current();speak(N[state.count])}
function basketRemove(){if(state.checked||!state.count)return;state.picks.pop();state.count=state.picks.length;current()}
function basketCheck(){if(state.checked){if(state.round===4){award('basket');put(gameEnd());return}state.round++;state.target=state.order[state.round];state.count=0;state.picks=[];state.checked=false;current();speak(N[state.target]);return}if(state.count!==state.target){incorrect('', 'Đếm lại số củ cà rốt nhé!');return}state.checked=true;current();correct('',N[state.target]+'！ Đúng số rồi!')}
add('Nổ bóng','Bóng bay sinh nhật','31–35 phút','Pu nghe số, rồi chạm nổ đúng số lượng bóng. Sau khi bấm kiểm tra, nếu nhầm thì làm lại lượt; không trừ điểm. Đếm thật chậm khi bấm.',balloonDraw,()=>speak(N[state.target]));
const balloonOrder=[2,4,1,5,3];
function balloonDraw(){if(state.round===undefined)state={round:0,order:shuffled(),popped:new Set(),checked:false};if(state.target===undefined)state.target=state.order[0];return title('Bóng bay sinh nhật','Nghe số rồi làm nổ đúng số bóng!')+progress(state.round,5)+actions(btn('🔊 Nghe số','speak(N[state.target])'))+'<div class="pop-row">'+Array.from({length:5},(_,i)=>'<button class="pop-balloon '+(state.popped.has(i)?'popped':'')+'" onclick="popBalloon('+i+')" '+(state.popped.has(i)||state.checked?'disabled':'')+' aria-label="Bóng '+(i+1)+'">'+(state.popped.has(i)?'✓':pic('balloon',''))+'</button>').join('')+'</div>'+actions(btn('Làm lại lượt','balloonReset()','secondary'),btn(state.checked?'Lượt tiếp theo →':'Kiểm tra','balloonCheck()'))+feedbackBox()}
function popBalloon(i){if(state.checked||state.popped.has(i))return;state.popped.add(i);current();fx('balloonPop',.45);later(()=>speak(N[state.popped.size]),260)}
function balloonReset(){state.popped=new Set();state.checked=false;current();speak(N[state.target])}
function balloonCheck(){if(state.checked){if(state.round===4){award('balloon');put(gameEnd());return}state.round++;state.target=state.order[state.round];state.popped=new Set();state.checked=false;current();speak(N[state.target]);return}if(state.popped.size!==state.target){incorrect('','Pu thử lại lượt này nha!');return}state.checked=true;current();correct('',N[state.target]+'！ 真棒！')}
add('Vận động','Thỏ nói, Pu làm','35–39 phút','Cô cho Pu đứng cạnh bàn. Nghe số, vỗ tay hoặc nhảy đúng số lần. Cô đếm cùng Pu, sau đó xác nhận. Đổi vai, Pu hô số để cô làm.',motionDraw,()=>speak(N[state.target]));
const motionOrder=[3,1,5,2,4];
function motionDraw(){if(state.round===undefined)state={round:0,target:motionOrder[0]};return title('Thỏ nói, Pu làm!','Nghe số rồi '+(['vỗ tay','nhảy','giơ ngón tay','bước chân','vỗ tay'][state.round])+' đúng số lần.')+progress(state.round,5)+'<div class="split">'+pic('rabbit','portrait large')+'<div class="game-left"><div class="game-icon">'+(['👏','🐾','✋','👣','👏'][state.round])+'</div>'+actions(btn('🔊 Nghe lệnh','speak(N[state.target])'),btn('Pu làm xong!','motionNext()'))+'</div></div>'}
function motionNext(){award('move'+state.round);if(state.round===4){put(gameEnd());return}state.round++;state.target=motionOrder[state.round];current();later(()=>speak(N[state.target]),500)}
add('Sinh nhật','Bánh sinh nhật của Pu','39–45 phút','Gợi chuyện về tuổi Pu; đặt bánh giả và 5 cây nến thật không thắp lửa hoặc đồ chơi. Cho Pu cắm từng nến rồi cùng đếm, sau đó giới thiệu 你几岁？',()=>title('Sinh nhật của Pu','Pu cắm đủ 5 cây nến cho bánh sinh nhật nhé!')+'<div class="split"><div class="copy">'+pic('rabbit','portrait')+'<div class="cn" style="margin-top:5px">五</div></div><div>'+cakeBoard(0)+actions(btn('Cắm nến →','go(index+1)'))+'</div></div>');
function cakeBoard(n,blown=false){const pos=[[38,52],[44,48],[50,45],[56,48],[62,52]];return '<div class="cake-board '+(blown?'blown':'')+'">'+pic('cake','')+pos.slice(0,n).map(([x,y])=>'<span class="candle" style="left:'+x+'%;top:'+y+'%"></span>').join('')+'</div>'}
add('Sinh nhật','Cắm nến','39–45 phút','Bé tự cắm hoặc chạm từng cây nến. Mỗi cây một số. Khi đủ 5, nhắc 五 rồi hỏi 你几岁？.',candleDraw);
function candleDraw(){if(state.n===undefined)state.n=0;return title('Cắm nến cho bánh')+'<div class="split"><div class="copy"><div class="huge-cn">'+(state.n?N[state.n]:'五')+'</div><div class="num-disc">'+state.n+'/5</div>'+actions(btn('Thêm nến','addCandle()','primary',state.n===5),btn('Cắm lại','go(index,false)','secondary'))+'<div id="feedback" class="feedback">'+(state.n===5?'五！ Đủ 5 cây nến rồi.':'')+'</div></div><div>'+cakeBoard(state.n)+'</div></div>'}
function addCandle(){if(state.n>=5)return;state.n++;current();speak(N[state.n]);if(state.n===5){stars.add('cake');refreshFooter();sparkle()}}
add('Sinh nhật','你几岁？','45–49 phút','Cô hỏi Pu 你几岁？. Chờ bé trả lời tự nhiên; nếu bé quên, chỉ 5 nến và gợi 我五岁。. Không cho bé đọc trước.',()=>title('兔子 hỏi tuổi Pu')+'<div class="split">'+cakeBoard(5)+'<div>'+prompt(AGE,AGEPY)+actions(hearing(AGE),btn('Pu đã trả lời!','ageReveal()'))+'<div id="ageReveal"></div></div></div>',()=>speak(AGE));
function ageReveal(){$('ageReveal').innerHTML=prompt(ANS,ANSPY)+actions(hearing(ANS));speak(ANS);stars.add('age');refreshFooter()}
add('Sinh nhật','我五岁。','45–49 phút','Cô chỉ vào Pu khi hỏi, Pu chỉ vào mình để nói 我五岁。. Đổi vai: Pu hỏi cô; cô trả lời tuổi thật. Không bắt bé đọc chữ.',()=>'<div class="split">'+cakeBoard(5)+'<div>'+prompt(ANS,ANSPY)+actions(hearing(ANS,'🔊 Nghe mẫu'),btn('Hỏi lại Pu','speak(AGE)'))+'</div></div>',()=>speak(ANS));
const guests=[{id:'panda',age:3},{id:'cat',age:4},{id:'dog',age:5}];
for(const g of guests)add('Khách đến chơi','Bạn '+A.find(x=>x.id===g.id).vi+' đến dự tiệc','49–54 phút','Đây là tuổi giả định trong câu chuyện. Pu hỏi tên, nghe trả lời; rồi hỏi tuổi, nghe 我…岁。 Chọn số nến phù hợp. Có thể cho Pu đổi vai.',()=>guestDraw(g),()=>speak(ASK));
function guestDraw(g){if(state.phase===undefined)state.phase=0;const a=A.find(x=>x.id===g.id);let right='';if(state.phase===0)right=prompt(ASK,ASKPY)+actions(hearing(ASK),btn('Pu hỏi tên xong!','guestNext()'));if(state.phase===1)right=prompt('我叫'+a.zh+'。','Wǒ jiào '+a.py+'.')+actions(hearing('我叫'+a.zh+'。'),btn('Hỏi tuổi bạn →','guestNext()'));if(state.phase===2)right=prompt(AGE,AGEPY)+actions(hearing(AGE),btn('Pu hỏi tuổi xong!','guestNext()'));if(state.phase===3)right=title('Bạn mấy tuổi?','Nghe lời giới thiệu và chọn đúng số nến.')+actions(hearing('我'+N[g.age]+'岁。','🔊 Nghe bạn nói'))+'<div class="age-options">'+[3,4,5].map(n=>'<button class="cake-option" aria-label="Bánh có '+n+' nến" data-choice="'+n+'" onclick="guestPick('+n+')">'+cakeBoard(n)+'</button>').join('')+'</div>'+feedbackBox();if(state.phase===4)right=prompt('我'+N[g.age]+'岁。','Wǒ '+PY[g.age]+' suì.')+'<div style="max-width:250px;margin:auto">'+cakeBoard(g.age)+'</div>'+actions(hearing('我'+N[g.age]+'岁。'),btn('Gặp bạn khác →','go(index+1)'));return title('Bạn mới đến sinh nhật')+'<div class="split"><div class="guest-info">'+pic(g.id,'portrait large')+'<div class="cn" style="font-size:38px">'+a.zh+'</div></div><div>'+right+'</div></div>'}
function activeGuest(){return guests[slides.slice(0,index+1).filter(s=>s.g==='Khách đến chơi').length-1]}
function guestNext(){const g=activeGuest();state.phase++;current();if(state.phase===1)voiceAnimal(g.id);if(state.phase===2)speak(AGE);if(state.phase===3)ageAnswer(g.age)}
function guestPick(n){const g=activeGuest();if(state.phase!==3)return;if(n!==g.age){incorrect(n);return}correct(n);state.phase=4;later(()=>{current();ageAnswer(g.age)},900)}
add('Kết thúc','Thổi nến nào!','57–60 phút','Sau khi Pu nói 我五岁。, cô cho bé giả vờ thổi nến và chạm nút. Không dùng lửa thật trước màn hình hoặc thu microphone.',()=>title('生日快乐，Pu！')+'<div class="split"><div>'+cakeBoard(5,!!state.blown)+'</div><div>'+prompt('我五岁。',ANSPY)+actions(hearing(ANS),btn('Thổi nến!','blow()', 'primary',!!state.blown))+'<div id="feedback" class="feedback">'+(state.blown?'生日快乐！':'')+'</div>'+(state.blown?actions(btn('Tạm biệt →','goClosing()')):'')+'</div></div>');
function goClosing(){go(slides.findIndex(s=>s.title==='Tạm biệt 兔子'))}
function blow(){if(state.blown)return;state.blown=true;current();award('birthday');later(()=>speak('生日快乐！'),600)}
add('Kết thúc','Pu tự giới thiệu','54–57 phút','Kiểm tra độc lập: cô hỏi tên rồi hỏi tuổi. Chờ 4–5 giây trước khi gợi. Cuối buổi khen sự cố gắng, không đánh giá dựa vào đọc chữ.',()=>title('Pu giới thiệu bản thân','Nói tên và tuổi cho 兔子 nghe nhé.')+'<div class="split">'+pic('rabbit','portrait large')+'<div>'+prompt(ASK,ASKPY)+prompt(AGE,AGEPY)+actions(hearing(ASK,'🔊 Hỏi tên'),hearing(AGE,'🔊 Hỏi tuổi'),btn('Pu nói được rồi!','introFinal()'))+'<div id="introAnswer"></div></div></div>');
function introFinal(){$('introAnswer').innerHTML=prompt('你好！我叫 Pu，我五岁。','Nǐ hǎo! Wǒ jiào Pu, wǒ wǔ suì.')+actions(btn('Thổi nến →','go(index+1)'),btn('Trò dự phòng','go(slides.findIndex(s=>s.extra))','secondary'));award('intro')}
add('Hộp quà','Hộp quà sinh nhật','Dự phòng · 5–7 phút','Mở món quà, đếm các đồ vật, chọn đúng số. Có 5 lượt; có thể bỏ qua nếu đủ thời gian.',giftDraw,null,true);
const giftOrder=[4,2,5,1,3];
function giftDraw(){if(state.r===undefined)state={r:0,open:false,done:false};let n=giftOrder[state.r];return title('Hộp quà sinh nhật','Mở quà, đếm đồ vật rồi chọn số.')+progress(state.r,5)+(state.open?'<div class="item-tray">'+items('apple',n)+'</div><div class="age-options" style="margin-top:13px">'+[1,2,3,4,5].map(x=>numberBtn(x,'giftPick')).join('')+'</div>'+feedbackBox():pic('gift','gift-choice')+actions(btn('Mở quà!','giftOpen()')))+(state.done?actions(btn('Quà tiếp theo →','giftNext()')):'')}
function giftOpen(){if(state.open)return;state.open=true;fx('chestOpen',.5);later(()=>{current();fx('gateMagic',.4)},1600)}
function giftPick(n){if(!state.open||state.done)return;if(n!==giftOrder[state.r])return incorrect(n);state.done=true;current();correct(n);later(()=>speak(N[n]),500)}
function giftNext(){if(state.r===4){award('gift');put(gameEnd());return}state.r++;state.open=false;state.done=false;current()}
add('Tàu hỏa','Tàu hỏa đón bạn','Dự phòng · 5–8 phút','Pu nghe số, đón đủ số bạn lên tàu. Chạm mỗi bạn một lần. Cô đếm cùng bé; bớt về nếu quá số lượng.',trainDraw,()=>speak(N[state.target]),true);
const trainOrder=[2,5,3,1,4];
function trainDraw(){if(state.r===undefined)state={r:0,target:trainOrder[0],count:0,done:false};return title('Tàu hỏa đón bạn','Đón đúng số bạn lên tàu!')+progress(state.r,5)+actions(btn('🔊 Nghe số','speak(N[state.target])'))+'<div class="train-line '+(state.done?'departing':'')+'">'+pic('train','train-engine')+Array.from({length:state.count},(_,i)=>'<div class="cart">'+pic(A[i%4].id,'item')+'</div>').join('')+'</div>'+actions(btn('Đón một bạn','trainAdd()','primary',state.done||state.count===5),btn('Bớt một bạn','trainRemove()','secondary',!state.count||state.done),btn(state.done?'Lượt tiếp theo →':'Kiểm tra','trainCheck()'))+feedbackBox()}
function trainAdd(){if(state.done||state.count===5)return;state.count++;current();speak(N[state.count])}
function trainRemove(){if(state.done||!state.count)return;state.count--;current()}
function trainCheck(){if(state.done){if(state.r===4){award('train');put(gameEnd());return}state.r++;state.target=trainOrder[state.r];state.count=0;state.done=false;current();speak(N[state.target]);return}if(state.count!==state.target)return incorrect('','Đếm lại các bạn trên tàu nha!');state.done=true;current();correct('','Đúng số bạn rồi!');later(()=>{if(state.done)fx('train',.48)},650)}
add('Điện thoại','Điện thoại hỏi tuổi','Dự phòng · 5–7 phút','Bạn thú gọi điện hỏi tên rồi hỏi tuổi Pu. Sau đó đổi vai, Pu hỏi tuổi bạn và nghe câu trả lời. Có 3 lượt; luyện phản xạ không cần nhìn chữ.',phoneDraw,()=>fx('phoneRing',.42),true);
function phoneDraw(){if(state.r===undefined)state={r:0,phase:0};let g=guests[state.r],a=A.find(x=>x.id===g.id),body='';if(state.phase===0)body='<div class="phone">☎</div>'+actions(btn('A lô!','phoneNext()'),btn('Nghe chuông','fx(\'phoneRing\',.42)','secondary'));if(state.phase===1)body=prompt(ASK,ASKPY)+actions(hearing(ASK),btn('Pu trả lời rồi!','phoneNext()'));if(state.phase===2)body=prompt(AGE,AGEPY)+actions(hearing(AGE),btn('Pu trả lời rồi!','phoneNext()'));if(state.phase===3)body=prompt(AGE,AGEPY)+actions(hearing(AGE),btn('Pu hỏi tuổi bạn xong!','phoneNext()'));if(state.phase===4)body='<div class="split">'+pic(g.id,'portrait')+'<div>'+prompt('我'+N[g.age]+'岁。','Wǒ '+PY[g.age]+' suì.')+actions(hearing('我'+N[g.age]+'岁。'),btn('Cuộc gọi tiếp theo','phoneNext()'))+'</div></div>';return title('Điện thoại của bạn thú',state.phase===0?'Reng reng! Có bạn gọi Pu.':state.phase===3?'Đến lượt Pu hỏi bạn.':'Cùng nói tiếng Trung qua điện thoại!')+progress(state.r,3)+body}
function phoneNext(){let g=guests[state.r];if(state.phase===4){if(state.r===2){award('phone');put(gameEnd());return}state.r++;state.phase=0;current();fx('phoneRing',.42);return}state.phase++;current();if(state.phase===1)speak(ASK);if(state.phase===2||state.phase===3)speak(AGE);if(state.phase===4)ageAnswer(g.age)}
/* Optional memory game: one written numeral matched to a photo quantity. */
add('Tìm cặp','Lật thẻ tìm cặp','Dự phòng · 5–8 phút','Pu lật hai thẻ để tìm số và đúng số lượng táo. Khi lật thẻ số, nghe âm số tương ứng. Cô cho Pu tự đếm ảnh. Không trừ điểm nếu sai; lật lại sau một lúc.',memoryDraw,null,true);
function shuffleList(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function memoryDraw(){
 if(!state.deck)state={deck:shuffleList([1,2,3,4,5].flatMap(n=>[{n,kind:'number'},{n,kind:'photos'}])),open:[],matched:new Set(),locked:false};
 const count=state.matched.size/2;
 return title('Lật thẻ tìm cặp')+'<div class="memory-top">'+pic('rabbit','memory-rabbit')+'<div class="memory-stars">'+Array.from({length:5},(_,i)=>'<span class="'+(i<count?'won':'')+'">★</span>').join('')+'</div><button class="icon-replay" onclick="go(index,false)" aria-label="Chơi lại">↻</button></div><div class="memory-grid">'+state.deck.map((c,i)=>{
 const face=state.open.includes(i)||state.matched.has(i);
 const content=!face?pic('gift','memory-gift'):(c.kind==='number'?'<span class="memory-hanzi">'+N[c.n]+'</span><span class="memory-digit">'+c.n+'</span>':'<div class="memory-photos">'+Array.from({length:c.n},()=>pic('apple','')).join('')+'</div>');
 return '<button class="memory-card '+(face?'flipped':'')+' '+(state.matched.has(i)?'matched':'')+'" onclick="memoryFlip('+i+')" aria-label="Lật thẻ '+(i+1)+'" '+(state.locked||state.matched.has(i)?'disabled':'')+'>'+content+(state.matched.has(i)?'<span class="memory-check">✓</span>':'')+'</button>';
 }).join('')+'</div><div id="feedback" class="feedback">'+(count===5?'真棒！ 🎉':'')+'</div>'+(count===5?actions(btn('↻','go(index,false)','secondary'),btn('→','go(index+1)')):'');
}
function memoryFlip(i){
 if(state.locked||state.matched.has(i)||state.open.includes(i))return;
 state.open.push(i);const c=state.deck[i];current();fx('page',.26);if(c.kind==='number')speak(N[c.n]);
 if(state.open.length<2)return;
 const [a,b]=state.open,first=state.deck[a],second=state.deck[b];state.locked=true;
 if(first.n===second.n&&first.kind!==second.kind){
  later(()=>{state.matched.add(a);state.matched.add(b);state.open=[];state.locked=false;current();award('memory-'+first.n);later(()=>speak(N[first.n]),450)},500)
 }else later(()=>{state.open=[];state.locked=false;current()},1450)
}
/* Optional wheel: discover four animals and rehearse name / age. */
const wheelFriends=[{id:'rabbit',age:5},{id:'panda',age:3},{id:'cat',age:4},{id:'dog',age:5}];
add('Vòng quay','Vòng quay gặp bạn','Dự phòng · 5–8 phút','Pu quay vòng để gặp một bạn. Đợi bánh xe dừng, cô cho Pu nghe rồi hỏi 你叫什么名字？; bấm dấu ✓ sau khi Pu hỏi. Làm tiếp 你几岁？. Tuổi trong trò chơi là giả định. Sau khi trả lời đủ, quay tiếp.',wheelDraw,null,true);
function wheelDraw(){
 if(state.r===undefined)state={r:0,order:shuffleList([0,1,2,3]),angle:0,phase:0};
 const g=wheelFriends[state.order[Math.min(state.r,3)]],a=A.find(x=>x.id===g.id);
 const spinBtn='<button class="wheel-action" onclick="wheelSpin()" aria-label="Quay vòng" '+(state.phase===1?'disabled':'')+'>⟳</button>';
 let panel='<div class="wheel-welcome">'+pic('rabbit','portrait')+spinBtn+'</div>';
 if(state.phase>=2){
  let phrase=state.phase===2?ASK:state.phase===3?('我叫'+a.zh+'。'):state.phase===4?AGE:('我'+N[g.age]+'岁。');
  let py=state.phase===2?ASKPY:state.phase===3?('Wǒ jiào '+a.py+'.'):state.phase===4?AGEPY:('Wǒ '+PY[g.age]+' suì.');
  panel='<div class="wheel-friend">'+pic(g.id,'wheel-selected')+prompt(phrase,py)+'<div class="wheel-controls">'+hearing(phrase,'🔊')+'<button class="wheel-next" onclick="wheelNext()" aria-label="Hoàn thành hoặc tiếp tục">'+(state.phase===5?'→':'✓')+'</button></div></div>'
 }
 return title('Vòng quay gặp bạn')+progress(state.r,4)+'<div class="wheel-grid"><div class="wheel-shell"><span class="wheel-pointer"></span><div id="friendWheel" class="friend-wheel" style="transform:rotate('+state.angle+'deg)">'+wheelFriends.map((f,i)=>'<div class="wheel-seat seat-'+i+'">'+pic(f.id,'wheel-photo')+'</div>').join('')+'<div class="wheel-hub">✦</div></div></div>'+panel+'</div>';
}
function wheelSpin(){
 if(state.phase!==0)return;
 const target=state.order[state.r],wanted=(360-target*90)%360,rem=((state.angle%360)+360)%360;state.angle+=1080+(wanted-rem+360)%360;state.phase=1;
 $('friendWheel').style.transform='rotate('+state.angle+'deg)';const b=page.querySelector('.wheel-action');if(b)b.disabled=true;fx('chestOpen',.4);
 later(()=>{state.phase=2;current();fx('gateMagic',.4);later(()=>speak(ASK),420)},2850)
}
function wheelNext(){
 if(state.phase<2||state.phase>5)return;
 const g=wheelFriends[state.order[state.r]];
 if(state.phase===2){state.phase=3;current();voiceAnimal(g.id);return}
 if(state.phase===3){state.phase=4;current();speak(AGE);return}
 if(state.phase===4){state.phase=5;current();ageAnswer(g.age);return}
 award('wheel-'+state.r);state.r++;
 if(state.r===4){put(gameEnd('真棒，Pu！','Pu đã gặp đủ bốn bạn.'));return}
 state.phase=0;current()
}

add('Kết thúc','Tạm biệt 兔子','60 phút','Chào 兔子, khen nỗ lực Pu. Lần sau củng cố hỏi tên và tuổi, không thêm từ mới nếu bé chưa phản xạ tốt.',()=>'<div class="split">'+pic('rabbit','portrait large')+'<div><h1>真棒，Pu！</h1><p class="sub">Hôm nay Pu đã đếm và nói được tuổi của mình.</p>'+prompt('再见！','Zàijiàn!')+actions(hearing('再见！'),btn('Chơi lại từ đầu','go(0)'))+'</div></div>',()=>speak('再见！'));
const blowIx=slides.findIndex(s=>s.title==='Thổi nến nào!'),introIx=slides.findIndex(s=>s.title==='Pu tự giới thiệu'&&s.g==='Kết thúc');
if(blowIx>=0&&introIx>=0){const blowPage=slides.splice(blowIx,1)[0];slides.splice(slides.findIndex(s=>s.title==='Pu tự giới thiệu'&&s.g==='Kết thúc')+1,0,blowPage)}
const closing=slides.pop();slides.splice(slides.findIndex(s=>s.extra),0,closing);
function fit(){const scale=Math.min(window.innerWidth/1440,window.innerHeight/900);$('app').style.setProperty('--scale',String(scale))}
window.addEventListener('resize',fit);fit();
$('recordMode').onclick=()=>{useRecordings=!useRecordings;$('recordMode').textContent=useRecordings?'Số đếm: giọng video':'Số đếm: giọng thiết bị';stopSpeech()};
$('prev').onclick=()=>go(index-1);$('next').onclick=()=>go(index+1);$('home').onclick=()=>go(0);$('replay').onclick=()=>go(index,false);$('testVoice').onclick=()=>speak(AGE);
$('music').onclick=()=>{musicOn=!musicOn;$('music').setAttribute('aria-pressed',String(musicOn));if(musicOn){bg.volume=.1;bg.play().catch(()=>notice('Không bật được nhạc nền.'))}else bg.pause()};
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>notice('Trình duyệt không hỗ trợ toàn màn hình.'))};
$('guideBtn').onclick=()=>$('dialog').classList.add('open');$('closeGuide').onclick=()=>$('dialog').classList.remove('open');$('dialog').onclick=e=>{if(e.target===$('dialog'))$('dialog').classList.remove('open')};
$('rate').oninput=e=>{rate=Number(e.target.value);$('rateValue').textContent=rate.toFixed(2).replace('.',',')+'×'};$('sample').onclick=()=>speak(AGE);$('pinyin').onclick=()=>{showPinyin=!showPinyin;page.querySelectorAll('.pinyin').forEach(e=>e.hidden=!showPinyin)};
$('jumpPage').innerHTML=slides.map((s,i)=>'<option value="'+i+'">'+(i+1)+'. '+s.title+'</option>').join('');$('jumpPage').onchange=e=>{$('dialog').classList.remove('open');go(Number(e.target.value))};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('dialog').classList.remove('open');if($('dialog').classList.contains('open')||['INPUT','SELECT','VIDEO'].includes(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();go(index+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(index-1)}});
if(window.speechSynthesis)window.speechSynthesis.getVoices();
go(0,false);
