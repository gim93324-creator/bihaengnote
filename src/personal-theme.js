// Personal artwork is separate from study/account state. No network transport.
const personalArt=(()=>{
 const accept="image/png,image/jpeg,image/webp", maxFile=15*1024*1024;
 const labels={background:"홈 배경",character:"캐릭터",focus:"공부방 배경"};
 const scenes={welcome:"학습관",word:"단어판",review:"복습",grammar:"문법",success:"학습 완료",career:"승무원 준비",focusBuddy:"공부방 친구"};
 const slots={...labels,...scenes};
 const valid=value=>typeof value==="string"&&/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value);
 let db,busy=false,available=false;
 const themes={cozy:{saved:{},draft:{},message:""},pink:{saved:{},draft:{},message:""}};
 const theme=()=>S.theme==="pink"?"pink":"cozy";
 function restore(value){
  const out={active:value?.active!==false};
  for(const key of Object.keys(slots))if(valid(value?.[key]))out[key]=value[key];
  return out;
 }
 function open(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open("takeoff-personal-art",1);
   req.onupgradeneeded=()=>req.result.createObjectStore("themes");
   req.onsuccess=()=>resolve(req.result);
   req.onerror=req.onblocked=()=>reject(Error("local storage unavailable"));
  });
 }
 async function init(){
  try{
   db=await open();
   db.onversionchange=()=>{db.close();available=false;};
   const read=key=>new Promise((resolve,reject)=>{
    const req=db.transaction("themes").objectStore("themes").get(key);
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
   });
   const [legacy,cozy,pink]=await Promise.all([read("home"),read("home-cozy"),read("home-pink")]);
   // Existing photos still appear in both themes until each is customized.
   themes.cozy.saved=restore(cozy??legacy);
   themes.pink.saved=restore(pink??legacy);
   available=true;
  }catch{
   available=false;
   for(const state of Object.values(themes))state.message="이 브라우저에서는 사진을 저장할 수 없어요.";
  }
 }
 const img=(url,cls)=>valid(url)?'<img class="'+cls+'" alt="" src="'+url+'">':"";
 function scene(key,cls=""){
  const saved=themes[theme()].saved;
  return saved.active===false||!Object.hasOwn(scenes,key)?"":img(saved[key],"personal-scene "+cls);
 }
 function panel(){
  const current=theme(),{saved,draft,message}=themes[current];
  const value=key=>key in draft?draft[key]:saved[key];
  const label=current==="pink"?"핑크공주":"포근한 밤";
  const cards=Object.entries(labels).map(([key,label])=>'<div class="art-slot"><h3>'+label+'</h3><div class="art-preview art-preview-'+key+'">'+(img(value(key),"art-thumb")||'<span class="small">기본 '+label+'</span>')+'</div>'+
   '<label class="art-file"><span>'+label+' 사진 선택</span><input type="file" accept="'+accept+'" data-art-pick="'+key+'" aria-label="'+label+' 사진 선택"'+(!available||busy?' disabled':'')+'></label>'+
   '<button type="button" class="btn compact light" data-art-remove="'+key+'"'+(!available||busy||!value(key)?' disabled':'')+'>기본 '+label+' 사용</button></div>').join("");
  const sceneCards=Object.entries(scenes).filter(([key])=>value(key)).map(([key,label])=>'<figure>'+img(value(key),"personal-scene-thumb")+'<figcaption>'+label+'</figcaption></figure>').join("");
  const scenePreview=sceneCards?'<details class="personal-scene-preview"><summary>화면별 캐릭터 미리보기</summary><div>'+sceneCards+'</div></details>':"";
  const dirty=Object.keys(draft).length>0, active=saved.active!==false, hasArt=Object.keys(slots).some(key=>!!saved[key]);
  return '<section class="panel personal-art"><h2>내 테마 가져오기</h2><p class="small"> <b>'+label+'에 적용할 사진</b>을 고르세요. 포근한 밤과 핑크공주의 사진은 따로 저장돼요. 사진은 서버에 보내지 않아요.</p><div class="art-grid">'+cards+'</div>'+scenePreview+'<label class="art-file art-pack"><span>테마 파일 가져오기 (.json)</span><input type="file" accept=".json,application/json" id="theme-pack"'+(!available||busy?' disabled':'')+'></label><p class="small">JPG · PNG · WebP, 사진은 파일당 최대 15MB, 테마 JSON은 최대 3MB. 다른 기기에는 따로 설정해야 해요.</p><div class="row">'+
   '<button type="button" class="btn" data-art-action="apply"'+(!available||busy||!dirty?' disabled':'')+'>테마 적용</button>'+
   (dirty?'<button type="button" class="btn light" data-art-action="cancel"'+(busy?' disabled':'')+'>선택 취소</button>':'')+
   (hasArt?'<button type="button" class="btn light" data-art-action="toggle"'+(!available||busy||dirty?' disabled':'')+'>'+(active?'기본 테마로 보기':'내 테마 다시 켜기')+'</button>':'')+
   '<a class="btn light" href="#home">홈 보기</a></div><p class="small art-status" role="status">'+h(message)+'</p></section>';
 }
 function paint(){
  const state=themes[theme()],{saved}=state;
  for(const focus of root.querySelectorAll(".focus-art")){
   focus.querySelector(".personal-focus-art")?.remove();
   const custom=saved.active!==false&&!!saved.focus;
   focus.classList.toggle("has-personal-focus",custom);
   if(custom)focus.insertAdjacentHTML("afterbegin",img(saved.focus,"personal-focus-art"));
  }
  root.querySelectorAll(".personal-scene-dynamic").forEach(el=>el.remove());
  const attach=(selector,key)=>root.querySelector(selector)?.insertAdjacentHTML("beforeend",scene(key,"personal-scene-dynamic personal-scene-"+key));
  if(section==="focus")attach(".focus-stage-widget","focusBuddy");
  if(section==="career")attach(".jeju-status .callout","career");
  if(section==="calendar")attach(".heading .lead","welcome");
  if(section==="quiz"&&root.querySelector("#feedback"))attach("#feedback",root.querySelector(".choice.wrong")?"review":"success");
  const hero=root.querySelector(".hero.launch");
  if(!hero)return;
  hero.querySelectorAll(".personal-backdrop,.personal-character").forEach(el=>el.remove());
  hero.classList.toggle("has-personal-background",saved.active!==false&&!!saved.background);
  hero.classList.toggle("has-personal-character",saved.active!==false&&!!saved.character);
  if(saved.active===false)return;
  hero.insertAdjacentHTML("afterbegin",img(saved.background,"personal-backdrop")+img(saved.character,"personal-character"));
 }
 function refresh(){
  const node=root.querySelector(".personal-art");
  const selected=node&&node.contains(document.activeElement)?document.activeElement:null;
  const previous=selected?Object.entries(selected.dataset).find(([k])=>k.startsWith("art")):null;
  if(node){
   node.outerHTML=panel();
   if(previous){
    const [k,v]=previous, name=k.replace(/[A-Z]/g,x=>"-"+x.toLowerCase());
    (root.querySelector('.personal-art [data-'+name+'="'+v+'"]:not([disabled])')||root.querySelector('.personal-art a'))?.focus({preventScroll:true});
   }
  }
 }
 async function raster(file,key){
  if(!file||file.size>maxFile)throw Error("15MB 이하의 사진을 골라줘요.");
  if(!accept.split(",").includes(file.type))throw Error("JPG, PNG, WebP 사진을 골라줘요.");
  // Check the signature before decoding; never display or store the original file.
  const b=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const jpg=b[0]===255&&b[1]===216&&b[2]===255;
  const png=[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n);
  const webp=String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP";
  if(!(jpg||png||webp))throw Error("지원하는 사진 파일이 아니에요.");
  const url=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=reader.onabort=()=>reject(Error("사진을 열 수 없어요."));
   reader.readAsDataURL(file);
  });
  const picture=new Image();
  await new Promise((resolve,reject)=>{picture.onload=resolve;picture.onerror=()=>reject(Error("사진을 열 수 없어요."));picture.src=url;});
  const w=picture.naturalWidth, height=picture.naturalHeight;
  if(!w||!height||w*height>60000000)throw Error("해상도가 너무 높아요. 작은 사진으로 다시 골라줘요.");
  const scale=Math.min(1,(Object.hasOwn(scenes,key)?480:key==="character"?700:1600)/Math.max(w,height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(height*scale));
  const ctx=canvas.getContext("2d");
  const isBackground=key==="background";
  if(isBackground){ctx.fillStyle="#fff0f6";ctx.fillRect(0,0,canvas.width,canvas.height);}
  ctx.drawImage(picture,0,0,canvas.width,canvas.height);
  const result=canvas.toDataURL(isBackground?"image/jpeg":"image/png",.9);
  if(!valid(result))throw Error("사진을 처리할 수 없어요.");
  return result;
 }
 async function persist(current,next){
  await new Promise((resolve,reject)=>{
   const tx=db.transaction("themes","readwrite");
   tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);
   tx.objectStore("themes").put(next,"home-"+current);
  });
  themes[current].saved=next;
 }
 root.addEventListener("change",async event=>{
  const key=event.target.dataset.artPick, file=event.target.files?.[0];
  if(event.target.id==="theme-pack"){
   if(!file||!available||busy)return;
   busy=true;refresh();
   try{
    if(file.size>3000000)throw Error("3MB 이하의 테마 파일을 골라줘요.");
    const pack=JSON.parse(await file.text());
    if(pack?.schema!=="bihaengnote-theme-v1"||!Object.hasOwn(themes,pack.theme)||!pack.images||!pack.images.background)throw Error("비행노트 테마 파일이 아니에요.");
    const selected={};
    for(const key of Object.keys(slots)){
     if(!Object.hasOwn(pack.images,key))continue;
     const value=pack.images[key];
     if(value===null){selected[key]=null;continue;}
     if(typeof value!=="string")throw Error("테마 이미지 형식이 달라요.");
     const parts=value.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
     if(!parts)throw Error("테마 이미지 형식이 달라요.");
     const bytes=Uint8Array.from(atob(parts[2]),x=>x.charCodeAt(0));
     selected[key]=await raster(new File([bytes],"theme-image",{type:parts[1]}),key);
    }
    const state=themes[pack.theme];
    state.draft=selected;
    state.message="미리보기를 확인한 뒤 ‘테마 적용’을 눌러요.";
    switchTheme(pack.theme);
   }catch(error){themes[theme()].message=error instanceof SyntaxError?"올바른 테마 JSON 파일을 골라줘요.":error.message;}
   finally{busy=false;refresh();}
   return;
  }
  if(!Object.hasOwn(labels,key)||!file||!available||busy)return;
  const state=themes[theme()];
  busy=true;state.message="사진을 준비하고 있어요.";refresh();
  try{state.draft[key]=await raster(file,key);state.message="미리보기를 확인한 뒤 ‘테마 적용’을 눌러요.";}
  catch(error){state.message=error.message||"사진을 열 수 없어요.";}
  finally{busy=false;refresh();}
 });
 root.addEventListener("click",async event=>{
  const button=event.target.closest("button[data-art-action],button[data-art-remove]");
  if(!button||!available||busy)return;
  const current=theme(),state=themes[current],{draft,saved}=state;
  const {artRemove:key,artAction:action}=button.dataset;
  if(Object.hasOwn(labels,key)){draft[key]=null;state.message="‘테마 적용’을 누르면 기본 이미지로 돌아가요.";refresh();return;}
  if(action==="cancel"){state.draft={};state.message="선택을 취소했어요.";refresh();return;}
  if(action!=="apply"&&action!=="toggle")return;
  busy=true;refresh();
  try{
   if(action==="toggle"){
    await persist(current,{...saved,active:saved.active===false});
    state.message=state.saved.active?"내 테마를 다시 켰어요.":"이 테마의 기본 이미지로 바꿨어요. 내 사진은 그대로 보관돼요.";
   }else{
    await persist(current,{...saved,...draft,active:true});
    state.draft={};state.message="이 브라우저에 저장했어요.";
   }
   paint();
  }catch{state.message="사진을 저장하지 못했어요. 기존 테마는 그대로예요.";}
  finally{busy=false;refresh();}
 });
 return {init,panel,paint,scene};
})();
