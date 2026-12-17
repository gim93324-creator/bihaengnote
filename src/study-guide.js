// Original classroom content. Existing local progress IDs remain compatible.
const studyGuide=(()=>{
 const [words,lessons,bankCounts]=/* STUDY_GUIDE_DATA */ [[],[]];
 const key="takeoff-study-guide-v1", day=86400000;
 const levels={foundation:"기초",core:"중급",stretch:"고급"};
 const courses=[
  ["문장 시작","명사 기초","동사 첫걸음"],
  ["대명사","전치사","시제","조동사","준동사","관계절"],
  ["품사","동사","문장 연결","비교·수식"]
 ];
 const courseNames=["01 문장 뼈대","02 문장 넓히기","03 Part 5 적용"];
 const order=courses.flatMap(gs=>gs.flatMap(g=>lessons.filter(l=>l.group===g)));
 const initialWords=new Map(words.map(w=>[w.id,w])),lessonIds=new Set(lessons.map(l=>l.id));
 const validId=x=>typeof x==="string"&&(initialWords.has(x)||/^tsl-[a-z0-9-]{1,40}$/.test(x));
 const savedWords=new Map(), checkDates={}, nextStart={};
 let lessonSize=10,batchDecisions=0, reviewDecisions=new Set(),remote=null;
 const dailyGoal=30,weeklyGoal=100,isoDay=/^\d{4}-\d{2}-\d{2}$/;
 let known=new Set(),reviewed=new Set(),schedule={},resume="";
 let track="toeic",mode="new",level="all",keyword="",wordId="",reveal=false,openFilters=false;
 let current="",phase="lesson",picked=null,showOutline=false;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved?.known))known=new Set(saved.known.filter(validId));
  if([5,10,20].includes(saved?.lessonSize))lessonSize=saved.lessonSize;
  for(const [id,date] of Object.entries(saved?.checkDates||{}))if(validId(id)&&typeof date==="string"&&isoDay.test(date))checkDates[id]=date;
  if(saved?.bankRev===bankCounts.rev)for(const t of ["toeic","toefl"])if(Number.isInteger(saved?.nextStart?.[t])&&saved.nextStart[t]>=0&&saved.nextStart[t]<bankCounts[t])nextStart[t]=saved.nextStart[t];
  if(Array.isArray(saved?.savedWords))for(const w of saved.savedWords){
   if(w&&validId(w.id)&&!initialWords.has(w.id)&&typeof w.word==="string"&&w.word.length<50&&typeof w.meaning==="string"&&w.meaning.length<140)savedWords.set(w.id,w);
  }
  if(Array.isArray(saved?.reviewed))reviewed=new Set(saved.reviewed.filter(id=>lessonIds.has(id)));
  if(lessonIds.has(saved?.resume))resume=saved.resume;
  for(const id of new Set([...initialWords.keys(),...savedWords.keys(),...known])){
   const x=saved?.schedule?.[id];
   if(x&&Number.isInteger(x.step)&&x.step>=0&&x.step<=4&&Number.isFinite(x.due)&&x.due>=0)schedule[id]={step:x.step,due:x.due};
  }
  for(const id of known)if(!schedule[id])schedule[id]={step:1,due:0};
 }catch{}
 current=resume||order.find(l=>!reviewed.has(l.id))?.id||order[0]?.id;
 const bucket=w=>w.track||"toeic", fmt=i=>String(i+1).padStart(2,"0");
 const wordTrack=id=>bucket(initialWords.get(id)||savedWords.get(id)||{});
 const awaiting=w=>!!schedule[w.id]&&schedule[w.id].due<=Date.now()&&!reviewDecisions.has(w.id);
 const validCard=w=>w&&validId(w.id)&&typeof w.word==="string"&&typeof w.meaning==="string"&&Object.hasOwn(levels,w.band)&&bucket(w)===track;
 const matches=w=>(level==="all"||w.band===level)&&(!keyword||[w.word,w.meaning,w.topic,w.collocation,w.gloss].some(x=>typeof x==="string"&&x.toLowerCase().includes(keyword)));
 const notSeen=w=>!known.has(w.id)&&!schedule[w.id];
 const reviewedWords=()=>[...initialWords.values(),...savedWords.values()].filter(w=>bucket(w)===track&&awaiting(w)).sort((a,b)=>schedule[a.id].due-schedule[b.id].due);
 function period(){
  const today=kstDate(), d=new Date(today+"T00:00:00Z"), weekday=(d.getUTCDay()+6)%7;
  const mon=new Date(d.getTime()-weekday*day).toISOString().slice(0,10);
  let daily=0,week=0;
  for(const [id,date] of Object.entries(checkDates)){
   if(wordTrack(id)!=="toeic")continue;
   if(date===today)daily++;
   if(date>=mon&&date<=today)week++;
  }
  return {today,daily,week,remaining:Math.max(0,Math.min(dailyGoal-daily,weeklyGoal-week))};
 }
 const capBlocks=(w,p=period())=>bucket(w)==="toeic"&&notSeen(w)&&!checkDates[w.id]&&p.remaining===0;
 function resetWordSet(){wordId="";reveal=false;batchDecisions=0;reviewDecisions=new Set();remote=null;}
 const newOpen=()=>mode!=="new"||(batchDecisions<lessonSize&&(track!=="toeic"||period().remaining>0));
 const plainNew=()=>mode==="new"&&level==="all"&&!keyword;
 const viewKey=()=>[mode,track,level,keyword,lessonSize].join("|");
 function ensureRemote(){
  const sig=viewKey();
  if(!remote||remote.sig!==sig)remote={sig,rows:[],next:plainNew()?(nextStart[track]||0):0,loading:false,error:false};
  if(mode==="review"||!newOpen())return;
  const b=remote, usable=mode==="new"?b.rows.filter(notSeen):b.rows;
  if(usable.length||b.next===null||b.loading||b.error)return;
  if(plainNew()&&b.rows.length&&b.rows.every(w=>!notSeen(w))&&(nextStart[track]||0)!==b.next){nextStart[track]=b.next;keep();}
  const params=new URLSearchParams({track,level,q:keyword,from:String(b.next),limit:String(mode==="new"&&track==="toeic"?Math.max(1,Math.min(lessonSize,period().remaining)):lessonSize)});
  b.loading=true;
  Promise.resolve().then(()=>fetch("/api/word-bank?"+params.toString()))
    .then(r=>{if(!r.ok)throw Error("bank");return r.json();})
    .then(payload=>{
     if(b!==remote)return;
     if(!Array.isArray(payload.items)||!payload.items.every(validCard))throw Error("bank data");
     b.rows=payload.items;b.next=Number.isInteger(payload.next)?payload.next:null;
    }).catch(()=>{if(b===remote)b.error=true;})
    .finally(()=>{b.loading=false;if(b===remote&&section==="vocab"&&!document.activeElement?.closest?.(".academy-search"))render();});
 }
 function vocabSet(){
  if(mode==="review")return reviewedWords().filter(matches).slice(0,lessonSize);
  if(!newOpen()||!remote||remote.sig!==viewKey())return [];
  const rows=remote.rows;
  return mode==="new"?rows.filter(notSeen):rows;
 }
 const currentWord=()=>vocabSet().find(w=>w.id===wordId)||vocabSet()[0];
 const lessonNow=()=>order.find(l=>l.id===current)||order[0];
 const keep=()=>{try{localStorage.setItem(key,JSON.stringify({known:[...known],reviewed:[...reviewed],schedule,resume,lessonSize,checkDates,nextStart,bankRev:bankCounts.rev,savedWords:[...savedWords.values()]}));}catch{announce("이 브라우저에는 학습 표시를 저장할 수 없어요.");}};
 const link=(target,text,cls="")=>'<a class="academy-link '+cls+'" href="#'+target+'"'+(section===target?' aria-current="page"':'')+'>'+text+'</a>';
 const btn=(action,text,cls="",value="",pressed=null)=>'<button type="button" class="academy-button '+cls+'" data-study-guide="'+action+'" data-guide-value="'+h(value)+'"'+(pressed===null?'':' aria-pressed="'+pressed+'"')+'>'+text+'</button>';
 const top=(title,desc,eyebrow)=>'<header class="academy-title"><p class="eyebrow">'+eyebrow+'</p><h1>'+title+'</h1><p>'+desc+'</p></header>';
 const option=(value,label,sel)=>'<option value="'+h(value)+'"'+(sel?' selected':'')+'>'+h(label)+'</option>';
 const line=(label,text,lang="")=>'<div class="academy-fact"><b>'+label+'</b><div'+(lang?' lang="'+lang+'"':'')+'>'+h(text)+'</div></div>';
 const tab=(action,value,label,sel)=>btn(action,label,"academy-toggle",value,sel);
 const count=()=>bankCounts.toeic+bankCounts.toefl;
 function nav(){
  return '<nav class="academy-nav" aria-label="토익 학습관 메뉴">'+link("home","‹ 전체 홈")+link("learn","학습관")+link("vocab","단어 암기")+link("grammar","문법 개념강좌")+link("quiz","실전 문제")+'</nav>';
 }
 function credits(){
  return '<details class="academy-sources"><summary>학습 설계와 어휘 범위 참고</summary><p>짧은 레슨과 수준별 구성은 <a href="https://blog.duolingo.com/duolingo-teaching-method/" target="_blank" rel="noopener">Duolingo 학습법</a>과 <a href="https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2" target="_blank" rel="noopener">British Council LearnEnglish 기초 문법</a>을 참고했어요. 어휘는 <a href="https://www.ybmbooks.com/book-detail?id=3005" target="_blank" rel="noopener">YBM 공개 교재 소개</a>, <a href="https://www.newgeneralservicelist.com/toeic-service-list" target="_blank" rel="noopener">TOEIC Service List 안내</a>와 <a href="https://www.ets.org/toefl/test-takers/ibt/about/content/reading.html" target="_blank" rel="noopener">ETS TOEFL 읽기 안내</a>를 참고했어요. 기존 예문과 연습은 자체 제작했고 확장 어휘는 공개 목록과 사전의 뜻을 선별했어요. <a href="/vocabulary-license">단어 출처와 라이선스 보기</a>.</p></details>';
 }
 function hub(){
  const exam=planExam();
  return top("오늘은 뭐부터 공부할까?","이동 중엔 단어와 문법, 집에서는 실전 문제로 이어가요.","TOEIC STUDY ROOM")+personalArt.scene("welcome","study-scene-top")+
   '<div class="academy-card-grid"><a class="academy-entry academy-entry-word" href="#vocab"><span class="academy-symbol" aria-hidden="true">Aa</span><span><small>한 장씩</small><b>단어 암기</b><span>직장 영어와 학술 영어 '+count()+'개</span></span><span aria-hidden="true">→</span></a>'+
   '<a class="academy-entry academy-entry-grammar" href="#grammar"><span class="academy-symbol" aria-hidden="true">✎</span><span><small>한 개념씩</small><b>문법 개념강좌</b><span>주어·동사부터 '+order.length+'개 개념</span></span><span aria-hidden="true">→</span></a></div>'+
   '<section class="academy-secondary"><h2>다른 학습 메뉴</h2><div class="academy-secondary-links">'+link("quiz","실전 문제·오답")+link("concepts","파트별 개념")+link("calendar","시험 일정")+link("roadmap","48주 로드맵")+link("studyplan","오늘 학습 계획")+'</div></section>'+
   '<div class="academy-profile-note">실전 문제 '+learned().length+' / '+D.questions.length+'개 · 복습 '+due().length+'개'+(exam?' · 목표 시험 '+h(dateFmt(exam[1])):'')+'</div>'+credits();
 }
 function vocab(){
  ensureRemote();
  const set=vocabSet(),w=currentWord(),n=[...known].filter(id=>wordTrack(id)===track).length,r=reviewedWords().length;
  const trackName=track==="toeic"?"TOEIC 직장 영어":"TOEFL 학술 영어", total=bankCounts[track], p=period();
  const head='<header class="quick-study-title"><h1>단어 암기</h1><p>'+trackName+' · 전체 '+total.toLocaleString("ko-KR")+'개 · 암기 '+n+'개</p>'+
   (track==="toeic"?'<p class="word-goals">오늘 <b>'+p.daily+' / '+dailyGoal+'</b> · 이번 주 <b>'+p.week+' / '+weeklyGoal+'</b></p>':'')+'</header>';
  const options='<div class="academy-modes" role="group" aria-label="카드 보기">'+tab("mode","new","오늘 새 단어",mode==="new")+tab("mode","review","복습 "+r,mode==="review")+tab("mode","all","전체",mode==="all")+'</div>'+
   '<details class="academy-tools academy-vocab-options"'+(openFilters?' open':'')+'><summary>어휘 종류 · 세트 크기 · 검색</summary><div class="academy-track" role="group" aria-label="어휘 종류">'+tab("track","toeic","TOEIC 직장 영어",track==="toeic")+tab("track","toefl","TOEFL 학술 영어",track==="toefl")+'</div>'+
   '<label class="word-batch-label" for="academy-word-size">한 세트 분량</label><select id="academy-word-size">'+[5,10,20].map(x=>option(x,x+"개씩",lessonSize===x)).join("")+'</select>'+
   '<form class="academy-search" id="academy-word-search"><label for="academy-word-query">단어 또는 뜻</label><input type="search" maxlength="60" id="academy-word-query" value="'+h(keyword)+'" placeholder="예: 배송, apply"><button class="academy-button academy-secondary-action" type="submit">찾기</button><label for="academy-word-level">난이도</label><select id="academy-word-level">'+option("all","전체 난이도",level==="all")+Object.entries(levels).map(([k,v])=>option(k,v,level===k)).join("")+'</select>'+(keyword?btn("search-clear","검색 지우기","academy-secondary-action"):"")+'</form></details>';
  if(!w){
   let title,desc,action="";
   if(mode==="new"&&track==="toeic"&&p.remaining===0){title=p.week>=weeklyGoal?"이번 주 새 단어 목표 달성":"오늘 새 단어 목표 달성";desc="새 단어 대신 앞에서 헷갈린 카드를 복습해요.";action=btn("mode","복습 열기","academy-primary","review");}
   else if(mode==="new"&&batchDecisions>=lessonSize){title="이번 세트 완료";desc="여기서 쉬거나 새 단어를 몇 장 더 볼 수 있어요.";action=btn("next-batch","다음 세트 이어서","academy-primary");}
   else if(mode==="review"){title="지금 복습할 단어가 없어요";desc="‘다시 볼래요’를 누른 단어와 복습할 때가 된 단어가 여기에 나와요.";action=btn("mode","새 단어 보기","academy-primary","new");}
   else if(remote?.error){title="단어를 불러오지 못했어요";desc="인터넷 연결을 확인한 뒤 다시 시도해 주세요. 저장한 복습은 계속 할 수 있어요.";action=btn("retry-words","다시 불러오기","academy-primary");}
   else if(remote?.loading){title="단어를 가져오는 중";desc="이번 세트에 필요한 카드만 불러와요.";}
   else {title=keyword||level!=="all"?"조건에 맞는 카드가 없어요":"이 범위의 새 단어를 모두 봤어요";desc="전체 카드에서는 전에 공부한 단어도 다시 볼 수 있어요.";action=btn("mode","전체 카드 보기","academy-primary","all");}
   return head+'<section class="academy-card academy-empty" aria-live="polite">'+personalArt.scene(mode==="review"?"review":mode==="new"&&(p.remaining===0||batchDecisions>=lessonSize)?"success":"","study-scene-empty")+'<h2>'+title+'</h2><p>'+desc+'</p>'+action+'</section>'+options+credits();
  }
  const idx=set.indexOf(w),label=mode==="new"?"이번 세트 · "+batchDecisions+" / "+lessonSize:(idx+1)+" / "+set.length;
  const cardArt=mode==="review"?personalArt.scene("review","study-scene-review"):personalArt.scene("word","study-scene-board");
  const short=cardArt&&mode!=="review"&&w.word.length<=13;
  const wordTitle='<h2 id="academy-word" lang="en" tabindex="-1">'+h(w.word)+'</h2>';
  const wordDisplay=cardArt?'<div class="study-word-illustrated'+(short?' study-word-on-board':mode==="review"?' study-word-review':'')+'">'+cardArt+wordTitle+'</div>':wordTitle;
  const markActions=capBlocks(w,p)?'<p class="small" role="status">'+(p.week>=weeklyGoal?"이번 주 새 단어 100개":"오늘 새 단어 30개")+'를 모두 채웠어요. 뜻과 발음은 계속 볼 수 있어요.</p>'+btn("speak","🔊 발음","academy-secondary-action"):'<div class="academy-two-actions">'+btn("again","↺ 다시 볼래요","academy-secondary-action")+btn("known","✓ 외웠어요","academy-primary")+'</div>';
  const source=w.via==="wikt"?'<a class="word-card-source" href="https://en.wiktionary.org/wiki/'+encodeURIComponent(w.word)+'#English" target="_blank" rel="noopener noreferrer">뜻 출처 · 위키낱말사전 ↗</a>':'';
  return head+'<section class="academy-card academy-word" aria-labelledby="academy-word"><div class="academy-card-meta"><span>'+h(w.topic)+' · '+h(levels[w.band])+'</span><span>'+label+'</span></div>'+wordDisplay+
   (!reveal?'<div class="academy-two-actions">'+btn("reveal",w.example?"뜻과 예문 보기":"뜻 보기","academy-primary")+btn("speak","🔊 발음","academy-secondary-action")+'</div>':
   '<div class="academy-word-answer" id="academy-answer" tabindex="-1"><h3>'+h(w.meaning)+'</h3><p class="academy-pos">'+h(w.pos)+'</p>'+
   (w.collocation?line("함께 쓰는 말",w.collocation,"en"):"")+(w.example?line("예문",w.example,"en"):"")+(w.translation?'<p class="academy-translation">'+h(w.translation)+'</p>':"")+(w.gloss?line("쉬운 영어 뜻",w.gloss,"en"):"")+source+'</div>'+
   markActions)+
   '<div class="academy-card-paging">'+btn("prev","‹ 이전","academy-quiet")+btn("next","다음 ›","academy-quiet")+(mode==="all"&&remote?.next!==null?btn("next-page","다음 묶음","academy-quiet"):"")+'</div></section>'+options+credits();
 }
 function outline(){
  return '<details class="academy-tools academy-outline"'+(showOutline?' open':'')+'><summary>강좌 목록 · '+reviewed.size+' / '+order.length+'완료</summary><div class="academy-outline-list">'+courses.map((groups,i)=>'<section><h3>'+courseNames[i]+'</h3>'+order.filter(l=>groups.includes(l.group)).map(l=>btn("lesson",'<span class="academy-outline-mark" aria-hidden="true">'+(reviewed.has(l.id)?"✓":fmt(order.indexOf(l)))+'</span>'+h(l.title),"academy-outline-button",l.id,l.id===current)).join("")+'</section>').join("")+'</div></details>';
 }
 function grammar(){
  const l=lessonNow(), idx=order.indexOf(l);if(!l)return top("문법 개념강좌","","GRAMMAR");
  const stage=phase==="lesson"?"1 / 2 · 개념 보기":"2 / 2 · 한 문제";
  let body;
  if(phase==="lesson")body='<p class="academy-rule">'+h(l.rule)+'</p><div class="academy-example" lang="en">'+h(l.example)+'</div><p class="academy-translation">'+h(l.meaning)+'</p>'+line("헷갈리기 쉬운 점",l.trap)+btn("check","한 문제 풀기 →","academy-primary");
  else body='<p class="academy-rule" id="academy-grammar-question" tabindex="-1">'+h(l.question)+'</p><div class="academy-choices">'+l.choices.map((x,i)=>'<button type="button" class="academy-choice '+(picked===null?"":i===l.answer?"correct":i===picked?"wrong":"")+'" data-academy-answer="'+i+'"'+(picked===null?"":" disabled")+'><span aria-hidden="true">'+String.fromCharCode(65+i)+'</span><span lang="en">'+h(x)+'</span></button>').join("")+'</div>'+
   (picked===null?btn("explain","‹ 설명 다시 보기","academy-quiet"):'<div class="academy-feedback" id="academy-feedback" tabindex="-1"><b>'+(picked===l.answer?"정답이에요":"정답: "+h(l.choices[l.answer]))+'</b><p>'+h(l.why)+'</p></div><div class="academy-two-actions">'+btn("retry","다시 풀기","academy-secondary-action")+btn("grammar-next",idx===order.length-1?"강좌 처음으로":"다음 개념 →","academy-primary")+'</div>');
  return top("문법 개념강좌","영어가 낯설어도 ‘누가?’, ‘무엇을?’부터 따라오면 돼요.","GRAMMAR COURSE")+
    '<div class="academy-study-meter"><progress aria-label="문법 강좌 진행률" max="'+order.length+'" value="'+reviewed.size+'"></progress><span>'+reviewed.size+' / '+order.length+' 완료</span></div>'+outline()+
    '<section class="academy-card academy-lesson" aria-labelledby="academy-lesson"><div class="academy-card-meta"><span>'+fmt(idx)+' · '+h(l.group)+'</span><span>'+stage+'</span></div>'+(phase==="lesson"?personalArt.scene("grammar","study-scene-grammar"):"")+'<h2 id="academy-lesson" tabindex="-1">'+h(l.title)+'</h2>'+body+'</section><div class="academy-card-paging">'+btn("grammar-prev","‹ 이전 개념","academy-quiet")+btn("grammar-practice","Part 5 실전 문제 →","academy-quiet")+'</div>'+credits();
 }
 function draw(focus,cue=false){
  const filter=root.querySelector(".academy-tools:not(.academy-outline)"), groups=root.querySelector(".academy-outline");
  if(filter)openFilters=filter.open;if(groups)showOutline=groups.open;
  const priorScroll=window.scrollY;render();
  const target=root.querySelector(focus);target?.focus({preventScroll:true});
  if(cue)target?.scrollIntoView({block:"nearest"});
  else if(Number.isFinite(priorScroll))window.scrollTo(0,Math.min(priorScroll,Math.max(0,document.documentElement.scrollHeight-window.innerHeight)));
 }
 function changeLesson(id){
  if(!lessonIds.has(id))return;
  current=id;resume=id;phase="lesson";picked=null;keep();draw("#academy-lesson");
 }
 function flipWord(action,value){
  const w=currentWord(), set=vocabSet(), idx=set.indexOf(w);
  if(action==="track"&&["toeic","toefl"].includes(value)){track=value;mode="new";level="all";keyword="";resetWordSet();}
  else if(action==="mode"&&["new","review","all"].includes(value)){mode=value;keyword="";resetWordSet();}
  else if(action==="search-clear"){keyword="";resetWordSet();}
  else if(action==="retry-words"){if(remote)remote.error=false;}
  else if(action==="next-batch"){batchDecisions=0;wordId="";}
  else if(action==="next-page"&&remote?.next!==null){remote.rows=[];wordId="";}
  else if(action==="speak"){if(w)speak(w.word);return;}
  else if(action==="reveal"){reveal=true;draw("#academy-answer");return;}
  else if(w&&["known","again"].includes(action)){
   if(capBlocks(w)){draw("#academy-answer");return;}
   if(!initialWords.has(w.id))savedWords.set(w.id,w);
   if(!checkDates[w.id]&&!schedule[w.id])checkDates[w.id]=kstDate();
   if(action==="known"){known.add(w.id);const step=Math.min((schedule[w.id]?.step||0)+1,4);schedule[w.id]={step,due:Date.now()+[0,1,3,7,14][step]*day};}
   else {known.delete(w.id);schedule[w.id]={step:0,due:Date.now()};}
   if(mode==="new")batchDecisions++;
   if(mode==="review")reviewDecisions.add(w.id);
   if(plainNew()&&remote&&Number.isInteger(remote.next)&&remote.rows.length&&remote.rows.every(x=>!notSeen(x)))nextStart[track]=remote.next;
   wordId=set[(idx+1)%set.length]?.id||"";keep();
  }else if(w&&["prev","next"].includes(action))wordId=set[(idx+(action==="next"?1:-1)+set.length)%set.length]?.id||"";
  reveal=false;draw("#academy-word",true);
 }
 root.addEventListener("click",e=>{
  if(!["vocab","grammar"].includes(section))return;
  const b=e.target.closest("button[data-study-guide],button[data-academy-answer]");if(!b||b.disabled)return;
  const action=b.dataset.studyGuide, v=b.dataset.guideValue;
  if(section==="vocab"){flipWord(action,v);return;}
  const l=lessonNow();
  if(action==="lesson"){changeLesson(v);return;}
  if(action==="check"){phase="practice";picked=null;draw("#academy-grammar-question");return;}
  if(action==="retry"){picked=null;draw("[data-academy-answer]");return;}
  if(action==="explain"){phase="lesson";draw("#academy-lesson");return;}
  if(action==="grammar-practice"){quiz={part:5,mode:"all",id:"",choice:null};setHash("quiz");return;}
  if(action==="grammar-next"||action==="grammar-prev"){
   const i=order.indexOf(l), next=action==="grammar-next"?(i+1)%order.length:Math.max(0,i-1);
   changeLesson(order[next]?.id);return;
  }
  if(picked===null&&phase==="practice"&&b.dataset.academyAnswer!==undefined){
   const i=Number(b.dataset.academyAnswer);
   if(!Number.isInteger(i)||i<0||i>=l.choices.length)return;
   picked=i;if(i===l.answer){reviewed.add(l.id);keep();}
   draw("#academy-feedback");
  }
 });
 root.addEventListener("submit",e=>{
  if(e.target.id!=="academy-word-search")return;
  e.preventDefault();keyword=(root.querySelector("#academy-word-query")?.value||"").trim().toLowerCase();
  mode="all";resetWordSet();draw("#academy-word",true);
 });
 root.addEventListener("change",e=>{
  const el=e.target;
  if(el.id==="academy-word-size"&&[5,10,20].includes(Number(el.value))){lessonSize=Number(el.value);resetWordSet();keep();draw("#academy-word-size");}
  if(el.id==="academy-word-level"&&(el.value==="all"||Object.hasOwn(levels,el.value))){level=el.value;resetWordSet();draw("#academy-word-level");}
 });
 return {hub,nav,vocab,grammar};
})();
