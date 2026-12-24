"use strict";
const root=document.getElementById("app"),live=document.getElementById("live");
const DAY=86400000, LS="takeoff-anon-v1";
const paths=["home","learn","quiz","vocab","grammar","concepts","calendar","roadmap","studyplan","focus","village","career","feed","credentials","interview","settings","profile","about","install"];
let D,me={signedIn:false,sync:false}, S={}, dirty=false, saveTimer, syncing=Promise.resolve(), syncNote="", section="home";
let focusImmersive=false;
let focusTimer={total:25*60,remaining:25*60,end:0,interval:0};
const bandNames={auto:"내 수준에 맞춤",all:"모든 난이도",foundation:"기초",core:"실전",stretch:"고난도"};
let credentialFilter="전체",targetFilter=false;
const maxFocus=FOCUS_OPTIONS;
let quizOptionsOpen=false;
let quiz={part:0,mode:"all",id:"",choice:null}, interview={index:0,timer:0,end:0};
const Q=(s,e=document)=>e.querySelector(s);
const h=x=>String(x??"").replace(/[&<>"']/g,z=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[z]));
const demoGet=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch{return{}}};
const fresh=x=>({checks:{},answers:{},exam:"",job:"",test:"toeic",taken:"",toeic:"",level:"",targetDate:"",domestic:false,published:"",fitDate:"",fitGrade:"",theme:"cozy",minutes:25,practiceScore:"",difficulty:"auto",practiceMode:"learn",...x});
const kstDate=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const dateFmt=s=>s.slice(0,10).replaceAll("-",".");
const dateAge=(x,y=kstDate())=>Math.round((Date.parse(x)-Date.parse(y))/DAY);
const dateTime=(date,hm)=>Date.parse(date+"T"+hm+":00+09:00");
const url=(u,name)=>{const ok=/^https:\/\/[A-Za-z0-9.-]+(?::\d+)?(?:[/?#]|$)/.test(u||"");return ok?'<a href="'+h(u)+'" target="_blank" rel="noopener noreferrer">'+h(name)+'</a>':"";};
function announce(t){live.textContent="";setTimeout(()=>{live.textContent=t},20)}
const btn=(text,href,style="")=>'<a class="btn '+style+'" href="'+href+'">'+text+'</a>';
const tab=(v,t)=>btn(t,"#"+v,section===v?"":"light");
const header=(k,title,desc,tabs="",cls="")=>'<section class="heading '+cls+'"><p class="eyebrow">'+k+'</p><h1>'+title+'</h1><p class="lead">'+desc+'</p>'+(tabs?'<div class="tabline">'+tabs+'</div>':"")+'</section>';
const learned=()=>D.questions.filter(q=>S.answers[q.id]);
const due=()=>D.questions.filter(q=>S.answers[q.id]?.due<=Date.now());
const targets=()=>D.exams.filter(e=>dateTime(e[1],"09:20")>Date.now());
const planExam=()=>D.exams.find(e=>e[0]===S.exam)||targets()[0];
const academyPaths=["learn","quiz","vocab","grammar","concepts","calendar","roadmap","studyplan"];
const learnTabs=()=>["quiz","concepts","calendar","roadmap"].map((v,i)=>tab(v,["문제·오답","파트별 개념","시험 일정","48주 로드맵"][i])).join("");
const careerTabs=()=>tab("career","지원 준비도")+tab("feed","채용 소식")+tab("credentials","자격·프로그램")+tab("interview","면접·4주 준비");
function accountLink(){const a=Q("#account");a.textContent=me.signedIn?"내 기록":me.login?"로그인":"내 기록";a.setAttribute("href",me.signedIn||!me.login?"#profile":"/auth/login?return_to="+encodeURIComponent("/#"+section));a.target=me.signedIn?"_self":"_top";}
const scene1='<svg class="scene" viewBox="0 0 300 145" role="img" aria-label="직원이 벽에 종이 시간표를 올려 붙이는 장면"><rect width="300" height="145" rx="15" fill="#eff6ea"/><path d="M15 127h270" stroke="#617c6c" stroke-width="3"/><rect x="150" y="15" width="100" height="83" rx="5" fill="#fff" stroke="#193447" stroke-width="3"/><path d="M170 41h59m-59 13h59m-59 13h35" stroke="#193447" stroke-width="3"/><circle cx="105" cy="53" r="17" fill="#eab28c" stroke="#193447" stroke-width="3"/><path d="M105 73v34m0-27 50-30m-50 56-17 19m17-19 20 19" fill="none" stroke="#193447" stroke-width="6" stroke-linecap="round"/></svg>';
const scene2='<svg class="scene" viewBox="0 0 300 145" role="img" aria-label="탁자 아래에 상자 두 개가 놓인 장면"><rect width="300" height="145" rx="15" fill="#e5f1f5"/><path d="M35 126h230" stroke="#6b8889" stroke-width="3"/><path d="M58 57h185M70 59v68m160-68v68" stroke="#193447" stroke-width="8" stroke-linecap="round"/><rect x="95" y="91" width="47" height="35" rx="3" fill="#ffd368" stroke="#193447" stroke-width="3"/><rect x="155" y="85" width="48" height="41" rx="3" fill="#f5ab89" stroke="#193447" stroke-width="3"/></svg>';
const VKEY="takeoff-v8-village-preview";
let villageState={xp:0};
const world=()=>window.CozyWorld;
const chosenDifficulty=()=>S.difficulty==="auto"?(S.practiceScore===""||S.practiceScore<450?"foundation":S.practiceScore<700?"core":"stretch"):(S.difficulty||"foundation");
function vRead(){try{villageState=S.villageProgress||(!me.signedIn?JSON.parse(localStorage.getItem(VKEY)):null)||{xp:0}}catch{villageState={xp:0}}if(typeof villageState.xp!=="number")villageState.xp=0;world()?.ensure(villageState);if(villageState.village){delete villageState.village.pet;delete villageState.village.dogOwned;delete villageState.village.dogEquipped;}S.villageProgress=villageState;}
function vWrite(){S.villageProgress=villageState;save();}
function loadFocus(){
 const t=S.focusState||{};if(t.total>45*60){focusTimer.total=45*60;focusTimer.remaining=45*60;focusTimer.end=0;}else if(maxFocus.includes(t.total/60)){focusTimer.total=t.total;focusTimer.remaining=Math.min(t.total,Math.max(0,t.remaining||0));focusTimer.end=t.end>Date.now()&&t.end-Date.now()<=t.total*1000?t.end:0;if(t.end&&!focusTimer.end){focusTimer.remaining=0;focusSave();vEarn(Math.max(1,Math.round(t.total/300)));}}
 if(focusTimer.end)activateFocusTicker();
}
function focusSave(){S.focusState={total:focusTimer.total,remaining:focusTimer.remaining,end:focusTimer.end};save();}
function activateFocusTicker(){
 clearInterval(focusTimer.interval);focusTimer.interval=setInterval(()=>{const remaining=Math.max(0,Math.ceil((focusTimer.end-Date.now())/1000));document.querySelectorAll("[data-focus-clock]").forEach(node=>{node.textContent=focusText(remaining);});const meter=Q(".focus-stage-meter");if(meter)meter.value=focusTimer.total-remaining;if(!remaining){clearInterval(focusTimer.interval);focusTimer.end=0;focusTimer.remaining=0;vEarn(Math.max(1,Math.round(focusTimer.total/300)));focusSave();if(section==="focus")render();announce("집중 시간이 끝났어요.");}},250);
}
function vEarn(n){if(!world())return;villageState.xp+=n;const z=villageState.village;z.coins+=n;z.coinsEarned+=n;vWrite();}
function vStats(showLabels=false){
 if(!world())return '';
 world().ensure(villageState);const a=world().level(villageState.xp),v=villageState.village;
 return '<span title="현재 레벨">Lv.'+a.number+'</span><span title="누적 경험치">✦ '+a.current+' XP</span><span title="별 코인">'+(showLabels?'별 코인 ':'◉ ')+v.coins+'</span>';
}
function home(){
 const e=planExam(),next=e?dateAge(e[1]):null, pink=S.theme==="pink";
 return '<div class="overview"><div><p class="eyebrow">LITTLE STEPS, BIG DREAMS</p><h1>오늘, 어디부터 시작할까?</h1></div>'+themeButtons()+'</div>'+
 '<section class="hero launch"><div class="herocopy"><p class="eyebrow">'+(pink?"THE ROSE PALACE":"비 오는 밤의 작은 공부방")+'</p><h2>'+(pink?"오늘의 공부를,<br><em>핑크빛으로.</em>":"오늘도 조금 더 <em>멋지게.</em>")+'</h2><p class="lead">한 문제든, 면접 질문 하나든. 네 속도로 시작해 봐.</p></div></section>'+
 '<div class="cards route-cards"><article class="portal"><div class="route-top"><div class="track-icon">A+</div><span class="tag">'+(next!=null&&next>=0?'시험 D−'+next:'영어 트랙')+'</span></div><h2>토익 학습</h2><p>오늘의 문제, 복습, 내 시험 일정.</p>'+btn("토익 학습 시작","#learn")+'</article><article class="portal career"><div class="route-top"><div class="track-icon">✈︎</div><span class="tag">커리어 트랙</span></div><h2>제주항공 취업준비</h2><p>제주항공 공고 기준·자격증·면접 연습.</p>'+btn("승무원 준비 시작","#career","light")+'</article></div>'+
 '<section class="panel home-shortcuts"><div><p class="eyebrow">MY COZY SPACE</p><h3>공부하고, 피규어를 하나씩 모아요.</h3><p class="small">XP와 별 코인은 토익·공부방에만 보여요.</p></div><div class="row">'+btn("집중 공부방","#focus","light")+btn("캐릭터 수집관","#village","light")+'</div></section>';
}
function villagePage(){return figureGallery();}
function focusText(sec){return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");}
function focusArtwork(){
 return world()?world().decorHTML(villageState,"focus-decor world-room-preview"):"";
}
function focusStage(sec){
 const going=!!focusTimer.end, done=!going&&sec===0;
 return '<dialog class="focus-stage" aria-labelledby="focus-stage-title"><section class="focus-art focus-stage-scene">'+focusArtwork()+
 '<header class="focus-stage-header"><h2 id="focus-stage-title">☾ 집중 공부방</h2><button type="button" class="focus-stage-btn" data-focus-close>공부방으로 돌아가기</button></header>'+
 '<div class="focus-stage-widget">'+(focusRest.active()?focusRest.stage():'<p class="focus-stage-phase">'+(done?"집중 완료":going?"집중하는 시간":"잠시 멈춤")+'</p>'+
 '<div class="focus-stage-clock" data-focus-clock role="timer" aria-label="남은 집중 시간">'+focusText(sec)+'</div>'+
 '<progress class="focus-stage-meter" aria-label="집중 진행률" max="'+focusTimer.total+'" value="'+(focusTimer.total-sec)+'"></progress>'+
 '<div class="focus-stage-actions">'+(done?'<button type="button" class="focus-stage-btn" data-rest-start>5분 휴식</button><button type="button" class="focus-stage-btn" data-focus-close>마치기</button>':'<button type="button" class="focus-stage-btn" data-focus-toggle>'+ (going?"일시정지":"계속 집중")+'</button>')+
 '</div>'+(!done?focusSound.panel()+focusYouTube.panel():""))+'</div></section></dialog>';
}
function closeFocusStage(){
 focusImmersive=false;render();Q("[data-rest-open], [data-focus-open], [data-focus-toggle]")?.focus({preventScroll:true});
}
function focusPage(){
 const sec=focusTimer.end?Math.max(0,Math.ceil((focusTimer.end-Date.now())/1000)):focusTimer.remaining;
 return '<section class="focus-head"><p class="eyebrow">☾　YOUR COZY STUDY SPACE</p><h1>오늘도 한 문제만 더.</h1><p class="lead">15분부터 최대 45분까지. 한 번에 부담 없이 집중해요.</p></section><section class="focus-art">'+focusArtwork()+
 '<div class="focus-foreground"><p class="eyebrow">STILL STUDY ROOM · SOFT LIGHT</p><h2>조용히 공부하는 시간</h2></div></section><section class="panel focus-panel"><p class="eyebrow">집중 타이머</p><div class="timer stat" id="focus-count" data-focus-clock>'+focusText(sec)+'</div><div class="row">'+maxFocus.map(n=>'<button class="btn '+(n*60===focusTimer.total?"soft":"light")+'" data-focus-min="'+n+'" aria-pressed="'+(n*60===focusTimer.total)+'"'+(focusRest.active()?" disabled":"")+'>'+n+'분</button>').join("")+'</div><div class="row seg">'+
 (focusRest.active()?focusRest.button():((focusTimer.end?'<button class="btn" data-focus-open>집중 화면 열기</button>':'<button class="btn" data-focus-toggle>'+(sec>0&&sec<focusTimer.total?"계속 집중":"집중 시작")+'</button>')+
 (!focusTimer.end&&sec===0?'<button class="btn light" data-rest-start>5분 휴식</button>':'')+'<button class="btn light" data-focus-reset>초기화</button>'))+'</div></section>'+(focusImmersive?focusStage(sec):"");
}
function plan(remaining){
 if(remaining===null)return ["시험일을 고르기","일정을 골라야 시험일까지의 계획을 만들 수 있어요."];
 if(remaining<0)return ["새 시험을 고르기","지난 시험으로 설정되어 있어요. 다음 목표 시험을 선택하세요."];
 if(remaining>=28)return ["기초 다지기","파트별 개념 1개 → 약한 파트 5문제 → 틀린 이유 한 줄"];
 if(remaining>=14)return ["섞어서 풀기","LC와 RC를 번갈아 풀고 가장 많이 틀린 유형을 개념으로 복습"];
 if(remaining>=4)return ["시간 재고 실전 연습","시간 제한 소세트 → 오답 3개 다시 풀기 → 다음 날 재점검"];
 return ["짧게 복습하고 시험 준비","새 단원보다 오답과 준비물·고사장 확인을 우선"];
}
function learn(){return studyGuide.hub();}
function studyPlan(){
 const e=planExam(),days=e?dateAge(e[1]):null,[name,desc]=plan(days);
 const done=learned().length,correct=learned().filter(q=>S.answers[q.id].ok).length;
 return header("영어 트랙","오늘의 토익 학습","0부터 시작해도 오늘의 할 일이 바로 보여요.",learnTabs())+
 '<div class="cols"><section class="panel"><div class="row between"><span class="tag">'+(days!=null&&days>=0?(days===0?"D-DAY":"D−"+days):"목표 시험")+'</span><span class="small">'+(e?dateFmt(e[1])+" · 제"+h(e[0])+"회":"")+'</span></div><h2 class="seg">'+name+'</h2><p>'+desc+'</p><label class="field seg">하루 공부 시간<select id="minutes">'+FOCUS_OPTIONS.map(x=>'<option value="'+x+'" '+(x===S.minutes?"selected":"")+'>'+x+'분</option>').join("")+'</select></label><div class="callout">'+Math.round(S.minutes*.3)+'분 개념 · '+Math.floor(S.minutes*.5)+'분 문제 · '+(S.minutes-Math.round(S.minutes*.3)-Math.floor(S.minutes*.5))+'분 오답</div><div class="row">'+btn("문제 풀기","#quiz")+btn("시험 선택","#calendar","light")+'</div></section><section class="panel"><p class="eyebrow">내 학습 기록</p><div class="stat">'+done+' / '+D.questions.length+' 문항</div><progress max="'+D.questions.length+'" value="'+done+'" aria-label="풀어본 문항 진행률"></progress><p class="small seg">마지막 시도 기준 정답 '+correct+'개 · 복습할 문항 '+due().length+'개. 공식 점수 예측이 아닙니다.</p><button class="btn soft seg" type="button" data-go-review>복습할 문제 풀기</button></section></div><section class="panel study-shortcuts"><div><p class="eyebrow">공부의 보상</p><h3>오늘 공부로 수집관을 채워봐요.</h3></div><div class="row">'+btn("집중 타이머","#focus","light")+btn("캐릭터 수집관","#village","light")+'</div></section>';
}


function listQuiz(){
 if(quiz.mode==="review")return due().filter(q=>!quiz.part||quiz.part===q.part);
 const band=chosenDifficulty();return D.questions.filter(q=>(!quiz.part||quiz.part===q.part)&&(band==="all"||(q.band||"foundation")===band));
}
function chooseQuiz(){
 const all=listQuiz();if(quiz.choice!==null&&quiz.id&&!all.some(q=>q.id===quiz.id)){const q=D.questions.find(x=>x.id===quiz.id);if(q)return [q,...all];}if(!all.some(q=>q.id===quiz.id)){quiz.id=(all.find(q=>!S.answers[q.id])||all[0]||{}).id||"";quiz.choice=null;}return all;
}
function questionPassage(q){
 if(q.illustrationSvg)return '<img class="scene" alt="시험용 장면 삽화" src="data:image/svg+xml,'+encodeURIComponent(q.illustrationSvg)+'">';
 if(q.text==="scene1")return scene1;if(q.text==="scene2")return scene2;
 let out=q.text?'<p class="passage">'+h(q.text)+'</p>':"";
 if(q.passages?.length)out+='<div class="passage-grid">'+q.passages.map(z=>'<article class="passage"><b>'+h(z.title)+'</b><p lang="en">'+h(z.text)+'</p></article>').join("")+'</div>';
 if(q.graphic?.columns?.length)out+='<div class="tablewrap"><table class="quiz-graphic"><thead><tr>'+q.graphic.columns.map(x=>'<th>'+h(x)+'</th>').join("")+'</tr></thead><tbody>'+q.graphic.rows.map(row=>'<tr>'+row.map(x=>'<td>'+h(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
 return out;
}
function quizPage(){
 const all=chooseQuiz(),q=all.find(x=>x.id===quiz.id),partNames=D.topics.map(x=>x[1]),band=chosenDifficulty();
 const testMode=S.practiceMode==="test",locked=!!q&&testMode&&q.part<=4, graded=!!q&&quiz.choice!==null&&(!testMode||quiz.reveal), after=quiz.choice!==null;
 const top='<header class="quick-study-title"><h1>실전 문제</h1><p>자체 제작 연습 · 공식 기출 아님</p></header>';
 const official='<footer class="quiz-reference"><a class="quiz-official-card" href="https://exam.toeic.co.kr/content/common/realQuestion.php" target="_blank" rel="noopener noreferrer"><span><b>YBM 공식 기출 19차 · 무료 영상 ↗</b><small>2026년 하반기 실제 문제 200문항 · LC/RC 파트별 해설</small></span></a><a href="https://www.kr.ets.org/toeic/test-takers/prepare.html" target="_blank" rel="noopener noreferrer">ETS 공식 예제 자료 ↗</a></footer>';
 const panel='<details class="panel quiz-options"'+(quizOptionsOpen?' open':'')+'><summary><span>파트·난이도 변경</span><small>'+ (quiz.mode==="review"?"복습":quiz.part?"Part "+quiz.part:"전체 파트")+' · '+(testMode?"실전":"학습")+'</small></summary>'+
  '<div class="quiz-options-body"><div class="row"><label class="field">파트<select id="part"><option value="0">전체</option>'+partNames.map((v,i)=>'<option value="'+(i+1)+'" '+(quiz.part===i+1?"selected":"")+'>Part '+(i+1)+' · '+h(v)+'</option>').join("")+'</select></label><label class="field">난이도'+formSelect("difficulty",Object.entries(bandNames),S.difficulty)+'</label><label class="field">풀이 방식'+formSelect("practiceMode",[["learn","학습 모드"],["test","실전 모드"]],S.practiceMode)+'</label></div>'+
  '<div class="row"><button class="btn '+(quiz.mode==="all"?"":"light")+'" data-mode="all">문제 풀기</button><button class="btn '+(quiz.mode==="review"?"":"light")+'" data-mode="review">복습 '+due().length+'개</button></div></div></details>';
 if(!q)return top+panel+'<section class="panel"><h2>'+(quiz.mode==="review"?"지금 복습할 문제가 없어요":"이 파트의 선택 난이도 문제는 아직 없어요")+'</h2><p>파트를 전체로 바꾸거나 난이도에서 ‘모든 난이도’를 골라 보세요.</p></section>'+official;
 const grp=q.group||q.id, hasAudio=!!(q.audio||q.part===1), canListen=!locked||quiz.audioId!==grp, promptAudio=q.audio||(q.part===1?q.choices.map((z,i)=>String.fromCharCode(65+i)+". "+z).join(". "):"");
 const audio=hasAudio?'<div class="row seg"><button type="button" class="btn light" data-audio="'+h(q.id)+'" '+(canListen?"":"disabled")+'>'+(canListen?"듣기 재생":"이 세트는 이미 재생했어요")+'</button><button type="button" class="btn light" data-stop>정지</button></div>':"";
 const script=promptAudio&&(!locked||graded)?'<details class="seg"><summary>듣기 스크립트 보기</summary><p class="passage seg" lang="en">'+h(promptAudio)+'</p></details>':"";
 const notice=locked&&!graded?'<p class="small seg">실전 모드: 듣기 스크립트와 Part 1·2 보기 문장은 해설 전까지 숨겨져요.</p>':"";
 return top+panel+'<section class="panel quiz-card"><div class="row between"><div class="row"><span class="tag">Part '+q.part+' · '+h(partNames[q.part-1])+'</span><span class="tag">'+h(bandNames[q.band||"foundation"])+'</span>'+(q.skill?'<span class="small">'+h(q.skill)+'</span>':"")+'</div><span class="small">'+(all.findIndex(x=>x.id===q.id)+1)+' / '+all.length+'</span></div><p class="question seg">'+h(q.prompt)+'</p>'+audio+'<div class="seg">'+questionPassage(q)+'</div>'+notice+'<div class="stack seg">'+q.choices.map((c,i)=>'<button type="button" class="choice '+(graded?(i===q.answer?"correct":quiz.choice===i?"wrong":""):after&&quiz.choice===i?"picked":"")+'" data-answer="'+i+'" '+(after?"disabled":"")+' lang="en">'+String.fromCharCode(65+i)+(locked&&!graded&&q.part<=2?"":". "+h(c))+'</button>').join("")+'</div>'+(graded?'<div id="feedback" tabindex="-1" class="callout"><b>'+(quiz.choice===q.answer?"정답":"정답 "+String.fromCharCode(65+q.answer))+'</b><p>'+h(q.why)+'</p>'+
 (q.description?'<p class="small">'+h(q.description)+'</p>':"")+'</div>':after?'<button type="button" class="btn seg" data-reveal>채점하고 해설 보기</button>':"")+script+'<div class="row seg"><button type="button" data-next="-1" class="btn light">이전</button><button type="button" data-next="1" class="btn">다음 문제</button></div></section>'+official;
}
function concepts(){
 return header("영어 트랙","파트별 핵심 개념","설명을 읽고, 기억나는지 바로 한 문제로 확인해요.",learnTabs())+'<section class="panel">'+D.topics.map(([i,n,b,e,p])=>'<details><summary>Part '+i+' · '+h(n)+'</summary><p class="lead seg">'+h(b)+'</p><p>'+h(e)+'</p><div class="callout"><b>혼자 해보기</b> '+h(p)+'</div><button type="button" class="btn light" data-askpart="'+i+'">이 파트 연습</button></details>').join("")+'</section>';
}
function roadmap(){
 return header("영어 트랙","48주 학습 로드맵","예전 테이크오프 스터디의 초급→800 목표를 웹에서 따라가기 쉽게 나눴어요.",learnTabs())+'<div class="cards">'+D.stages.map(([w,n,t])=>'<article class="panel"><span class="tag">'+h(w)+'</span><h2 class="seg">'+h(n)+'</h2><p>'+h(t)+'</p></article>').join("")+'</div>';
}
function phaseLabel(e){
 const n=Date.now();
 if(n>=dateTime(e[1],"09:20"))return "시험 종료";
 if(n>=dateTime(e[3],"10:00")&&n<dateTime(e[4],"10:00"))return "정기접수 중";
 if(n>=dateTime(e[5],"10:00")&&n<dateTime(e[6],"13:00"))return "특별접수 중";
 if(n<dateTime(e[3],"10:00"))return "접수 예정";
 if(n<dateTime(e[5],"10:00"))return "특별접수 대기";
 return "접수 종료";
}
function calendar(){
 const e=planExam(), months=[...new Set(D.exams.map(e=>e[1].slice(0,7)))];let month=S.month||e?.[1].slice(0,7)||months[0];
 if(!months.includes(month))month=months[0];
 const listed=D.exams.filter(x=>x[1].startsWith(month));
 const deadlines=S.targetDate?targets().filter(x=>x[2]<=S.targetDate&&phaseLabel(x)!=="접수 종료"):[],good=deadlines.filter(x=>x[2]<S.targetDate).at(-1),same=deadlines.filter(x=>x[2]===S.targetDate).at(-1);
 return header("영어 트랙","토익 시험 일정","국내 TOEIC® L&R 기준. 접수와 성적 발표일은 서로 달라요.",learnTabs())+
 '<section class="panel"><div class="row between"><label class="field">월 선택<select id="month">'+months.map(m=>'<option '+(m===month?"selected":"")+'>'+h(m)+'</option>').join("")+'</select></label><p class="small">기준: KST · 시험 09:20 · 성적 발표 12:00</p></div><div class="tablewrap seg"><table><thead><tr><th>시험일</th><th>정기접수</th><th>특별접수</th><th>성적발표</th><th>목표</th></tr></thead><tbody>'+listed.map(x=>'<tr><td>'+dateFmt(x[1])+'<br><span class="small">제'+h(x[0])+'회 · '+phaseLabel(x)+'</span></td><td>'+dateFmt(x[3])+'~'+dateFmt(x[4])+'</td><td>'+dateFmt(x[5])+'~'+dateFmt(x[6])+'</td><td>'+dateFmt(x[2])+'</td><td><button class="btn '+(e?.[0]===x[0]?"soft":"light")+'" data-exam="'+h(x[0])+'" '+(phaseLabel(x)==="시험 종료"?"disabled":"")+'>'+(e?.[0]===x[0]?"목표 시험":"선택")+'</button></td></tr>').join("")+'</tbody></table></div><p class="small seg">정기접수 마감 10:00, 특별접수 마감 13:00. 일정·고사장·잔여석은 '+url(D.ybm,"YBM 공식 일정")+'에서 재확인하세요. '+url("https://www.toeicswt.co.kr/receipt/examSchList.php","토익스피킹은 별도 일정")+'.</p></section>'+
 '<section class="panel"><h2>지원 마감 전에 성적을 받을 수 있나?</h2><p class="small">지원 마감일을 고르면 발표일이 앞서는 수험일을 찾습니다. 실제 점수와 인정 기간은 공고 기준이에요.</p><label class="field seg">지원 마감일<input id="deadline" type="date" value="'+h(S.targetDate)+'"></label>'+(S.targetDate?'<div class="callout">'+(good?'발표일이 하루 이상 앞선 마지막 회차: '+dateFmt(good[1])+' 시험 · '+dateFmt(good[2])+' 발표.':"마감 전날까지 발표되는 아직 응시 가능한 회차를 찾지 못했어요.")+(same?' 같은 날 발표되는 '+dateFmt(same[1])+' 회차는 마감 시각이 정오 이후인지 원문에서 확인하세요.':"")+'</div>':"")+'</section>';
}
const formSelect=(id,options,actual)=>'<select id="'+id+'">'+options.map(([v,n])=>'<option value="'+h(v)+'" '+(v===actual?"selected":"")+'>'+h(n)+'</option>').join("")+'</select>';
function progressField(key,label,flag){
 return '<label class="check"><input type="checkbox" data-check="'+h(key)+'" '+(flag?"checked":"")+'><span>'+h(label)+'</span></label>';
}
function career(){
 const j=D.jobs.find(x=>x.id==="jeju"), r=jejuReady(S);
 const todo=!r.lang?"어학 성적과 발표일을 확인하세요.":!S.checks["jeju:eligible"]?"원문에서 근무지·입사 조건을 대조하세요.":!r.fitness?"2차 면접 대비: 국민체력100 등급과 발급일을 확인하세요.":"지난 공고의 주요 항목을 확인했어요. 다음 공고가 뜨면 새 기준을 확인하세요.";
 const badge=(yes,a,b)=>'<span class="tag '+(yes?"":"warn")+'">'+(yes?a:b)+'</span>';
 const source=url(j.url,"제주항공 공식 보도자료")+' · '+url(j.archive,"기업 등록 공고 상세");
 return header("JEJU AIR · CABIN CREW","제주항공 지원 준비도","실제 공고에서 확인한 항목을 지원 시점과 면접 단계로 나눴어요. 합격 확률은 아니에요.",careerTabs(),"career")+
 '<section class="panel jeju-status"><div class="row between"><div><p class="eyebrow">공고 기준 · 마감 · 2026.08.13</p><h2>2026 하반기 신입 객실승무원</h2></div><span class="tag warn">지난 공고로 연습</span></div><p class="small">아래 기준은 다음 채용에 자동 적용하지 않아요. 새 공고는 채용 소식에서 먼저 확인하세요.</p><div class="ready-grid"><div><span>지원 시점 · 이 화면에서 확인</span><strong id="ready-total">'+r.initial+' / '+r.total+'</strong>'+badge(r.initial===r.total,"입력·자가 확인 완료","확인할 항목 있음")+'</div><div><span>2차 면접 · 국민체력100</span><strong>'+(r.fitness?"준비 완료":"확인 필요")+'</strong>'+badge(r.fitness,"등급·발급일 확인","최초 지원과 별개")+'</div><div><span>우대 · 일본어/중국어 회화</span><strong>'+r.preference+' / 2</strong><span class="tag">필수 집계 제외</span></div></div><p class="callout"><b>다음 할 일</b> '+todo+'</p><p class="small">'+source+'</p></section>'+
 '<div class="cols"><section class="panel"><p class="eyebrow">01 · 지원 시점</p><h2>어학 성적 한 종류</h2><p>TOEIC 600 / TOEIC Speaking IM1 / OPIc IM1 이상 중 하나. 국내 응시 성적과 인정일을 함께 확인하세요.</p>'+badge(r.lang,"입력한 어학 기준 충족","미충족 또는 미입력")+
 '<label class="field seg">시험'+formSelect("test",[["toeic","TOEIC L&R"],["ts","TOEIC Speaking"],["opic","OPIc"]],S.test)+'</label>'+
 (S.test==="toeic"?'<label class="field">점수<input type="number" min="10" max="990" id="toeic" value="'+h(S.toeic)+'" placeholder="예: 650"></label>':'<label class="field">등급'+formSelect("level",[["","선택"],...Object.keys(gradeRank).map(k=>[k,k])],S.level)+'</label>')+
 '<label class="field">응시일 · 2024.08.06부터<input type="date" id="taken" value="'+h(S.taken)+'"></label><label class="field">성적 발표일 · 마감 이전<input type="date" id="published" value="'+h(S.published)+'"></label>'+
 progressField("domestic","국내 시행 시험 성적이에요",S.domestic)+progressField("jeju:eligible","근무지·입사 조건, 해외여행 결격 및 해당 병역 요건을 원문과 대조했어요",S.checks["jeju:eligible"])+'</section>'+
 '<section class="panel"><p class="eyebrow">02 · 2차 면접</p><h2>국민체력100 인증</h2><p>해당 회차는 2025.08.06 이후 발급한 1~3등급을 2차 면접일까지 제출해야 했어요. 4~6등급이거나 미보유여도 첫 지원은 가능했어요.</p>'+
 progressField("credential:fitness","국민체력100 인증서를 받았어요",S.checks["credential:fitness"])+'<label class="field">인증 등급'+formSelect("fitGrade",[["","선택"],...["1","2","3","4","5","6"].map(n=>[n,n+"등급"])],S.fitGrade)+'</label><label class="field">발급일<input type="date" id="fitDate" value="'+h(S.fitDate)+'"></label>'+
 '<p class="eyebrow seg">03 · 우대사항</p><h2>일본어·중국어 회화</h2>'+progressField("jeju:jp","일본어로 탑승·좌석 안내를 연습했어요",S.checks["jeju:jp"])+progressField("jeju:cn","중국어로 탑승·좌석 안내를 연습했어요",S.checks["jeju:cn"])+'<p class="small">회화 자가 점검이에요. 언어 자격증 체크만으로 우대를 충족했다고 표시하지 않아요.</p><div class="row seg">'+btn("자격·프로그램","#credentials","light")+btn("면접 연습","#interview","light")+'</div></section></div>';
}
function feedPage(){
 const f=D.jejuFeed||{}, rows=[...(f.official||[]).map(x=>({...x,kind:"official"})),...(f.related||[]).map(x=>({...x,kind:"news"})),...(f.reviews||[]).map(x=>({...x,kind:"review"}))], datestr=f.checkedAt&&Number.isFinite(Date.parse(f.checkedAt))?new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",dateStyle:"medium",timeStyle:"short"}).format(new Date(f.checkedAt)):"";
 const groups=[["공식 공고",rows.filter(x=>x.kind==="official")],["채용 관련 안내",rows.filter(x=>x.kind==="news")],["지원·면접 후기 링크",rows.filter(x=>x.kind==="review")]];
 return header("JEJU AIR · NOTICE BOARD","제주항공 채용 소식","공식 공고와 참고 링크를 구분해 모아요. 지원 전에는 공식 사이트에서 접수 상태를 확인하세요.",careerTabs(),"career")+
 '<section class="panel"><h2>공식 채용 홈페이지</h2><p>'+(datestr?'최근 공개 스냅샷: '+h(datestr):"자동 확인 미가동 · 배포 후 연결")+'</p><p class="small">'+(f.officialStatus==="unavailable"?"공식 출처 조회 실패 · 마지막으로 확보한 링크만 표시합니다. ":"")+(f.reviewsStatus==="not_configured"?"후기·관련 글 검색 API 미연결. ":"")+'새 공고의 요건을 검토하기 전에는 이전 회차와 합치지 않아요. 자동 확인이 늦거나 실패해도 모집이 없다고 단정하지 않아요.</p>'+url(JEJU_OFFICIAL,"공식 공고 직접 보기")+' · '+url(JEJU_TIPS,"현직 승무원 공식 지원·면접 팁")+'</section>'+
 groups.map(([label,items])=>'<section class="panel"><h2>'+label+'</h2>'+(items.length?'<ul class="feed-list">'+items.slice(0,20).map(x=>'<li>'+url(x.url,x.title)+' <span class="tag">'+h(x.label||"원문 확인")+'</span></li>').join("")+'</ul>':'<p class="small">지금 표시할 새 링크가 없어요. 미수집과 모집 없음은 다른 상태예요.</p>')+'</section>').join("")+
 '<section class="panel"><h2>지난 공고 · 기준 연습용</h2>'+url("https://www.jejuair.net/ko/about/newsDetail.do?billboardNo=0000000800","2026 하반기 제주항공 공식 보도자료")+' <span class="tag warn">마감</span><p class="small">후기는 개인 경험으로, 회사 공식 전형·기출로 취급하지 않아요.</p></section>';
}
const weeks=[
 ["1주차","목표와 성적 정리","제주항공 원문 확인, 필수·우대 분리, 마감보다 성적 발표가 먼저인지 확인.","notice"],
 ["2주차","경험을 답변으로","서비스·안전·팀워크 경험 3개를 상황–역할–행동–결과로 정리.","stories"],
 ["3주차","면접 60초","한국어·영어로 각각 답해보고, 안전 기준과 내가 한 행동이 드러나는지 점검.","mock"],
 ["4주차","지원 직전 점검","서류 마감·어학 인정일·체력 제출 단계 확인. 항공사 공식 지원 페이지에서 직접 제출.","review"]];
function interviewPage(){
 const prompt=D.prompts[interview.index],english=/^[A-Za-z]/.test(prompt), secs=Math.max(0,Math.ceil((interview.end-Date.now())/1000));
 return header("커리어 트랙","4주 준비 · 모의 면접","처음이라면 자격증부터 모으기보다 공고 원문과 경험 정리부터.",careerTabs(),"career")+
 '<div class="cols"><section class="panel"><h2>준비 순서</h2>'+weeks.map(([w,t,d,k])=>'<div class="divider"><span class="tag">'+w+'</span><h3 class="seg">'+t+'</h3><p>'+d+'</p>'+progressField("week:"+k,"이 단계 완료",S.checks["week:"+k])+'</div>').join("")+'<p class="small">'+url("https://www.air-works.kr/work/employment/workList.do","항공일자리포털")+ ' · '+url("https://nfa.kspo.or.kr/intro/centerList.kspo","국민체력100 센터")+'</p></section>'+
 '<section class="panel"><p class="eyebrow">60초 모의 면접 · 자체 제작 예상 질문</p><h2 class="seg" '+(english?'lang="en"':'')+'>'+h(prompt)+'</h2><p id="interview-count" class="stat timer" aria-label="남은 초">'+(interview.end?secs:60)+'초</p>'+
 '<div class="row seg"><button class="btn" type="button" data-timer>60초 시작</button><button class="btn light" data-interview-next>다른 질문</button>'+(english?'<button class="btn light" data-interview-say>질문 듣기</button>':"")+'</div><ol><li><b>상황:</b> 문제가 뭔지 1문장으로.</li><li><b>내 역할과 행동:</b> 상대를 어떻게 살피고 무슨 순서로 움직였는지.</li><li><b>결과:</b> 어떤 변화가 있었고 다음엔 무엇을 개선할지.</li></ol><p class="small">공식 기출이나 모범답안이 아니에요. '+url(JEJU_TIPS,"제주항공 공식 현직자 팁")+' 은 전형 준비 참고 자료예요.</p>'+interviewAnswer(interview.index)+'<details><summary>혼자 평가하는 법</summary><p>결론이 첫 10초에 나왔나요? 내가 직접 한 행동이 구체적인가요? 안전과 규정을 먼저 확인했나요? 다음엔 한 가지만 고쳐 다시 답해보세요.</p></details></section></div>';
}
function profile(){
 return header("내 공간","나의 공부와 준비 기록",me.signedIn?"로그인한 계정의 기록이에요.":"둘러보기 기록은 이 브라우저에만 저장돼요.")+
 '<section class="panel"><div class="row between"><div><p class="eyebrow">기록 저장</p><h2>'+h(syncNote||(me.signedIn?"계정에 저장":"이 브라우저에 저장"))+'</h2></div>'+ (me.signedIn?'<a class="btn light" href="/auth/signout" target="_top">로그아웃</a>':me.login?'<a class="btn" href="/auth/login?return_to=%2F%23profile" target="_top">로그인</a>':'<span class="tag warn">계정 로그인 설정 대기</span>')+'</div>'+
 '<div class="record-rewards row" aria-label="내 수집 보상">'+vStats(true)+'</div><p>풀어본 문제 '+learned().length+'개 · 지금 복습할 문제 '+due().length+'개</p><p class="small">문제·복습·난이도·수집·준비 체크를 저장해요. 기기 데이터 삭제나 시크릿 모드에서는 체험 기록이 남지 않을 수 있어요. 이름·건강 정보·지원 서류는 받지 않아요.</p><div class="row seg">'+(me.signedIn&&Object.keys(demoGet()).length?'<button class="btn light" data-import>이 브라우저의 체험 기록 가져오기</button>':'')+'<button class="btn light" data-clear>내 기록 지우기</button></div></section>';
}
let appInstallPrompt=null;
function appIsStandalone(){return !!window.matchMedia?.("(display-mode: standalone)")?.matches||window.navigator?.standalone===true;}
function installPage(){
 const installed=appIsStandalone();
 return '<section class="panel webapp-card"><img class="webapp-icon" src="/icons/v1-180.png" width="84" height="84" alt="열린 책과 민트색 종이비행기 아이콘"><div><p class="eyebrow">BIHAENGNOTE</p><h1>비행노트 웹앱</h1><p>홈 화면에 두고 앱처럼 열 수 있어요.</p>'+
  (installed?'<p class="tag">웹앱 화면으로 열려 있어요</p>':appInstallPrompt?'<button type="button" class="btn" data-install-webapp>웹앱 설치</button>':'<p class="small">지금 쓰는 기기에서 아래 방법으로 추가하세요.</p>')+'</div></section>'+
  '<div class="webapp-install-grid"><article class="panel"><h2>아이폰 · 아이패드</h2><p>Safari의 공유 메뉴에서 <b>홈 화면에 추가</b>를 누르고, <b>웹 앱으로 열기</b>가 보이면 켠 뒤 추가하세요.</p><a href="https://support.apple.com/ko-kr/guide/iphone/iphea86e5236/ios" target="_blank" rel="noopener noreferrer">Apple 설치 안내</a></article>'+
  '<article class="panel"><h2>Windows · Android</h2><p>Windows Edge는 <b>메뉴(⋯) → 앱 → 이 사이트를 앱으로 설치</b>. Android Chrome은 <b>메뉴(⋮) → 홈 화면에 추가 → 설치</b>를 이용하세요.</p><a href="https://support.microsoft.com/ko-kr/edge/install-manage-or-uninstall-apps-in-microsoft-edge" target="_blank" rel="noopener noreferrer">Microsoft 설치 안내</a></article></div>'+
  '<section class="panel"><h2>설치 전 알아두기</h2><p>인터넷 연결이 필요해요. 공부 기록과 테마는 다른 기기와 자동으로 동기화되지 않아요. 아이폰·아이패드에서 처음 설치하면 기존 Safari 탭과 기록이 따로 보관될 수 있으니, 기존에 쓰던 탭이나 앱을 먼저 지우지 마세요.</p></section>';
}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();appInstallPrompt=e;if(section==="install")render();});
window.addEventListener("appinstalled",()=>{appInstallPrompt=null;if(section==="install")render();announce("비행노트 웹앱을 추가했어요.");});
function about(){
 const L=(u,t)=>'<li>'+url(u,t)+'</li>';
 return header("OPERATIONS","출처와 운영 안내","테이크오프 스터디는 독립 웹사이트예요.")+
 '<div class="cols"><section class="panel"><h2>시험·채용 원문</h2><ul>'+L(D.ybm,"한국TOEIC위원회 · L&R 일정")+L("https://www.toeicswt.co.kr/receipt/examSchList.php","한국TOEIC위원회 · Speaking 일정")+L("https://www.ets.org/toeic/about/listening-reading.html","ETS · L&R 시험 구성")+D.jobs.map(j=>L(j.url,j.name+" · 공고 또는 직무 안내")).join("")+'</ul><p class="small">자료 확인 날짜 '+h(D.checked||D.version)+'. '+h(D.note||"채용 기준과 시험 일정은 바뀔 수 있어요. 원문을 우선합니다.")+'</p></section><section class="panel"><h2>학습 설계와 사업 방향</h2><p>정답을 보기 전에 먼저 생각하고, 오답은 다음 날, 맞힌 문제는 3일·7일 뒤에 다시 풀어요. 이 간격은 운영용 기본값이며 점수 상승을 보장하지 않아요.</p><ul>'+L("https://journals.sagepub.com/doi/10.1177/1529100612453266","Dunlosky 외 · 인출 연습과 분산 복습")+L("https://journals.sagepub.com/doi/full/10.1111/j.1467-9280.2006.01693.x","Roediger & Karpicke · 기억을 위한 시험 효과")+L("https://www.sec.gov/Archives/edgar/data/1562088/000162828026012494/duol-20251231.htm","Duolingo · 무료 코어 + 선택형 유료 기능 사례")+'</ul><p>핵심 학습과 공고 확인은 무료로 두고, 나중에 자체 제작 모의고사나 면접 코칭을 검증한 뒤 유료로 제안할 수 있어요. 현재 결제 기능은 없어요.</p></section></div>'+
 '<section class="panel"><h2>개인정보·저작권</h2><p>체험 기록은 기기 브라우저에 저장돼요. 로그인하면 계정별로 기록을 저장할 수 있고 내 기록에서 삭제할 수 있어요. 문제·삽화는 직접 만든 연습 자료이며 실제 기출 복제나 외부 브랜드 협찬은 없어요.</p></section>';
}
function credentialPage(){
 const data=D.credentials||[], job=D.jobs.find(x=>x.id===S.job)||D.jobs[0], done=data.filter(x=>S.checks["credential:"+x.id]).length;
 const tags=["전체",...new Set(data.map(x=>x.category))];
 const list=data.filter(x=>(credentialFilter==="전체"||x.category===credentialFilter)&&(!targetFilter||x.jobs.includes(job.id)));
 return header("커리어 트랙","자격증·이수 프로그램","제주항공 공고에 적힌 항목과 선택 준비를 구분했어요.",careerTabs(),"career")+
 '<section class="panel credential-summary"><div><p class="eyebrow">내 준비 체크</p><h2>'+done+' / '+data.length+' 확인</h2><p class="small">합격 가능성이 아니라 내가 확인한 준비의 개수예요.</p></div><div class="callout"><b>자격마다 합격률이 얼마나 오를까?</b><p>항공사별로 자격 보유 여부에 따른 지원자·합격자 집계가 공개되지 않아 증가 폭은 알 수 없어요. 대신 공고의 필수 요건을 충족하는지, 우대나 연습에 해당하는지 표시했어요.</p></div></section>'+
 '<section class="panel"><div class="row">'+tags.map(x=>'<button class="btn '+(x===credentialFilter?"":"light")+'" data-credential-category="'+h(x)+'">'+h(x)+'</button>').join("")+'</div><div class="row seg"><button class="btn '+(targetFilter?"soft":"light")+'" data-target-filter>선택한 항공사: '+h(job.name)+' '+(targetFilter?"만 보는 중":"관련 항목만")+'</button><span class="small">연결된 과거 공고 또는 직무 안내 기준</span></div></section>'+
 (list.length?'<div class="credential-list">'+list.map(x=>'<details class="panel credential-card"><summary><span class="credential-name">'+h(x.name)+'</span><span class="tag '+(x.kind.includes("필수")?"warn":"")+'">'+h(x.kind)+'</span></summary><div class="credential-answer"><p>'+h(x.effect)+'</p><p><b>준비 순서</b> '+h(x.steps)+'</p><p class="small"><b>취업률 근거</b> '+h(x.rate)+'</p><div class="row">'+url(x.source,"공식 안내")+(x.extra?" · "+url(x.extra,"공식 신청·추가 안내"):"")+'</div>'+progressField("credential:"+x.id,"취득·이수·연습을 완료했어요",S.checks["credential:"+x.id])+'</div></details>').join("")+'</div>':'<section class="panel"><h3>이 조건에 해당하는 항목이 없어요.</h3><p>전체 분류로 돌아가거나 제주항공 관련 필터를 해제해 주세요.</p></section>')+
 '<section class="panel"><h2>비용이 큰 과정부터 등록하지 않아도 돼요</h2><p>먼저 목표 공고에서 필요한 어학 한 종류와 인정일을 확인하고, 해당 항공사의 수영·체력·영어 구술 요건을 살펴보세요. 선택인 수료증은 그 다음이에요.</p></section>';
}
function settingsPage(){
 const b=chosenDifficulty();
 return header("내 공간","학습 설정","평소 점수대와 연습 난이도를 정하고, 진행 기록이 어디에 저장되는지 확인해요.",btn("웹앱 설치","#install","light"))+
 '<section class="panel"><h2>화면 테마</h2><p class="small">어느 테마에서도 문제·준비도·보상은 그대로예요.</p>'+themeButtons()+'</section>'+personalArt.panel()+'<div class="cols"><section class="panel"><h2>토익 난이도</h2><label class="field seg">최근 TOEIC L&R 점수 (선택)<input id="practiceScore" type="number" min="10" max="990" step="5" inputmode="numeric" placeholder="처음이라면 비워두기" value="'+h(S.practiceScore)+'"></label><label class="field seg">기본 문제 난이도'+formSelect("difficulty",Object.entries(bandNames),S.difficulty)+'</label><label class="field seg">기본 풀이 방식'+formSelect("practiceMode",[["learn","학습 모드 · 스크립트와 즉시 해설"],["test","실전 모드 · 스크립트 숨김, 직접 채점"]],S.practiceMode)+'</label><p class="callout">현재 선택: <b>'+h(bandNames[b])+'</b></p><ul class="small"><li>450점 미만 또는 미입력: 기초</li><li>450~699점: 실전</li><li>700점 이상: 고난도</li></ul><p class="small">운영용 연습 분류예요. 모의 점수나 합격을 예측하지 않으며 언제든 바꿀 수 있어요.</p></section><section class="panel"><h2>진행 기록 저장</h2><p>'+ (me.signedIn&&me.sync?"계정에 저장 중이에요.":"이 브라우저에 진행을 보관해요. 설정과 문제, 오답, 수집, 취업 준비 체크도 함께 저장돼요.")+'</p><p class="small">기기 간 동기화는 배포 후 Google 로그인과 PostgreSQL 연결이 필요해요. 현재 HTML 체험판은 계정 로그인이나 다른 기기 공유를 제공하지 않아요.</p><div class="row seg">'+btn("내 기록","#profile","light")+btn("설정대로 문제 풀기","#quiz")+'</div></section></div>';
}
let voiceVersion=0;
function speakQuestion(q){
 const synth=window.speechSynthesis;if(!synth)return;
 const lines=q.voiceLines?.length?q.voiceLines:(q.audio?[q.audio]:q.choices.map((x,i)=>String.fromCharCode(65+i)+". "+x));
 synth.cancel();const gen=++voiceVersion;const voices=synth.getVoices().filter(x=>/^en/i.test(x.lang));
 const speakOne=(i)=>{if(i>=lines.length||gen!==voiceVersion)return;const u=new SpeechSynthesisUtterance(lines[i].replaceAll("..."," . "));u.lang="en-US";u.rate=S.practiceMode==="test"?1:.89;if(lines.length>1&&voices.length>1)u.voice=voices[i%Math.min(2,voices.length)];u.onend=()=>setTimeout(()=>speakOne(i+1),320);synth.speak(u);};speakOne(0);
}
const pages={home,learn,studyplan:studyPlan,quiz:quizPage,vocab:()=>studyGuide.vocab(),grammar:()=>studyGuide.grammar(),concepts,calendar,roadmap,focus:focusPage,village:villagePage,career,feed:feedPage,credentials:credentialPage,interview:interviewPage,settings:settingsPage,profile,about,install:installPage};
function themeButtons(){return '<div class="theme-switch" role="group" aria-label="테마 선택"><button class="btn compact light" data-theme="cozy" aria-pressed="'+(S.theme!=="pink")+'">☾ 포근한 밤</button><button class="btn compact light" data-theme="pink" aria-pressed="'+(S.theme==="pink")+'">✦ 핑크공주</button></div>';}
function switchTheme(v){if(!["cozy","pink"].includes(v))return;S.theme=v;save();render();}
function render(move=false){
 document.documentElement.dataset.theme=S.theme==="pink"?"pink":"cozy";
 Q('meta[name="theme-color"]')?.setAttribute('content',S.theme==="pink"?"#fff0f6":"#121b30");
 const v=location.hash.slice(1);
 if(v==="main")return;
 section=paths.includes(v)?v:"home";
 if(section!=="focus")focusImmersive=false;
 document.querySelectorAll("nav a").forEach(a=>{const x=a.hash.slice(1),match=x===section||(x==="learn"&&["concepts","roadmap","vocab","grammar","quiz"].includes(section))||(x==="career"&&["interview","credentials","feed"].includes(section)); if(match)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 focusSound.rememberPanel();focusYouTube.rememberPanel();
 const wasQuizOptions=root.querySelector(".quiz-options");
 if(wasQuizOptions)quizOptionsOpen=section==="quiz"&&wasQuizOptions.open;
 const academic=academyPaths.includes(section), academy=Q("#academy-nav");
 if(academy){academy.hidden=!academic;academy.innerHTML=academic?studyGuide.nav():"";}
 document.body?.classList.toggle("academy-active",academic);
 root.className=section==="home"?"":"page";root.innerHTML=pages[section]();personalArt.paint();const counter=Q("#top-progress");if(counter){counter.innerHTML=["home","learn","quiz","focus","village","concepts","roadmap","calendar"].includes(section)?vStats():"";counter.hidden=!counter.innerHTML;}accountLink();
 if(focusImmersive){
  const dialog=Q(".focus-stage");
  if(dialog){
   dialog.addEventListener("cancel",e=>{e.preventDefault();closeFocusStage();});
   if(dialog.showModal)dialog.showModal();
   else dialog.setAttribute("open","");
   dialog.querySelector("[data-rest-start], [data-rest-leave], [data-focus-toggle], [data-focus-close]")?.focus({preventScroll:true});
  }
 }
 focusSound.sync();
 if(move&&!focusImmersive){window.scrollTo(0,0);Q("#main").focus({preventScroll:true})}
}
function speak(t){if(!("speechSynthesis" in window)){announce("이 기기는 음성 재생을 지원하지 않아요. 스크립트를 확인하세요.");return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="en-US";u.rate=.9;speechSynthesis.speak(u)}
function save(){
 dirty=true;
 if(!me.signedIn){try{localStorage.setItem(LS,JSON.stringify(S));syncNote="";}catch{syncNote="기기 저장을 사용할 수 없어요."}return;}
 if(!me.sync){syncNote="계정 저장을 아직 사용할 수 없어요.";return;}
 clearTimeout(saveTimer);
 const snapshot=JSON.stringify(S);
 saveTimer=setTimeout(()=>{syncing=syncing.catch(()=>{}).then(async()=>{const r=await fetch("/api/progress",{method:"PUT",headers:{"content-type":"application/json","x-study-write":"1"},body:snapshot,keepalive:true});if(!r.ok)throw Error();syncNote="계정에 저장됨";dirty=false;}).catch(()=>{syncNote="계정 저장 실패 · 다시 시도해 주세요.";announce(syncNote);});},180);
}
function setHash(target){if(location.hash==="#"+target)render();else location.hash=target;}
root.addEventListener("click",async(e)=>{
 const t=e.target.closest("button");if(!t||t.disabled)return;const d=t.dataset;
 if(d.installWebapp!==undefined){
  if(appInstallPrompt){
   const prompt=appInstallPrompt;appInstallPrompt=null;
   try{await prompt.prompt();await prompt.userChoice;}
   catch{announce("브라우저 메뉴에서 웹앱 설치를 선택해 주세요.");}
   if(section==="install")render();
  }return;
 }
 if(d.route==="focus"){setHash("focus");return;}
 if(d.theme!==undefined){switchTheme(d.theme);Q('#app [data-theme="'+S.theme+'"]')?.focus();return;}
 if(d.figure!==undefined){if(FIGURES.some(x=>x[0]===d.figure)){selectedFigure=d.figure;collectionNote="";render();Q('[data-figure="'+selectedFigure+'"]')?.focus();}return;}
 if(d.figureUnlock!==undefined){figureAction("unlock",d.figureUnlock);return;}
 if(d.skin!==undefined){figureAction("skin",d.skin);return;}
 if(d.goReview!==undefined){quiz={part:0,mode:"review",id:"",choice:null};setHash("quiz");}
 if(d.credentialCategory!==undefined){credentialFilter=d.credentialCategory;render();return;}
 if(d.targetFilter!==undefined){targetFilter=!targetFilter;render();return;}
 if(d.mode!==undefined){quiz.mode=d.mode;quiz.id="";quiz.choice=null;render();}
 if(d.askpart!==undefined){quiz={part:+d.askpart,mode:"all",id:"",choice:null};setHash("quiz");}
 if(d.audio!==undefined){const q=D.questions.find(x=>x.id===d.audio);if(q){if(!("speechSynthesis" in window)){announce("이 기기는 음성 재생을 지원하지 않아요. 학습 모드의 스크립트를 확인하세요.");return;}quiz.audioId=q.group||q.id;speakQuestion(q);if(S.practiceMode==="test")render();}}
 if(d.stop!==undefined&&"speechSynthesis" in window){voiceVersion++;speechSynthesis.cancel();}
 if(d.answer!==undefined&&quiz.choice===null){
  const q=D.questions.find(x=>x.id===quiz.id);if(!q)return;const previous=S.answers[q.id],ok=+d.answer===q.answer,streak=ok?(previous?.streak||0)+1:0;
  S.answers[q.id]={ok,streak,times:Math.min((previous?.times||0)+1,9999),due:Date.now()+(ok?(streak===1?3:7):1)*DAY};
  if(!previous)vEarn(ok?4:1);quiz.choice=+d.answer;quiz.reveal=false;save();render();Q("#feedback")?.focus();
 }
 if(d.reveal!==undefined){quiz.reveal=true;render();Q("#feedback")?.focus();return;}
 if(d.next!==undefined){
  const all=listQuiz();const i=all.findIndex(x=>x.id===quiz.id);quiz.choice=null;
  quiz.id=all.length?all[(i+Number(d.next)+all.length)%all.length].id:"";render();Q(".question")?.scrollIntoView({block:"center"});
 }
 if(d.exam!==undefined){S.exam=d.exam;save();render();announce("목표 시험을 바꿨어요.");}
 if(d.job!==undefined){S.job=d.job;save();render();}
 if(d.focusClose!==undefined){closeFocusStage();return;}
 if(d.focusOpen!==undefined){focusImmersive=true;render();return;}
 if(d.focusMin!==undefined||d.focusReset!==undefined){if(d.focusMin!==undefined&&!maxFocus.includes(+d.focusMin))return;clearInterval(focusTimer.interval);if(d.focusMin!==undefined)focusTimer.total=Number(d.focusMin)*60;focusImmersive=false;focusTimer.end=0;focusTimer.remaining=focusTimer.total;focusSave();render();}
 if(d.focusToggle!==undefined){
  clearInterval(focusTimer.interval);
  if(focusTimer.end){focusTimer.remaining=Math.max(0,Math.ceil((focusTimer.end-Date.now())/1000));focusTimer.end=0;focusSave();render();}
  else {if(!focusTimer.remaining)focusTimer.remaining=focusTimer.total;focusTimer.end=Date.now()+focusTimer.remaining*1000;focusImmersive=true;focusSave();render();activateFocusTicker();}
 }
 if(d.timer!==undefined){
  clearInterval(interview.timer);interview.end=Date.now()+60000;const tick=()=>{const remaining=Math.max(0,Math.ceil((interview.end-Date.now())/1000));const node=Q("#interview-count");if(node)node.textContent=remaining+"초";if(!remaining){clearInterval(interview.timer);announce("60초가 끝났어요.");}};tick();interview.timer=setInterval(tick,250);
 }
 if(d.interviewNext!==undefined){clearInterval(interview.timer);interview.end=0;interview.index=(interview.index+1)%D.prompts.length;render();}
 if(d.interviewSay!==undefined)speak(D.prompts[interview.index]);
 if(d.import!==undefined){S=fresh(demoGet());vRead();loadFocus();save();render();announce("이 기기의 체험 기록을 계정에 반영했어요.");}
 if(d.clear!==undefined&&confirm("저장한 학습 기록과 체크리스트를 삭제할까요?")){
  if(me.signedIn){clearTimeout(saveTimer);await syncing;try{const r=await fetch("/api/progress",{method:"DELETE",headers:{"x-study-write":"1"}});if(!r.ok)throw Error();}catch{announce("계정 기록 삭제에 실패했어요.");return;}}
  else {localStorage.removeItem(LS);localStorage.removeItem(VKEY);}
  clearInterval(focusTimer.interval);focusTimer={total:25*60,remaining:25*60,end:0,interval:0};S=fresh({});vRead();render();announce("기록을 지웠어요.");
 }
});
root.addEventListener("change",e=>{
 const t=e.target,d=t.dataset;if(d.check!==undefined){if(d.check==="domestic")S.domestic=t.checked;else if(t.checked)S.checks[d.check]=true;else delete S.checks[d.check];save();render();if(d.check.startsWith("credential:")){const row=Q('[data-check="'+d.check+'"]');if(row){const details=row.closest("details");if(details)details.open=true;row.focus({preventScroll:true});}}return;}
 if(t.id==="part"){quiz.part=+t.value;quiz.id="";quiz.choice=null;render();Q("#part")?.focus({preventScroll:true});return;}
 if(t.id==="month"){S.month=t.value;render();}
 if(t.id==="minutes"&&FOCUS_OPTIONS.includes(+t.value)){S.minutes=+t.value;save();render();}
 if(t.id==="difficulty"||t.id==="practiceMode"||t.id==="practiceScore"){S[t.id]=t.id==="practiceScore"&&t.value!==""?Math.min(990,Math.max(10,Number(t.value)||10)):t.value;quiz.id="";quiz.choice=null;quiz.audioId="";save();render();Q("#"+t.id)?.focus({preventScroll:true});return;}
 const fields={test:"test",toeic:"toeic",level:"level",taken:"taken",published:"published",fitDate:"fitDate",fitGrade:"fitGrade",deadline:"targetDate"};
 if(fields[t.id]){S[fields[t.id]]=t.value;save();render();}
});
/* PERSONAL_ART_MODULE */
/* FOCUS_SOUND_MODULE */
/* FOCUS_EXTRAS_MODULE */
/* STUDY_GUIDE_MODULE */
async function start(){
 try{
  const [data,identity]=await Promise.all([fetch("/api/content").then(x=>{if(!x.ok)throw Error();return x.json()}),fetch("/api/me").then(x=>x.json()).catch(()=>({}))]);D=data;me=identity;
  if(me.signedIn&&me.sync){const r=await fetch("/api/progress").catch(()=>null);syncNote=r?.ok?"계정에 저장":"계정 기록을 불러올 수 없어요.";if(!r?.ok)me.sync=false;S=fresh(r?.ok?(await r.json()).progress:{});}
  else S=fresh(me.signedIn?{}:demoGet());
  S.minutes=FOCUS_OPTIONS.includes(+S.minutes)?+S.minutes:(+S.minutes>45?45:25);
  vRead();loadFocus();focusRest.restore();render();window.addEventListener("hashchange",()=>{if("speechSynthesis" in window){voiceVersion++;speechSynthesis.cancel();}render(true);});
 }catch{root.innerHTML='<section class="panel seg"><h1>잠시 후 다시 시도해 주세요</h1><p>학습 데이터를 불러오지 못했어요.</p><a class="btn seg" href="/">다시 불러오기</a></section>';}
}
// Paint first, even if browser image storage is unavailable or slow.
start();
personalArt.init().then(()=>{
 if(["learn","vocab","grammar"].includes(section)&&root.querySelector("h1")){render();return;}
 personalArt.paint();
 const panel=root.querySelector(".personal-art");
 if(panel)panel.outerHTML=personalArt.panel();
});
