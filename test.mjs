import test from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import vm from "node:vm";
import {seed} from "./src/data.mjs";
import {careerMaterials,newQuestions} from "./src/materials.mjs";
import worker from "./worker/index.js";
test("exam dates, choices and source invariants",()=>{
 assert.equal(seed.exams.filter(x=>x[1].startsWith("2027-")).length,26);
 assert.equal(new Set(seed.exams.map(e=>e[1].slice(0,7))).size,13);
 for(const e of seed.exams){assert.equal(e.length,7);assert.ok(e[3]<e[4]&&e[4]<e[5]&&e[5]<=e[6]&&e[6]<e[1]&&e[1]<e[2],e.join(","));}
 for(const q of seed.questions){assert.ok(q.choices[q.answer]&&q.why);assert.equal(new Set(q.choices).size,q.choices.length);}
 assert.equal(new Set(seed.questions.map(q=>q.part)).size,7);assert.equal(seed.jobs.length,1);
 assert.equal(newQuestions.length,45);assert.equal(careerMaterials.length,17);
 assert.equal(new Set([...seed.questions,...newQuestions].map(q=>q.id)).size,63);
 for(const q of newQuestions){assert.ok(q.choices[q.answer]&&q.why&&q.band);}
 assert.equal(newQuestions.filter(q=>q.band==="stretch").length,15);
 assert.ok(careerMaterials.every(x=>x.source.startsWith("https://")&&x.rate.includes("미공개")));
});
test("server-side state is account-specific; missing identities and cross-origin writes fail",async()=>{
 const backing=new Map();const env={DB:{prepare(sql){return {bind(k,v){return{first:async()=>backing.get(k)?{value:backing.get(k)}:null,run:async()=>{if(sql.startsWith("DELETE"))backing.delete(k);else backing.set(k,v);}}}}}}};
 const req=(u,method="GET",identity="",json,orig="https://test.example")=>worker.fetch(new Request("https://test.example"+u,{method,headers:{"oai-authenticated-user-id":identity,origin:orig,"x-study-write":"1","content-type":"application/json"},...(json?{body:JSON.stringify(json)}:{})}),env);
 assert.equal((await req("/api/progress")).status,401);
 assert.equal((await req("/api/progress","PUT","a",{exam:"586"},"https://other.example")).status,403);
 assert.equal((await req("/api/progress","PUT","a",{exam:"586",privateData:"discard",theme:"pink",collection:{unlocked:["bunny","other"],skins:["bunny:royal","other:film"],active:"bunny:royal"},practiceScore:725,difficulty:"auto",practiceMode:"test",focusState:{total:2700,remaining:2700,end:0},answers:{pS01:{ok:true,times:1,streak:1,due:100}},villageProgress:{xp:4,village:{coins:20,roomOwned:["flowers","unknown"],roomEquipped:{desk:"flowers"},pet:{bond:5}}}})).status,200);
 const a=await(await req("/api/progress","GET","a")).json(),b=await(await req("/api/progress","GET","b")).json();
 assert.equal(a.progress.exam,"586");assert.equal(a.progress.theme,"pink");assert.equal(a.progress.collection.active,"bunny:royal");assert.equal(a.progress.collection.skins.includes("other:film"),false);assert.equal(a.progress.villageProgress.village.pet,undefined);assert.equal(a.progress.privateData,undefined);assert.equal(a.progress.practiceScore,725);assert.equal(a.progress.answers.pS01.ok,true);assert.equal(a.progress.focusState.total,2700);assert.equal(a.progress.villageProgress.village.roomEquipped.desk,"flowers");assert.equal(a.progress.villageProgress.village.roomOwned.includes("unknown"),false);assert.equal(b.progress,null);
 assert.equal((await req("/api/progress","DELETE","a")).status,200);
 assert.equal((await(await req("/api/progress","GET","a")).json()).progress,null);
});
test("Render-compatible HTTP entry point boots; no self-asserted identity accepted",async()=>{
 const port=21417;
 const child=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:String(port),PUBLIC_ORIGIN:"",DATABASE_URL:""},stdio:["ignore","pipe","pipe"]});
 try{
  await new Promise((resolve,reject)=>{child.once("exit",c=>reject(Error("Exited: "+c)));child.stdout.once("data",resolve);});
  const address="http://127.0.0.1:"+port;
  assert.match(await(await fetch(address)).text(),/테이크오프/);
  assert.equal((await(await fetch(address+"/api/content")).json()).questions.length,63);
  const spoof=await fetch(address+"/api/progress",{headers:{"oai-authenticated-user-id":"non-real"}});
  assert.equal(spoof.status,401);
  assert.equal((await(await fetch(address+"/api/me")).json()).login,false);
 }finally{child.kill();}
});
test("all browser views render and key client behaviors are functional",async()=>{
 const store=new Map(),handlers={};const a={setAttribute(){},focus(){},removeAttribute(){}};
 const root={...a,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(k,fn)=>{const prev=handlers[k];handlers[k]=async e=>{await prev?.(e);await fn(e);};}},live={};
 const el={...a,scrollIntoView(){}};
 const document={...a,documentElement:{dataset:{}},getElementById:(k)=>k==="app"?root:live,querySelector:()=>el,querySelectorAll:()=>[]};
 const location={hash:"#home"};const now=Date.parse("2026-12-11T06:00:00Z"); class Fixed extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const ctx=vm.createContext({URLSearchParams,document,location,window:{addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},fetch:async p=>({ok:true,json:async()=>p==="/api/content"?{...seed,credentials:careerMaterials,questions:[...seed.questions,...newQuestions]}:{}}),setTimeout,clearTimeout,setInterval,clearInterval,Date:Fixed});
 vm.runInContext(await (await worker.fetch(new Request("https://test.example/assets/app.js"),{})).text(),ctx);
 await new Promise(r=>setImmediate(r));
 assert.match(root.innerHTML,/토익 학습 시작/);
 for(const route of ["learn","quiz","calendar","concepts","roadmap","vocab","grammar","focus","village","career","feed","credentials","interview","settings","profile","about"]){
  location.hash="#"+route;vm.runInContext("render()",ctx);assert.match(root.innerHTML,/<h1>/,route);if(route==="settings")assert.match(root.innerHTML,/내 테마 가져오기/);}
 location.hash="#quiz";vm.runInContext("render()",ctx);
 assert.match(root.innerHTML,/ETS 공식 예제 자료/);
 assert.match(root.innerHTML,/href="https:\/\/exam\.toeic\.co\.kr\/content\/common\/realQuestion\.php"/);
 assert.match(root.innerHTML,/YBM 공식 기출 19차 · 무료 영상/);
 await handlers.click({target:{closest:()=>({dataset:{answer:"0"}})}});
 assert.match(root.innerHTML,/정답/);assert.match([...store.values()][0],/"b1"/);
 location.hash="#career";vm.runInContext('S.toeic=650; S.taken="2026-03-01"; S.published="2026-03-12"; S.domestic=true; render()',ctx);assert.match(root.innerHTML,/어학 기준 충족/);
 location.hash="#calendar";vm.runInContext('S.targetDate="2027-01-28";render()',ctx);assert.match(root.innerHTML,/2027.01.16 시험/);
});

