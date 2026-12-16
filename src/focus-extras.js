// The break is separate from focus time, coins, and synced study progress.
const focusRest=(()=>{
 const key="takeoff-focus-rest-v1", seconds=300;
 let end=0, finished=false, ticker=0;
 function saveRest(){try{if(end||finished)localStorage.setItem(key,JSON.stringify({end,finished}));else localStorage.removeItem(key);}catch{}}
 function remaining(){return end?Math.max(0,Math.ceil((end-Date.now())/1000)):0;}
 function finish(speak){
  clearInterval(ticker);end=0;finished=true;saveRest();
  if(speak){if(section==="focus")render();announce("5분 휴식이 끝났어요.");}
 }
 function tick(){
  const left=remaining();
  if(!left){finish(true);return;}
  document.querySelectorAll("[data-rest-clock]").forEach(node=>node.textContent=focusText(left));
  const meter=root.querySelector("[data-rest-meter]");if(meter)meter.value=seconds-left;
 }
 function restore(){
  try{
   const p=JSON.parse(localStorage.getItem(key));if(!p)return;
   if(Number.isFinite(p.end)&&p.end>0&&p.end<=Date.now()+seconds*1000){
    end=p.end;if(remaining())ticker=setInterval(tick,250);else finish(false);
   }else finished=p.finished===true;
  }catch{}
 }
 function begin(){
  if(end||focusTimer.end||focusTimer.remaining!==0)return;
  finished=false;end=Date.now()+seconds*1000;focusImmersive=true;
  saveRest();clearInterval(ticker);ticker=setInterval(tick,250);render();
 }
 function leave(){
  clearInterval(ticker);end=0;finished=false;saveRest();focusImmersive=false;render();
  root.querySelector("[data-focus-toggle]")?.focus({preventScroll:true});
 }
 function stage(){
  const left=remaining();
  return '<p class="focus-stage-phase">'+(finished?"휴식 완료":"잠깐 쉬어 가기")+'</p>'+
   '<div class="focus-stage-clock" role="timer" aria-label="남은 휴식 시간" data-rest-clock>'+focusText(left)+'</div>'+
   '<progress class="focus-stage-meter" data-rest-meter aria-label="휴식 진행률" max="300" value="'+(seconds-left)+'"></progress>'+
   '<div class="focus-stage-actions"><button type="button" class="focus-stage-btn" data-rest-leave>'+(finished?"공부방으로":"휴식 건너뛰기")+'</button></div>'+
   '<p class="focus-rest-note">'+(finished?"준비됐을 때 다음 집중을 시작해요.":"화면에서 눈을 떼고 어깨를 가볍게 풀어봐요.")+'</p>';
 }
 function button(){
  return '<button type="button" class="btn" data-rest-open>'+(finished?"휴식 완료 보기":'휴식 화면 열기 · <span data-rest-clock>'+focusText(remaining())+'</span>')+'</button>';
 }
 root.addEventListener("click",e=>{
  const b=e.target.closest("button[data-rest-start],button[data-rest-open],button[data-rest-leave]");
  if(!b||section!=="focus")return;
  if(b.hasAttribute("data-rest-start"))begin();
  else if(b.hasAttribute("data-rest-leave"))leave();
  else if(end||finished){focusImmersive=true;render();}
 });
 return {restore,stage,button,active:()=>!!end||finished};
})();

