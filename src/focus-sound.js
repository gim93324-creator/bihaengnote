// Local procedural sound, no external recordings, requests or playback on page load.
const focusSound=(()=>{
 const labels={rain:"빗소리",lofi:"로파이",white:"백색소음"};
 const key="takeoff-focus-audio-v1", buffers=new Map();
 let preset="rain", volume=35, wanted=false, drawer=false, graph=null, context=null, revision=0, message="";
 try{
  const p=JSON.parse(localStorage.getItem(key));
  if(Object.hasOwn(labels,p?.preset))preset=p.preset;
  if(Number.isInteger(p?.volume)&&p.volume>=0&&p.volume<=100)volume=p.volume;
 }catch{}
 function storePrefs(){try{localStorage.setItem(key,JSON.stringify({preset,volume}));}catch{}}
 function rememberPanel(){
  const old=root.querySelector(".focus-sound");
  if(old)drawer=old.open;
 }
 function panel(){
  return '<details class="focus-sound"'+(drawer?' open':'')+'><summary>♫ 집중 사운드</summary><div class="focus-sound-controls">'+
   '<div class="focus-sound-choices" role="group" aria-label="집중 사운드 종류">'+Object.entries(labels).map(([id,label])=>'<button type="button" class="focus-stage-btn" data-sound-preset="'+id+'" aria-pressed="'+(id===preset)+'">'+label+'</button>').join("")+'</div>'+
   '<label class="focus-sound-volume" for="focus-sound-volume">볼륨 <output for="focus-sound-volume">'+volume+'%</output></label><input type="range" id="focus-sound-volume" min="0" max="100" step="1" value="'+volume+'">'+
   '<button type="button" class="focus-stage-btn focus-sound-toggle" data-sound-toggle>'+ (wanted?"소리 끄기":"소리 켜기")+'</button><p class="focus-sound-status" role="status"></p></div></details>';
 }
 function playable(){return focusImmersive&&section==="focus"&&focusTimer.end>Date.now();}
 function noise(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 }
 function piece(kind){
  if(buffers.has(kind))return buffers.get(kind);
  const rate=context.sampleRate, beat=60/72, len=Math.round(rate*(kind==="lofi"?beat*16:8));
  const b=context.createBuffer(1,len,rate), y=b.getChannelData(0), rand=noise({rain:1741,white:5351,lofi:2011}[kind]), pi2=2*Math.PI;
  let low=0, gust=0;
  if(kind!=="lofi"){
   for(let i=0;i<len;i++){
    const n=rand();low+=.085*(n-low);gust+=.00013*(n-gust);
    const weave=.85+.13*Math.sin(pi2*i/len);
    y[i]=kind==="white"?n*.23:weave*(.44*low+.085*n+.55*gust);
   }
   // Equal-power overlap at the loop seam without a click.
   const f=Math.floor(rate*.055);
   for(let i=0;i<f;i++)y[i]=y[len-f+i]*Math.cos((i/f)*Math.PI/2)+y[i]*Math.sin((i/f)*Math.PI/2);
   buffers.set(kind,{buffer:b,end:(len-f)/rate});return buffers.get(kind);
  }
  const chords=[[45,57,60,64,67],[41,53,57,60,64],[48,55,59,62,64],[43,55,57,59,62]];
  function tone(midi,on,duration,strength){
   const hz=440*2**((midi-69)/12), start=Math.floor(on*rate), count=Math.floor(duration*rate);
   for(let j=0;j<count&&start+j<len;j++){
    const t=j/rate, phase=pi2*hz*t, e=Math.min(t/.045,1)*Math.min((duration-t)/.17,1)*Math.exp(-1.8*t);
    y[start+j]+=strength*e*(Math.sin(phase)+.18*Math.sin(2.003*phase)*Math.exp(-3*t)+.06*Math.sin(3*phase));
   }
  }
  chords.forEach((chord,bar)=>{
   const start=bar*4*beat;
   chord.forEach((m,i)=>tone(m,start+i*.028,2.25,i===0?.13:.064));
   tone(chord[0],start+2.5*beat,.85,.07);
   tone(chord[4]+12,start+1.5*beat,.85,.042);
   tone(chord[3]+12,start+3.15*beat,.62,.035);
  });
  for(let i=0;i<len;i++){
   const t=i/rate, phase=(t/beat)%4, n=rand(), kick=(phase%2)*beat;
   const edge=Math.min(1,t/.09,(len-i)/rate/.15);
   low+=.16*(n-low);
   const drum=.045*Math.sin(pi2*(53*kick+3*(1-Math.exp(-25*kick))))*Math.exp(-29*kick)*Math.min(kick/.01,1);
   const hatPhase=(phase%.5)*beat;
   y[i]=edge*Math.max(-.95,Math.min(.95,y[i]+.013*low+drum+.02*(n-low)*Math.exp(-75*hatPhase)*Math.min(hatPhase/.006,1)));
  }
  buffers.set(kind,{buffer:b,end:len/rate});return buffers.get(kind);
 }
 function gainLevel(){return (volume/100)**2*.72;}
 function stopGraph(){
  revision++;
  if(!graph)return;
  const {source,level}=graph;graph=null;
  try{
   const now=context.currentTime;
   level.gain.cancelScheduledValues(now);
   level.gain.setTargetAtTime(0,now,.012);
   source.stop(now+.065);
  }catch{try{source.disconnect();level.disconnect();}catch{}}
 }
 function startGraph(){
  if(!context||context.state!=="running"||!wanted||!playable()||graph)return false;
  const {buffer,end}=piece(preset), source=context.createBufferSource(), level=context.createGain();
  source.buffer=buffer;source.loop=true;source.loopEnd=end;
  level.gain.value=0;source.connect(level);level.connect(context.destination);
  source.onended=()=>{source.disconnect();level.disconnect();};
  source.start();
  level.gain.setTargetAtTime(gainLevel(),context.currentTime,.045);
  graph={source,level};
  return true;
 }
 function status(){
  const panel=root.querySelector(".focus-sound");if(!panel)return;
  panel.querySelectorAll("[data-sound-preset]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.soundPreset===preset)));
  panel.querySelector("[data-sound-toggle]").textContent=wanted?"소리 끄기":"소리 켜기";
  panel.querySelector(".focus-sound-status").textContent=message||(graph?(volume?labels[preset]+" 재생 중":"볼륨 0% · 음소거"):(wanted&&!playable()?"집중을 재개하면 이어서 재생돼요.":"소리는 직접 켤 때만 재생돼요."));
 }
 async function on(){
  if(!playable()){message="집중 타이머를 시작한 뒤 소리를 켜 주세요.";status();return;}
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio){message="이 브라우저에서는 집중 사운드를 지원하지 않아요.";status();return;}
  focusYouTube.stop();wanted=true;message="";const run=++revision;
  try{
   context??=new Audio();
   if(context.state!=="running")await context.resume();
   if(run!==revision)return;
   if(!startGraph()&&!graph){wanted=false;message="소리를 켤 수 없어요. 다시 눌러 보세요.";}
  }catch{if(run===revision){wanted=false;message="소리를 켤 수 없어요. 브라우저의 소리 설정을 확인해 주세요.";}}
  status();
 }
 function sync(){
  if(!focusImmersive||section!=="focus"||(!focusTimer.end&&!focusTimer.remaining)){
   wanted=false;message="";if(!focusImmersive)drawer=false;stopGraph();
  }else if(!playable())stopGraph();
  else if(wanted&&!graph){
   try{if(!startGraph()){wanted=false;message="다시 ‘소리 켜기’를 눌러 주세요.";}}catch{wanted=false;message="소리를 켤 수 없어요.";}
  }
  status();
 }
 root.addEventListener("click",e=>{
  const button=e.target.closest("button[data-sound-toggle],button[data-sound-preset]");if(!button||!focusImmersive)return;
  const id=button.dataset.soundPreset;
  if(Object.hasOwn(labels,id)){preset=id;storePrefs();stopGraph();void on();}
  else if(wanted){wanted=false;message="";stopGraph();status();}
  else void on();
 });
 root.addEventListener("input",e=>{
  if(e.target.id!=="focus-sound-volume")return;
  volume=Math.max(0,Math.min(100,Math.round(Number(e.target.value)||0)));
  if(graph)graph.level.gain.setTargetAtTime(gainLevel(),context.currentTime,.045);
  e.target.closest(".focus-sound").querySelector("output").textContent=volume+"%";
  message="";storePrefs();status();
 });
 function mute(){wanted=false;message="";stopGraph();status();}
 return {rememberPanel,panel,sync,mute};
})();