test("public build excludes the private character theme and exposes original cover",async()=>{
 const base="https://test.example";
 const a=await(await worker.fetch(new Request(base),{})).text();
 assert.ok(a.includes("테이크오프 스터디"));
 assert.ok(!a.includes("짱구토익"));
 const j=await(await worker.fetch(new Request(base+"/assets/app.js"),{})).text();
 assert.ok(j.includes("캐릭터·스킨 수집관"));assert.ok(!j.includes("흰둥이"));
 const c=await worker.fetch(new Request(base+"/assets/cozy-cover.svg"),{});
 assert.equal(c.status,200);assert.match(c.headers.get("content-type"),/svg/);
});

test("hourly feed accepts official title only; outages keep the last known links",async()=>{
 const {refresh,officialTitle,idsFrom}=await import("./scripts/jeju-monitor.mjs");
 const u="https://jejuair.recruiter.co.kr/career/jobs/123";
 const xml='<urlset><url><loc>'+u+'</loc></url></urlset>';
 assert.deepEqual(idsFrom(xml),["123"]);
 assert.equal(officialTitle('<title>제주항공 채용 | 일반직</title><meta content="객실승무원">'),"");
 const obtained=await refresh({official:[]},{key:"",get:async url=>new Response(url.endsWith("sitemap.xml")?xml:'<title>제주항공 채용 | 신입 객실승무원</title>')});
 assert.equal(obtained.official.length,1);
 assert.equal(obtained.officialStatus,"ok");
 assert.equal(obtained.reviewsStatus,"not_configured");
 const fail=await refresh(obtained,{key:"",get:async()=>new Response("Error",{status:503})});
 assert.equal(fail.officialStatus,"unavailable");
 assert.deepEqual(fail.official,obtained.official);
});

