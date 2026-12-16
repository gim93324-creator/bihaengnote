// Original teaching materials are separate from test-mode questions and answers.
const studyGuide=(()=>{
 const [words,lessons]=/* STUDY_GUIDE_DATA */ [[],[]];
 const key="takeoff-study-guide-v1";
 const bands={foundation:"기초",core:"실전",stretch:"고난도"};
 const wordIds=new Set(words.map(w=>w.id)), lessonIds=new Set(lessons.map(l=>l.id));
 const groups=[...new Set(lessons.map(l=>l.group))];
 let known=new Set(), reviewed=new Set(), wordBank="all", onlyNew=false, wordIndex=0, revealed=false, group=groups[0], lessonIndex=0, selection=null;
 try{
  const save=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(save?.known))known=new Set(save.known.filter(id=>wordIds.has(id)));
  if(Array.isArray(save?.reviewed))reviewed=new Set(save.reviewed.filter(id=>lessonIds.has(id)));
 }catch{}
 function keep(){try{localStorage.setItem(key,JSON.stringify({known:[...known],reviewed:[...reviewed]}));}catch{announce("이 브라우저에는 학습 표시를 저장할 수 없어요.");}}
 const vocabSet=()=>words.filter(w=>(wordBank==="all"||w.band===wordBank)&&(!onlyNew||!known.has(w.id)));
 const grammarSet=()=>lessons.filter(l=>l.group===group);
 const choiceLabel=i=>String.fromCharCode(65+i)+". ";
 const guideBtn=(action,text,extra="")=>'<button type="button" class="btn '+extra+'" data-study-guide="'+action+'">'+text+'</button>';
 const cardFacts=(label,text,english=false)=>'<div><dt>'+label+'</dt><dd'+(english?' lang="en"':'')+'>'+h(text)+'</dd></div>';
 const option=(val,label,selected)=>'<option value="'+h(val)+'"'+(selected?' selected':'')+'>'+h(label)+'</option>';
 function vocab(){
  const filtered=vocabSet(), w=filtered[wordIndex]||filtered[0];
  const top=header("영어 트랙","단어 암기","단어만 외우지 말고, 어떤 말과 함께 쓰이는지 예문으로 익혀요.",learnTabs())+
   '<section class="panel guide-controls"><label class="field">단어 난이도<select id="guide-word-band">'+option("all","전체",wordBank==="all")+Object.entries(bands).map(([k,label])=>option(k,label,wordBank===k)).join("")+'</select></label><label class="guide-check"><input id="guide-word-unknown" type="checkbox"'+(onlyNew?' checked':'')+'> 아직 안 외운 단어만</label><span class="tag">암기 '+known.size+' / '+words.length+'</span></section>';
  if(!w)return top+'<section class="panel"><h2>이 범위는 전부 암기했어요.</h2><p class="small">필터를 풀면 카드 전체를 다시 볼 수 있어요.</p>'+guideBtn("word-all","전체 카드 보기")+'</section>';
  return top+'<section class="panel study-word-card" aria-labelledby="guide-word-heading"><div class="row between"><div class="row"><span class="tag">'+h(w.topic)+'</span><span class="tag">'+h(bands[w.band])+'</span>'+(known.has(w.id)?'<span class="small">암기 표시됨</span>':'')+'</div><span class="small">'+(filtered.indexOf(w)+1)+' / '+filtered.length+'</span></div>'+
   '<p class="small seg">뜻과 같이 쓰는 표현을 먼저 떠올려 봐요.</p><h2 id="guide-word-heading" class="study-word" lang="en" tabindex="-1">'+h(w.word)+'</h2>'+
   '<div class="row seg">'+guideBtn("word-speak","발음 듣기","light")+guideBtn("word-reveal",revealed?"뜻·예문 숨기기":"뜻·예문 보기")+'</div>'+
   (revealed?'<dl class="study-facts">'+cardFacts("뜻 · 품사",w.meaning+" · "+w.pos)+cardFacts("함께 쓰는 말",w.collocation,true)+cardFacts("예문",w.example,true)+cardFacts("예문 뜻",w.translation)+'</dl>':'')+
   '<div class="row seg">'+guideBtn("word-prev","이전","light")+guideBtn("word-next","다음","light")+guideBtn("word-known",known.has(w.id)?"암기 표시 취소":"외웠어요","light")+'</div></section>';
 }
 function grammar(){
  const set=grammarSet(), l=set[lessonIndex]||set[0];
  const top=header("영어 트랙","문법 공부","규칙을 읽고 예문을 비교한 뒤, 바로 아래 빈칸 문제로 확인해요.",learnTabs())+
   '<section class="panel guide-controls"><label class="field">문법 주제<select id="guide-grammar-group">'+groups.map(k=>option(k,k,group===k)).join("")+'</select></label><label class="field">배울 개념<select id="guide-grammar-lesson">'+set.map((x,i)=>option(String(i),x.title,i===lessonIndex)).join("")+'</select></label><span class="tag">맞힌 개념 '+reviewed.size+' / '+lessons.length+'</span></section>';
  if(!l)return top;
  return top+'<section class="panel" aria-labelledby="guide-grammar-heading"><p class="eyebrow">'+h(group)+'</p><h2 id="guide-grammar-heading" tabindex="-1">'+h(l.title)+'</h2><dl class="study-facts">'+
   cardFacts("먼저 볼 것",l.rule)+cardFacts("예문",l.example,true)+cardFacts("예문 뜻",l.meaning)+cardFacts("헷갈리는 함정",l.trap)+'</dl></section>'+
   '<section class="panel"><h2>한 문제로 확인</h2><p class="question seg" lang="en">'+h(l.question)+'</p><div class="stack seg">'+l.choices.map((x,i)=>'<button type="button" lang="en" class="choice '+(selection===null?"":i===l.answer?"correct":i===selection?"wrong":"")+'" data-guide-answer="'+i+'"'+(selection===null?"":" disabled")+'>'+choiceLabel(i)+h(x)+'</button>').join("")+'</div>'+
   (selection===null?"":'<div class="callout seg" id="guide-grammar-feedback" tabindex="-1"><b>'+(selection===l.answer?"정답이에요.":"정답: "+choiceLabel(l.answer)+h(l.choices[l.answer]))+'</b><p>'+h(l.why)+'</p></div>')+
   '<div class="row seg">'+(selection===null?"":guideBtn("grammar-reset","다시 풀기","light"))+guideBtn("grammar-next","다음 개념")+guideBtn("grammar-practice","Part 5 실전 문제","light")+'</div></section>';
 }
 const draw=(focus)=>{render();root.querySelector(focus)?.focus({preventScroll:true});};
 function wordCurrent(){const set=vocabSet();return set[wordIndex]||set[0];}
 root.addEventListener("click",e=>{
  if(!["vocab","grammar"].includes(section))return;
  const b=e.target.closest("button[data-study-guide],button[data-guide-answer]");if(!b||b.disabled)return;
  const action=b.dataset.studyGuide, answer=b.dataset.guideAnswer;
  if(section==="vocab"&&action?.startsWith("word-")){
   const w=wordCurrent(), n=vocabSet().length;
   if(action==="word-speak"){if(w)speak(w.word);return;}
   if(action==="word-reveal"){revealed=!revealed;draw('[data-study-guide="word-reveal"]');return;}
   if(action==="word-all"){wordBank="all";onlyNew=false;wordIndex=0;}
   if(action==="word-known"&&w){if(known.has(w.id))known.delete(w.id);else known.add(w.id);wordIndex=Math.min(wordIndex,Math.max(0,vocabSet().length-1));keep();}
   if(n&&["word-next","word-prev"].includes(action))wordIndex=(wordIndex+(action==="word-next"?1:-1)+n)%n;
   revealed=false;draw("#guide-word-heading");return;
  }
  if(section==="grammar"){
   if(answer!==undefined&&selection===null){
    const l=grammarSet()[lessonIndex], i=Number(answer);
    if(!l||!Number.isInteger(i)||i<0||i>=l.choices.length)return;
    selection=i;if(selection===l.answer){reviewed.add(l.id);keep();}
    draw("#guide-grammar-feedback");return;
   }
   if(action==="grammar-next"){if(++lessonIndex>=grammarSet().length){group=groups[(groups.indexOf(group)+1)%groups.length];lessonIndex=0;}selection=null;draw("#guide-grammar-heading");}
   if(action==="grammar-reset"){selection=null;draw("[data-guide-answer]");}
   if(action==="grammar-practice"){quiz={part:5,mode:"all",id:"",choice:null};setHash("quiz");}
  }
 });
 root.addEventListener("change",e=>{
  const t=e.target;
  if(t.id==="guide-word-band"&&(t.value==="all"||Object.hasOwn(bands,t.value))){wordBank=t.value;wordIndex=0;revealed=false;draw("#guide-word-band");}
  if(t.id==="guide-word-unknown"){onlyNew=t.checked;wordIndex=0;revealed=false;draw("#guide-word-unknown");}
  if(t.id==="guide-grammar-group"&&groups.includes(t.value)){group=t.value;lessonIndex=0;selection=null;draw("#guide-grammar-group");}
  if(t.id==="guide-grammar-lesson"&&grammarSet()[Number(t.value)]){lessonIndex=Number(t.value);selection=null;draw("#guide-grammar-lesson");}
 });
 return {vocab,grammar};
})();
