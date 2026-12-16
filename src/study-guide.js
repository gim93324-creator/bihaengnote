// Original classroom content. Existing local progress IDs remain compatible.
const studyGuide=(()=>{
 const [words,lessons]=/* STUDY_GUIDE_DATA */ [[],[]];
 const key="takeoff-study-guide-v1", day=86400000;
 const levels={foundation:"기초",core:"중급",stretch:"고급"};
 const courses=[
  ["문장 시작","명사 기초","동사 첫걸음"],
  ["대명사","전치사","시제","조동사","준동사","관계절"],
  ["품사","동사","문장 연결","비교·수식"]
 ];
 const courseNames=["01 문장 뼈대","02 문장 넓히기","03 Part 5 적용"];
 const order=courses.flatMap(gs=>gs.flatMap(g=>lessons.filter(l=>l.group===g)));
 const wordIds=new Set(words.map(w=>w.id)), lessonIds=new Set(lessons.map(l=>l.id));
 let known=new Set(),reviewed=new Set(),schedule={},resume="";
 let track="toeic",mode="new",level="all",keyword="",wordId="",reveal=false,openFilters=false;
 let current="",phase="lesson",picked=null,showOutline=false;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved?.known))known=new Set(saved.known.filter(id=>wordIds.has(id)));
  if(Array.isArray(saved?.reviewed))reviewed=new Set(saved.reviewed.filter(id=>lessonIds.has(id)));
  if(lessonIds.has(saved?.resume))resume=saved.resume;
  for(const id of wordIds){
   const x=saved?.schedule?.[id];
   if(x&&Number.isInteger(x.step)&&x.step>=0&&x.step<=4&&Number.isFinite(x.due)&&x.due>=0)schedule[id]={step:x.step,due:x.due};
  }
  for(const id of known)if(!schedule[id])schedule[id]={step:1,due:0};
 }catch{}
 current=resume||order.find(l=>!reviewed.has(l.id))?.id||order[0]?.id;
 const bucket=w=>w.track||"toeic", fmt=i=>String(i+1).padStart(2,"0");
 const allTrack=()=>words.filter(w=>bucket(w)===track);
 const awaiting=w=>!!schedule[w.id]&&schedule[w.id].due<=Date.now();
 const matches=w=>(level==="all"||w.band===level)&&(!keyword||[w.word,w.meaning,w.topic,w.collocation].some(x=>x.toLowerCase().includes(keyword)));
 const vocabSet=()=>allTrack().filter(w=>matches(w)&&(mode==="all"||(mode==="review"?awaiting(w):!known.has(w.id)&&!schedule[w.id])));
 const currentWord=()=>vocabSet().find(w=>w.id===wordId)||vocabSet()[0];
 const lessonNow=()=>order.find(l=>l.id===current)||order[0];
 const keep=()=>{try{localStorage.setItem(key,JSON.stringify({known:[...known],reviewed:[...reviewed],schedule,resume}));}catch{announce("이 브라우저에는 학습 표시를 저장할 수 없어요.");}};
 const link=(target,text,cls="")=>'<a class="academy-link '+cls+'" href="#'+target+'"'+(section===target?' aria-current="page"':'')+'>'+text+'</a>';
 const btn=(action,text,cls="",value="",pressed=null)=>'<button type="button" class="academy-button '+cls+'" data-study-guide="'+action+'" data-guide-value="'+h(value)+'"'+(pressed===null?'':' aria-pressed="'+pressed+'"')+'>'+text+'</button>';
 const top=(title,desc,eyebrow)=>'<header class="academy-title"><p class="eyebrow">'+eyebrow+'</p><h1>'+title+'</h1><p>'+desc+'</p></header>';
 const option=(value,label,sel)=>'<option value="'+h(value)+'"'+(sel?' selected':'')+'>'+h(label)+'</option>';
 const line=(label,text,lang="")=>'<div class="academy-fact"><b>'+label+'</b><div'+(lang?' lang="'+lang+'"':'')+'>'+h(text)+'</div></div>';
 const tab=(action,value,label,sel)=>btn(action,label,"academy-toggle",value,sel);
 const count=()=>words.length;
 function nav(){
  return '<nav class="academy-nav" aria-label="토익 학습관 메뉴">'+link("home","‹ 전체 홈")+link("learn","학습관")+link("vocab","단어 암기")+link("grammar","문법 개념강좌")+link("quiz","실전 문제")+'</nav>';
 }
 function credits(){
  return '<details class="academy-sources"><summary>학습 설계와 어휘 범위 참고</summary><p>짧은 레슨과 수준별 구성은 <a href="https://blog.duolingo.com/duolingo-teaching-method/" target="_blank" rel="noopener">Duolingo 학습법</a>과 <a href="https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2" target="_blank" rel="noopener">British Council LearnEnglish 기초 문법</a>을 참고했어요. 어휘는 <a href="https://www.ybmbooks.com/book-detail?id=3005" target="_blank" rel="noopener">YBM 공개 교재 소개</a>, <a href="https://www.newgeneralservicelist.org/toeic-list" target="_blank" rel="noopener">TOEIC Service List 안내</a>와 <a href="https://www.ets.org/toefl/test-takers/ibt/about/content/reading.html" target="_blank" rel="noopener">ETS TOEFL 읽기 안내</a>의 분야를 참고해 직접 골랐어요. 본문·예문·연습은 자체 제작이며 시판 교재나 공식 문항을 그대로 옮기지 않았어요.</p></details>';
 }
 function hub(){
  const exam=planExam();
  return top("오늘은 뭐부터 공부할까?","이동 중엔 단어와 문법, 집에서는 실전 문제로 이어가요.","TOEIC STUDY ROOM")+
   '<div class="academy-card-grid"><a class="academy-entry academy-entry-word" href="#vocab"><span class="academy-symbol" aria-hidden="true">Aa</span><span><small>한 장씩</small><b>단어 암기</b><span>직장 영어와 학술 영어 '+count()+'개</span></span><span aria-hidden="true">→</span></a>'+
   '<a class="academy-entry academy-entry-grammar" href="#grammar"><span class="academy-symbol" aria-hidden="true">✎</span><span><small>한 개념씩</small><b>문법 개념강좌</b><span>주어·동사부터 '+order.length+'개 개념</span></span><span aria-hidden="true">→</span></a></div>'+
   '<section class="academy-secondary"><h2>다른 학습 메뉴</h2><div class="academy-secondary-links">'+link("quiz","실전 문제·오답")+link("concepts","파트별 개념")+link("calendar","시험 일정")+link("roadmap","48주 로드맵")+link("studyplan","오늘 학습 계획")+'</div></section>'+
   '<div class="academy-profile-note">실전 문제 '+learned().length+' / '+D.questions.length+'개 · 복습 '+due().length+'개'+(exam?' · 목표 시험 '+h(dateFmt(exam[1])):'')+'</div>'+credits();
 }
 function vocab(){
  const pool=allTrack(), set=vocabSet(), w=currentWord(), n=pool.filter(x=>known.has(x.id)).length, r=pool.filter(awaiting).length;
  const trackName=track==="toeic"?"TOEIC 직장 영어":"TOEFL 학술 영어";
  const head='<header class="quick-study-title"><h1>단어 암기</h1><p>'+trackName+' · 암기 '+n+' / '+pool.length+'</p></header>';
  const options='<div class="academy-modes" role="group" aria-label="카드 보기">'+tab("mode","new","새 단어",mode==="new")+tab("mode","review","복습 "+r,mode==="review")+tab("mode","all","전체",mode==="all")+'</div>'+
   '<details class="academy-tools academy-vocab-options"'+(openFilters?' open':'')+'><summary>어휘 종류 · 검색 · 난이도</summary><div class="academy-track" role="group" aria-label="어휘 종류">'+tab("track","toeic","TOEIC 직장 영어",track==="toeic")+tab("track","toefl","TOEFL 학술 영어",track==="toefl")+'</div>'+
   '<form class="academy-search" id="academy-word-search"><label for="academy-word-query">단어 또는 뜻</label><input type="search" maxlength="60" id="academy-word-query" value="'+h(keyword)+'" placeholder="예: 배송, apply"><button class="academy-button academy-secondary-action" type="submit">찾기</button><label for="academy-word-level">난이도</label><select id="academy-word-level">'+option("all","전체 난이도",level==="all")+Object.entries(levels).map(([k,v])=>option(k,v,level===k)).join("")+'</select>'+(keyword?btn("search-clear","검색 지우기","academy-secondary-action"):"")+'</form></details>';
  if(!w)return head+'<section class="academy-card academy-empty"><h2>'+(keyword||level!=="all"?"조건에 맞는 카드가 없어요.":mode==="review"?"지금 복습할 단어가 없어요.":"새 단어를 모두 봤어요.")+'</h2><p>전체 카드에서는 전에 공부한 단어도 다시 볼 수 있어요.</p>'+btn("mode","전체 카드 보기","academy-primary","all")+'</section>'+options+credits();
  const idx=set.indexOf(w);
  return head+'<section class="academy-card academy-word" aria-labelledby="academy-word"><div class="academy-card-meta"><span>'+h(w.topic)+' · '+h(levels[w.band])+'</span><span>'+(idx+1)+' / '+set.length+'</span></div><h2 id="academy-word" lang="en" tabindex="-1">'+h(w.word)+'</h2>'+
   (!reveal?'<div class="academy-two-actions">'+btn("reveal","뜻과 예문 보기","academy-primary")+btn("speak","🔊 발음","academy-secondary-action")+'</div>':
   '<div class="academy-word-answer" id="academy-answer" tabindex="-1"><h3>'+h(w.meaning)+'</h3><p class="academy-pos">'+h(w.pos)+'</p>'+line("함께 쓰는 말",w.collocation,"en")+line("예문",w.example,"en")+'<p class="academy-translation">'+h(w.translation)+'</p></div>'+
   '<div class="academy-two-actions">'+btn("again","↺ 다시 볼래요","academy-secondary-action")+btn("known","✓ 외웠어요","academy-primary")+'</div>')+
   '<div class="academy-card-paging">'+btn("prev","‹ 이전","academy-quiet")+btn("next","다음 ›","academy-quiet")+'</div></section>'+options+credits();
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
    '<section class="academy-card academy-lesson" aria-labelledby="academy-lesson"><div class="academy-card-meta"><span>'+fmt(idx)+' · '+h(l.group)+'</span><span>'+stage+'</span></div><h2 id="academy-lesson" tabindex="-1">'+h(l.title)+'</h2>'+body+'</section><div class="academy-card-paging">'+btn("grammar-prev","‹ 이전 개념","academy-quiet")+btn("grammar-practice","Part 5 실전 문제 →","academy-quiet")+'</div>'+credits();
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
  if(action==="track"&&["toeic","toefl"].includes(value)){track=value;mode="new";level="all";keyword="";wordId="";}
  else if(action==="mode"&&["new","review","all"].includes(value)){mode=value;wordId="";}
  else if(action==="search-clear"){keyword="";wordId="";}
  else if(action==="speak"){if(w)speak(w.word);return;}
  else if(action==="reveal"){reveal=true;draw("#academy-answer");return;}
  else if(w&&["known","again"].includes(action)){
   if(action==="known"){known.add(w.id);const step=Math.min((schedule[w.id]?.step||0)+1,4);schedule[w.id]={step,due:Date.now()+[0,1,3,7,14][step]*day};}
   else {known.delete(w.id);schedule[w.id]={step:0,due:Date.now()};}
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
  mode="all";reveal=false;wordId="";draw("#academy-word",true);
 });
 root.addEventListener("change",e=>{
  const el=e.target;
  if(el.id==="academy-word-level"&&(el.value==="all"||Object.hasOwn(levels,el.value))){level=el.value;wordId="";reveal=false;draw("#academy-word-level");}
 });
 return {hub,nav,vocab,grammar};
})();