// Save only YouTube video IDs and personal labels, in this browser only.
const focusYouTube=(()=>{
 const key="takeoff-focus-youtube-v1", idPattern=/^[A-Za-z0-9_-]{11}$/;
 let list=[], msg="", drawer=false;
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved))list=saved.filter(x=>x&&idPattern.test(x.id)&&typeof x.title==="string"&&x.title.length<=60).slice(0,24);
 }catch{}
 function idFrom(raw){
  try{
   const u=new URL(raw.trim());
   if(u.protocol!=="https:"||u.username||u.password||u.port)return "";
   const path=u.pathname.split("/").filter(Boolean);
   let id="";
   if(u.hostname==="youtu.be"&&path.length===1)id=path[0];
   else if(["youtube.com","www.youtube.com","m.youtube.com","music.youtube.com"].includes(u.hostname)){
    if(u.pathname==="/watch")id=u.searchParams.get("v")||"";
    else if(path.length===2&&["shorts","live","embed"].includes(path[0]))id=path[1];
   }
   return idPattern.test(id)?id:"";
  }catch{return "";}
 }
 function rememberPanel(){const p=root.querySelector(".focus-youtube");if(p)drawer=p.open;}
 const link=id=>"https://www.youtube.com/watch?v="+encodeURIComponent(id);
 function entries(){
  return list.length?list.map(x=>'<li><span>'+h(x.title)+'</span><div><a class="focus-yt-link" data-yt-link href="'+link(x.id)+'" target="_blank" rel="noopener noreferrer">새 탭</a><button type="button" class="focus-stage-btn" data-yt-remove="'+x.id+'" aria-label="'+h(x.title)+' 삭제">삭제</button></div></li>').join(""):'<li class="focus-yt-empty">저장한 동영상이 없어요.</li>';
 }
 function panel(){
  return '<details class="focus-youtube"'+(drawer?' open':'')+'><summary>▷ 유튜브 ASMR 즐겨찾기</summary><div class="focus-yt-controls">'+
   '<label for="focus-yt-url">유튜브 영상 주소</label><input id="focus-yt-url" type="url" inputmode="url" maxlength="300" placeholder="https://youtu.be/…" autocomplete="off">'+
   '<label for="focus-yt-title">별명 <small>(선택)</small></label><input id="focus-yt-title" type="text" maxlength="60" placeholder="예: 조용한 카페">'+
   '<div class="focus-yt-buttons"><button type="button" class="focus-stage-btn" data-yt-save>즐겨찾기 저장</button></div>'+
   '<p class="focus-yt-status" role="status">'+h(msg||"영상은 공부방을 가리지 않도록 새 탭에서 열려요.")+'</p><ul class="focus-yt-list">'+entries()+'</ul></div></details>';
 }
 function refill(){
  const p=root.querySelector(".focus-youtube");if(!p)return;
  p.querySelector(".focus-yt-list").innerHTML=entries();
  p.querySelector(".focus-yt-status").textContent=msg||"영상은 공부방을 가리지 않도록 새 탭에서 열려요.";
 }
 function saveList(next){
  try{localStorage.setItem(key,JSON.stringify(next));list=next;return true;}
  catch{msg="이 브라우저에는 즐겨찾기를 저장할 수 없어요.";return false;}
 }
 root.addEventListener("click",e=>{
  if(!focusImmersive)return;
  if(e.target.closest("a[data-yt-link]")){focusSound.mute();return;}
  const b=e.target.closest("button[data-yt-remove],button[data-yt-save]");
  if(!b)return;
  const d=b.dataset;
  if(d.ytRemove!==undefined){
   if(saveList(list.filter(x=>x.id!==d.ytRemove))){msg="즐겨찾기를 삭제했어요.";}
   refill();root.querySelector("[data-yt-save]")?.focus();return;
  }
  const input=root.querySelector("#focus-yt-url"), name=root.querySelector("#focus-yt-title");
  const id=idFrom(input.value);
  if(!idPattern.test(id)){msg="유튜브 동영상 링크를 확인해 주세요.";refill();return;}
  if(d.ytSave!==undefined){
   const prior=list.find(x=>x.id===id);
   const title=name.value.trim()||prior?.title||"YouTube ASMR · "+id;
   if(!prior&&list.length>=24){msg="즐겨찾기는 최대 24개예요.";refill();return;}
   if(saveList([{id,title},...list.filter(x=>x.id!==id)])){msg=prior?"기존 즐겨찾기를 업데이트했어요.":"이 브라우저에 즐겨찾기를 저장했어요.";input.value="";name.value="";}
   refill();return;
  }
 });
 return {panel,rememberPanel};
})();
