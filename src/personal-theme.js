// Personal artwork is separate from study/account state. No network transport.
const personalArt=(()=>{
 const accept="image/png,image/jpeg,image/webp", maxFile=15*1024*1024;
 const labels={background:"배경",character:"캐릭터"};
 const valid=value=>typeof value==="string"&&/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value);
 let db, saved={}, draft={}, busy=false, message="", available=false;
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
   const value=await new Promise((resolve,reject)=>{
    const req=db.transaction("themes").objectStore("themes").get("home");
    req.onsuccess=()=>resolve(req.result||{});
    req.onerror=()=>reject(req.error);
   });
   for(const key of Object.keys(labels))if(valid(value[key]))saved[key]=value[key];
   saved.active=value.active!==false;
   available=true;
  }catch{available=false;message="이 브라우저에서는 사진을 저장할 수 없어요.";}
 }
 const value=key=>key in draft?draft[key]:saved[key];
 const img=(url,cls)=>valid(url)?'<img class="'+cls+'" alt="" src="'+url+'">':"";
 function panel(){
  const cards=Object.entries(labels).map(([key,label])=>'<div class="art-slot"><h3>'+label+'</h3><div class="art-preview art-preview-'+key+'">'+(img(value(key),"art-thumb")||'<span class="small">기본 '+label+'</span>')+'</div>'+
   '<label class="art-file"><span>'+label+' 사진 선택</span><input type="file" accept="'+accept+'" data-art-pick="'+key+'" aria-label="'+label+' 사진 선택"'+(!available||busy?' disabled':'')+'></label>'+
   '<button type="button" class="btn compact light" data-art-remove="'+key+'"'+(!available||busy||!value(key)?' disabled':'')+'>기본 '+label+' 사용</button></div>').join("");
  const dirty=Object.keys(draft).length>0, active=saved.active!==false, hasArt=!!(saved.background||saved.character);
  return '<section class="panel personal-art"><h2>내 테마 가져오기</h2><p class="small">홈의 배경과 캐릭터를 따로 꾸며요. 사진은 서버에 보내지 않고 이 브라우저에만 저장해요.</p><div class="art-grid">'+cards+'</div><p class="small">JPG · PNG · WebP, 파일당 최대 15MB. 다른 기기에는 따로 설정해야 해요.</p><div class="row">'+
   '<button type="button" class="btn" data-art-action="apply"'+(!available||busy||!dirty?' disabled':'')+'>홈에 적용</button>'+
   (dirty?'<button type="button" class="btn light" data-art-action="cancel"'+(busy?' disabled':'')+'>선택 취소</button>':'')+
   (hasArt?'<button type="button" class="btn light" data-art-action="toggle"'+(!available||busy||dirty?' disabled':'')+'>'+(active?'기본 테마로 보기':'내 테마 다시 켜기')+'</button>':'')+
   '<a class="btn light" href="#home">홈 보기</a></div><p class="small art-status" role="status">'+h(message)+'</p></section>';
 }
 function paint(){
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
  const scale=Math.min(1,(key==="character"?700:1600)/Math.max(w,height));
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
 async function persist(next){
  await new Promise((resolve,reject)=>{
   const tx=db.transaction("themes","readwrite");
   tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);
   tx.objectStore("themes").put(next,"home");
  });
  saved=next;
 }
 root.addEventListener("change",async event=>{
  const key=event.target.dataset.artPick, file=event.target.files?.[0];
  if(!Object.hasOwn(labels,key)||!file||!available||busy)return;
  busy=true;message="사진을 준비하고 있어요.";refresh();
  try{draft[key]=await raster(file,key);message="미리보기를 확인한 뒤 ‘홈에 적용’을 눌러요.";}
  catch(error){message=error.message||"사진을 열 수 없어요.";}
  finally{busy=false;refresh();}
 });
 root.addEventListener("click",async event=>{
  const button=event.target.closest("button[data-art-action],button[data-art-remove]");
  if(!button||!available||busy)return;
  const {artRemove:key,artAction:action}=button.dataset;
  if(Object.hasOwn(labels,key)){draft[key]=null;message="‘홈에 적용’을 누르면 기본 이미지로 돌아가요.";refresh();return;}
  if(action==="cancel"){draft={};message="선택을 취소했어요.";refresh();return;}
  if(action!=="apply"&&action!=="toggle")return;
  busy=true;refresh();
  try{
   if(action==="toggle"){
    await persist({...saved,active:saved.active===false});
    message=saved.active?"내 테마를 다시 켰어요.":"기본 테마로 바꿨어요. 내 사진은 그대로 보관돼요.";
   }else{
    await persist({...saved,...draft,active:true});
    draft={};message="이 브라우저에 저장했어요.";
   }
   paint();
  }catch{message="사진을 저장하지 못했어요. 기존 테마는 그대로예요.";}
  finally{busy=false;refresh();}
 });
 return {init,panel,paint};
})();
