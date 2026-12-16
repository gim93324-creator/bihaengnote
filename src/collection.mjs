const FIGURES=[["cat","모카",0],["bunny","루루",14],["bear","도토",16],["frog","초록",18],["cloud","몽실",22],["dino","코코",24]];
const SKINS=[["classic","기본",0],["royal","핑크 왕실",9],["film","극장판 탐험",10],["flight","비행 모험",12],["forest","숲속 피크닉",14],["rain","빗방울 산책",16]];
let selectedFigure="cat",collectionNote="";
const figureState=()=>S.collection??={unlocked:["cat"],skins:["cat:classic"],active:"cat:classic"};
function figureAction(kind,value){
 const state=figureState(), purse=villageState.village, start=value.split(":")[0];
 let message="";
 if(kind==="unlock"){
  const f=FIGURES.find(x=>x[0]===value);
  if(!f||state.unlocked.includes(value))return;
  if(purse.coins<f[2])message="별 코인이 부족해요. 새 문제를 풀거나 집중을 마치면 모을 수 있어요.";
  else{purse.coins-=f[2];state.unlocked.push(value);state.skins.push(value+":classic");state.active=value+":classic";message=f[1]+" 피규어를 열었어요.";}
 }else{
  const k=SKINS.find(x=>x[0]===value.split(":")[1]);
  if(!state.unlocked.includes(start)||!k)return;
  if(!state.skins.includes(value)&&purse.coins<k[2])message="별 코인이 부족해요.";
  else{if(!state.skins.includes(value)){purse.coins-=k[2];state.skins.push(value);}state.active=value;message=k[1]+" 스킨을 전시했어요.";}
 }
 collectionNote=message;vWrite();render();announce(message);
}
function figureGallery(){
 const a=figureState(), coins=villageState.village.coins;
 const f=FIGURES.find(x=>x[0]===selectedFigure)||FIGURES[0], unlocked=a.unlocked.includes(f[0]), equipped=a.active.split(":"), display=equipped[0]===f[0]?equipped[1]:"classic";
 return header("FIGURE STUDIO","캐릭터·스킨 수집관","별 코인으로 피규어를 열고 마음에 드는 스킨을 전시해요. 돌보기, 랜덤 뽑기, 현금 결제는 없어요.")+
 '<section class="panel collection-top"><span class="tag">보유 피규어 '+a.unlocked.length+' / '+FIGURES.length+'</span><span class="tag">스킨 '+a.skins.length+' / '+(FIGURES.length*SKINS.length)+'</span><span class="tag">별 코인 '+coins+'</span><p class="small">새 문제 첫 풀이 또는 집중 세션 완료로 모아요.</p></section>'+
 '<div class="figure-grid">'+FIGURES.map(([id,name,cost])=>'<button class="fig-card" data-figure="'+id+'" aria-pressed="'+(f[0]===id)+'">'+collectibleArt(id,equipped[0]===id?equipped[1]:"classic")+'<strong>'+name+'</strong><span class="small">'+(a.unlocked.includes(id)?"보유":cost+" 코인")+'</span></button>').join("")+'</div>'+
 '<section class="panel dressing"><div class="figure-feature">'+collectibleArt(f[0],display)+'</div><div><p class="eyebrow">WARDROBE · '+(unlocked?"보유":"미리보기")+'</p><h2>'+f[1]+'의 옷장</h2>'+
 (!unlocked?'<button class="btn" data-figure-unlock="'+f[0]+'">'+f[2]+' 코인으로 열기</button>':'')+
 '<div class="skin-grid">'+SKINS.map(([id,name,cost])=>{const key=f[0]+":"+id;return '<button class="btn '+(a.active===key?"":"light")+'" '+(!unlocked?'disabled ':'')+'data-skin="'+key+'" aria-pressed="'+(a.active===key)+'"><span>'+name+'</span><small>'+(a.active===key?"전시 중":a.skins.includes(key)?"보유":cost+" 코인")+'</small></button>';}).join("")+'</div>'+
 (collectionNote?'<p class="callout">'+h(collectionNote)+'</p>':'')+'</div></section>';
}
function interviewAnswer(i){
 const answers=[
 ["안전 안내와 협업","먼저 차분하게 착석과 안전벨트 착용이 필요한 이유를 짧게 설명하겠습니다. 상태가 계속되면 동료와 상황을 공유하고, 기내 절차에 따라 대응하겠습니다."],
 ["불만 경청","매장에서 대기 시간이 길어 화난 손님에게 먼저 무엇이 가장 불편했는지 여쭤봤습니다. 남은 대기 시간을 확인해 설명했고, 가능한 다른 방법을 제안했습니다."],
 ["팀워크","During a busy shift, I checked what my teammate needed most. I took over one task, confirmed the order of priorities, and kept the rest of the team updated."],
 ["직무 이해","I want to help passengers feel safe and welcome. While volunteering at an event, I learned that calm, clear directions matter most when people are anxious."],
 ["좌석 안내","탑승권과 좌석 번호를 먼저 함께 확인하겠습니다. 뒤에서 기다리는 분의 동선도 살피고, 필요한 경우 동료에게 도움을 요청하겠습니다."],
 ["위험 인지","I noticed a wet floor near a busy entrance. I told my supervisor, placed a warning sign, and checked that visitors had a dry path to use."]];
 const v=answers[i];return v?'<details><summary>연습용 답변 예시 · '+v[0]+'</summary><p>'+h(v[1])+'</p><p class="small">정답으로 외우지 말고 본인의 실제 상황과 행동으로 바꿔 말해 보세요.</p></details>':"";
}
