const common={"x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin","permissions-policy":"camera=(), geolocation=()","content-security-policy":"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'self'"};
function reply(body, type="application/json", status=200, cache="no-store"){return new Response(type==="application/json"?JSON.stringify(body):body,{status,headers:{...common,"content-type":type+"; charset=utf-8","cache-control":cache}});}
function content(env){
 const active={...seed,credentials:careerMaterials,jejuFeed,questions:[...newQuestions,...seed.questions]};
 try {
  const d=JSON.parse(env.STUDY_EXTRA||"{}");
  if(typeof d.note==="string")active.note=d.note.slice(0,500);
  if(/^\d{4}-\d{2}-\d{2}$/.test(d.checked||""))active.checked=d.checked;
  if(Array.isArray(d.questions)){
   const items=d.questions.filter(q=>q&&/^u\d{8}-\d{1,3}$/.test(q.id)&&Number.isInteger(q.part)&&q.part>=1&&q.part<=7&&typeof q.prompt==="string"&&q.prompt.length<=600&&Array.isArray(q.choices)&&q.choices.length>=3&&q.choices.length<=4&&q.choices.every(a=>typeof a==="string"&&a.length<=250)&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length&&typeof q.why==="string"&&q.why.length<=450&&(!q.text||typeof q.text==="string")&&(!q.audio||typeof q.audio==="string"));
   active.questions=[...newQuestions,...seed.questions,...new Map(items.slice(0,150).map(q=>[q.id,q])).values()];
  }
  if(Array.isArray(d.prompts))active.prompts=[...new Set([...seed.prompts,...d.prompts.filter(x=>typeof x==="string"&&x.length>=10&&x.length<230).slice(0,100)])];
  if(Array.isArray(d.topics)){
   const valid=d.topics.filter(x=>Array.isArray(x)&&x.length===5&&Number.isInteger(x[0])&&x[0]>=1&&x[0]<=7&&x.slice(1).every(z=>typeof z==="string"&&z.length>0&&z.length<=350));
   active.topics=[...new Map([...seed.topics,...valid].map(a=>[a[0],a])).values()].sort((a,b)=>a[0]-b[0]);
  }
  if(Array.isArray(d.jobs)){
   const valid=d.jobs.filter(x=>x&&/^[a-z]{1,25}$/.test(x.id)&&["지난 공고","모집 공고","상시 직무안내"].includes(x.kind)&&[x.name,x.mark,x.region,x.title,x.tip,x.route,x.extra].every(z=>typeof z==="string"&&z.length<=400)&&/^https:\/\//.test(x.url)&&(!x.deadline||!isNaN(Date.parse(x.deadline)))&&Array.isArray(x.criteria)&&x.criteria.length>0&&x.criteria.length<=12&&x.criteria.every(z=>Array.isArray(z)&&z.length===2&&/^[a-z0-9-]{1,18}$/.test(z[0])&&typeof z[1]==="string"&&z[1].length<=240)&&(!x.language||(Number.isInteger(x.language.toeic)&&x.language.toeic>=10&&x.language.toeic<=990&&["IM","IM1","IM2","IM3","IH","AL","AM","AH"].includes(x.language.ts)&&["IM","IM1","IM2","IM3","IH","AL","AM","AH"].includes(x.language.opic)&&/^\d{4}-\d{2}-\d{2}$/.test(x.language.from||""))));
   active.jobs=[...new Map([...seed.jobs,...valid.slice(0,50)].map(j=>[j.id,j])).values()];
  }
  active.jobs=active.jobs.map(j=>j.kind==="모집 공고"&&j.deadline&&Date.now()>Date.parse(j.deadline)?{...j,kind:"지난 공고"}:j);
  if(Array.isArray(d.exams)){
   const valid=d.exams.filter(x=>Array.isArray(x)&&x.length===7&&/^\d{1,4}$/.test(x[0])&&x.slice(1).every(z=>typeof z==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(z)&&!isNaN(Date.parse(z))));
   active.exams=[...new Map([...seed.exams,...valid].map(a=>[a[0],a])).values()].sort((a,b)=>a[1].localeCompare(b[1]));
  }
 }catch{}
 active.jobs=seed.jobs.filter(j=>j.id==="jeju");
 return active;
}
const roomSlots={sky:["rain","dawn","forest","starlight"],light:["warm","fairy","fireflies","moonbeam"],desk:["mug","flowers","plant","cake"],window:["none","stars","lantern","rainbow"]};
const roomIds=Object.values(roomSlots).flat();
const fi=(n,cap,def=0)=>Number.isFinite(n)?Math.max(0,Math.min(cap,Math.floor(n))):def;
function safeVillage(x){
 if(!x||typeof x!=="object")return null;
 const v=x.village||{};
 const ownedR=[...new Set(["rain","warm","mug","none",...(Array.isArray(v.roomOwned)?v.roomOwned.filter(k=>roomIds.includes(k)):[])])];
 const equipped=Object.fromEntries(Object.entries(roomSlots).map(([k,options])=>[k,options.includes(v.roomEquipped?.[k])&&ownedR.includes(v.roomEquipped[k])?v.roomEquipped[k]:options[0]]));
 return {xp:fi(x.xp,999999),village:{coins:fi(v.coins,999999,30),coinsEarned:fi(v.coinsEarned,999999,30),roomOwned:ownedR,roomEquipped:equipped,version:2}};
}
function clean(x){
 if(!x||typeof x!=="object")throw Error("Invalid state");
 const o={}; const date=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))?s:"";
 o.practiceScore=x.practiceScore!==""&&x.practiceScore!=null&&Number.isInteger(+x.practiceScore)&&+x.practiceScore>=10&&+x.practiceScore<=990?+x.practiceScore:"";
 o.difficulty=["auto","all","foundation","core","stretch"].includes(x.difficulty)?x.difficulty:"auto";
 o.practiceMode=x.practiceMode==="test"?"test":"learn";
 const f=x.focusState;if(f&&[900,1500,2400,2700].includes(f.total))o.focusState={total:f.total,remaining:fi(f.remaining,f.total),end:fi(f.end,Date.now()+2700000)};
 o.villageProgress=safeVillage(x.villageProgress);
 o.exam=typeof x.exam==="string"&&/^\d{1,4}$/.test(x.exam)?x.exam:"";
 o.job=typeof x.job==="string"&&/^[a-z]{1,25}$/.test(x.job)?x.job:"";
 o.targetDate=date(x.targetDate);o.taken=date(x.taken);o.published=date(x.published);o.fitDate=date(x.fitDate);
 o.fitGrade=/^[1-6]$/.test(x.fitGrade||"")?String(x.fitGrade):"";
 o.theme=x.theme==="pink"?"pink":"cozy";
 const family=["cat","bunny","bear","frog","cloud","dino"], skin=["classic","royal","film","flight","forest","rain"];
 const a=x.collection||{}, unlocked=[...new Set(["cat",...(Array.isArray(a.unlocked)?a.unlocked.filter(id=>family.includes(id)):[])])];
 const owned=[...new Set([...unlocked.map(id=>id+":classic"),...(Array.isArray(a.skins)?a.skins.filter(id=>typeof id==="string"&&id.split(":").length===2&&unlocked.includes(id.split(":")[0])&&skin.includes(id.split(":")[1])):[])])];
 o.collection={unlocked,skins:owned,active:owned.includes(a.active)?a.active:"cat:classic"};
 
 o.minutes=[15,25,40,45].includes(Number(x.minutes))?Number(x.minutes):25;
 o.toeic=x.toeic!==""&&x.toeic!=null&&Number.isInteger(+x.toeic)&&+x.toeic>=10&&+x.toeic<=990?+x.toeic:"";
 o.test=["toeic","ts","opic"].includes(x.test)?x.test:"toeic";
 o.level=["IL","IM","IM1","IM2","IM3","IH","AL","AM","AH"].includes(x.level)?x.level:"";
 o.domestic=x.domestic===true;
 o.checks=Object.fromEntries(Object.entries(x.checks||{}).filter(([k,v])=>/^[a-z0-9:-]{1,45}$/.test(k)&&v===true).slice(0,120));
 o.answers=Object.fromEntries(Object.entries(x.answers||{}).filter(([k,v])=>/^(?:b\d{1,4}|p[FCS]\d{2,3}|u\d{8}-\d{1,3})$/.test(k)&&v&&typeof v.ok==="boolean"&&Number.isInteger(v.times)&&v.times>=1&&v.times<=9999&&Number.isInteger(v.streak)&&v.streak>=0&&v.streak<=9999&&Number.isSafeInteger(v.due)&&v.due>=0&&v.due<5000000000000).slice(0,500).map(([k,v])=>[k,{ok:v.ok,times:v.times,streak:v.streak,due:v.due}]));
 return o;
}
const worker={async fetch(request,env){
 const u=new URL(request.url);
 const signed=request.headers.get("oai-authenticated-user-id")||"";
 if(u.pathname==="/api/health")return reply({ok:true,storage:!!env.DB});
 if(u.pathname==="/api/word-bank"&&request.method==="GET")return reply(serveWordBank(u));
 if(u.pathname==="/vocabulary-license"&&request.method==="GET")return reply(wordBankAttribution,"text/html",200,"public,max-age=300");
 if(u.pathname==="/download/toeic-service-deck.json"&&request.method==="GET"){
  const header=["id","tslRank","word","partOfSpeech","koreanMeaning","englishGloss","koreanSource"];
  return new Response(JSON.stringify({license:"https://creativecommons.org/licenses/by-sa/4.0/",attribution:"Charles Browne and Brent Culligan, TOEIC Service List 1.2; selected Korean translations adapted from English Wiktionary contributors via Kaikki/Wiktextract and koreader-dicts; some Korean meanings written for Bihaengnote.",source:"https://www.newgeneralservicelist.com/toeic-service-list",dictionary:"https://danielgregorini.github.io/koreader-dicts/en/en-ko/",sourceAndChanges:u.origin+"/vocabulary-license",columns:header,rows:tslWordRows}),{headers:{...common,"content-type":"application/json; charset=utf-8","content-disposition":'attachment; filename="bihaengnote-toeic-service-deck.json"',"cache-control":"public,max-age=300"}});
 }
 if(u.pathname==="/api/content"&&request.method==="GET")return reply(content(env));
 if(u.pathname==="/download/study-update.json"&&(request.method==="GET"||request.method==="HEAD")){
  const {questions,exams}=content(env);
  const pack={schema:"bihaengnote-update-v1",questions,exams};
  return new Response(request.method==="HEAD"?null:JSON.stringify(pack),{headers:{...common,"content-type":"application/json; charset=utf-8","content-disposition":'attachment; filename="bihaengnote-study-update.json"',"cache-control":"no-store"}});
 }
 if(u.pathname==="/api/me"&&request.method==="GET")return reply({signedIn:!!signed,sync:!!env.DB});
 if(u.pathname==="/api/progress"){
  if(!signed)return reply({error:"로그인이 필요합니다."},"application/json",401);
  if(!env.DB)return reply({error:"공용 저장소 연결 대기"},"application/json",503);
  try {
   if(request.method==="GET"){
     const r=await env.DB.prepare("SELECT value FROM study_progress WHERE user_id=?").bind(signed).first();
     return reply({progress:r?JSON.parse(r.value):null});
   }
   if(!["PUT","DELETE"].includes(request.method))return reply({error:"허용되지 않는 요청"},"application/json",405);
   if(request.headers.get("origin")!==u.origin||request.headers.get("x-study-write")!=="1")return reply({error:"같은 사이트에서만 변경할 수 있습니다."},"application/json",403);
   if(request.method==="DELETE"){await env.DB.prepare("DELETE FROM study_progress WHERE user_id=?").bind(signed).run();return reply({ok:true});}
   if(!/^application\/json\b/.test(request.headers.get("content-type")||"")||Number(request.headers.get("content-length"))>64000)return reply({error:"잘못된 요청"},"application/json",400);
   const incoming=await request.text();
   if(incoming.length>64000)return reply({error:"기록이 너무 큽니다."},"application/json",413);
   let value;try{value=JSON.stringify(clean(JSON.parse(incoming)));}catch{return reply({error:"기록 형식이 올바르지 않습니다."},"application/json",400);}
   await env.DB.prepare("INSERT INTO study_progress (user_id,value) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET value=excluded.value, updated_at=CURRENT_TIMESTAMP").bind(signed,value).run();
   return reply({ok:true});
  }catch{return reply({error:"기록 저장소에 연결하지 못했습니다."},"application/json",503);}
 }
 if(request.method!=="GET"&&request.method!=="HEAD")return reply({error:"허용되지 않는 요청"},"application/json",405);
 if(u.pathname==="/")return reply(html,"text/html",200,"public,max-age=60");
 if(u.pathname==="/assets/app.js")return reply(app,"text/javascript",200,"public,max-age=60");
 if(u.pathname==="/assets/style.css")return reply(css,"text/css",200,"public,max-age=60");
 if(u.pathname==="/assets/palace.svg")return reply(palace,"image/svg+xml",200,"public,max-age=3600");
 if(u.pathname==="/assets/cozy-cover.svg")return reply(cover,"image/svg+xml",200,"public,max-age=3600");
 if(u.pathname==="/manifest.webmanifest")return reply(manifest,"application/manifest+json",200,"public,max-age=300");
 const pwaIcon=u.pathname.match(/^\/icons\/v1-(180|192|512)\.png$/);
 if(pwaIcon){const bytes=Uint8Array.from(atob(pwaIcons[pwaIcon[1]]),c=>c.charCodeAt(0));return new Response(request.method==="HEAD"?null:bytes,{headers:{...common,"content-type":"image/png","cache-control":"public,max-age=31536000,immutable"}});}
 if(u.pathname==="/favicon.svg")return reply(icon,"image/svg+xml",200,"public,max-age=3600");
 return reply({error:"찾을 수 없는 화면입니다."},"application/json",404);
}};
export default worker;