test("offline update download has only public quiz questions and exam dates",async()=>{
 const request=new Request("https://test.example/download/study-update.json");
 const res=await worker.fetch(request,{});
 assert.equal(res.status,200);
 assert.match(res.headers.get("content-disposition"),/^attachment/);
 const p=await res.json();
 assert.deepEqual(Object.keys(p),["schema","questions","exams"]);
 assert.equal(p.schema,"bihaengnote-update-v1");
 assert.ok(p.questions.length>=63);
 assert.equal(new Set(p.questions.map(q=>q.id)).size,p.questions.length);
 assert.ok(p.exams.every(e=>e.length===7&&e.slice(1).every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d))));
});

test("focus favorites restrict the player to YouTube and do not load it on page entry",async()=>{
 const base="https://test.example", page=await worker.fetch(new Request(base),{});
 const p=page.headers.get("content-security-policy");
 assert.match(p,/frame-src https:\/\/www\.youtube-nocookie\.com;/);
 assert.match(p,/connect-src 'self';/);
 assert.doesNotMatch(await page.text(),/www\.youtube-nocookie\.com/);
});

test("study guide has unique original word cards and valid grammar checks",async()=>{
 const {readFile}=await import("node:fs/promises");
 const [words,lessons]=JSON.parse(await readFile("src/study-guide.json","utf8"));
 assert.equal(words.length,148);assert.equal(lessons.length,42);
 assert.equal(new Set(words.map(x=>x.id)).size,words.length);
 assert.equal(words.filter(x=>x.track==="toefl").length,40);
 assert.equal(new Set(words.map(x=>x.word.toLowerCase())).size,words.length);
 assert.ok(words.every(x=>x.example&&x.translation&&x.collocation));
 assert.equal(new Set(lessons.map(x=>x.id)).size,lessons.length);
 assert.ok(lessons.every(x=>x.choices[x.answer]&&x.why&&x.trap&&x.question));
});

test("installable manifest and public icon images are valid and private art is not bundled",async()=>{
 const base="https://test.example";
 const get=path=>worker.fetch(new Request(base+path),{});
 const html=await (await get("/")).text();
 assert.match(html,/rel="manifest" href="\/manifest.webmanifest"/);
 assert.match(html,/rel="apple-touch-icon" href="\/icons\/v1-180.png"/);
 const m=await get("/manifest.webmanifest");
 assert.match(m.headers.get("content-type"),/^application\/manifest\+json/);
 const manifest=await m.json();
 assert.equal(manifest.display,"standalone");assert.equal(manifest.start_url,"/");
 assert.deepEqual(manifest.icons.map(x=>x.sizes),["192x192","512x512"]);
 for(const size of [180,192,512]){
  const res=await get("/icons/v1-"+size+".png");
  assert.equal(res.headers.get("content-type"),"image/png");
  const bytes=Buffer.from(await res.arrayBuffer());
  assert.equal(bytes.subarray(1,4).toString(),"PNG");
  assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
 }
 assert.equal((await get("/icons/shinchan.png")).status,404);
});

test("900+ public TOEIC headwords paginate, preserve initial cards, and have Korean meanings",async()=>{
 const base="https://test.example";
 const get=async path=>await worker.fetch(new Request(base+path),{});
 const first=await(await get("/api/word-bank?track=toeic")).json();
 assert.ok(first.total>=900);assert.equal(first.items.length,10);assert.equal(first.items[0].id,"v01");
 const page=await(await get("/api/word-bank?track=toeic&from=108&limit=500")).json();
 assert.equal(page.items.length,20);assert.equal(page.next,128);
 assert.ok(page.items.every(w=>w.id.startsWith("tsl-")&&/[가-힣]/.test(w.meaning)&&w.pos));
 const toefl=await(await get("/api/word-bank?track=toefl")).json();
 assert.equal(toefl.total,40);assert.ok(toefl.items.every(w=>w.track==="toefl"));
 const result=await(await get("/api/word-bank?track=toeic&q=quarterly")).json();
 assert.ok(result.items.some(w=>w.word==="quarterly"&&w.gloss==="once every three months"));
 const license=await(await get("/vocabulary-license")).text();
 assert.match(license,/Browne/);assert.match(license,/CC BY-SA 4.0/);
 const packed=await(await get("/download/toeic-service-deck.json")).json();
 assert.equal(new Set(packed.rows.map(w=>w[2])).size,packed.rows.length);
 assert.ok(packed.rows.every(w=>/[가-힣]/.test(w[4])&&w[3]));
 const code=await(await get("/assets/app.js")).text();assert.doesNotMatch(code,/tsl-quarterly/);
});
