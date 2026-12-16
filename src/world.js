(()=>{
  const thresholds = n => {const k=Math.max(0,n-1);return k*38 + (k*(k-1)/2)*14;};
  function level(xp){ const x=Math.max(0,Number(xp)||0);let n=1;while(n<99 && x>=thresholds(n+1))n++;const now=thresholds(n),next=thresholds(n+1);return {number:n,current:x,progress:Math.min(100,Math.round((x-now)/(next-now)*100)),toNext:next-x,title:n>=30?'토익 마스터':n>=20?'영어 영웅':n>=10?'영어 탐험가':n>=5?'꾸준한 새싹':'별빛마을 신입생'};}
  const defaults=()=>({coins:30,coinsEarned:30,roomOwned:['rain','warm','mug','none'],roomEquipped:{sky:'rain',light:'warm',desk:'mug',window:'none'},version:2});
  function ensure(state){
    if(!state.village || typeof state.village!=='object'){
      state.village=defaults();
      // One-time thank-you for existing work, never re-awarded on later visits.
      const bonus=Math.min(120,Math.floor(Math.max(0,Number(state.xp)||0)*.28));
      state.village.coins+=bonus;state.village.coinsEarned+=bonus;
      return true;
    }
    const v=state.village;
    if(!Number.isFinite(v.coins))v.coins=30;
    if(!Number.isFinite(v.coinsEarned))v.coinsEarned=v.coins;
    if(!Array.isArray(v.roomOwned))v.roomOwned=['rain','warm','mug','none'];
    if(!v.roomEquipped||typeof v.roomEquipped!=='object')v.roomEquipped=defaults().roomEquipped;
    return false;
  }
  function decorHTML(state,cls='world-room-preview'){
    ensure(state);
    const {sky,light,desk,window}=state.village.roomEquipped;
    const deskIcons={mug:'',flowers:'🌷',plant:'🪴',cake:'🍰'};
    const windowIcons={none:'',stars:'⭐',lantern:'🏮',rainbow:'🌈'};
    const lightIcons={warm:'',fairy:'✧ ✦ ✧',fireflies:'✦ · ✧',moonbeam:'☾'};
    return `<div class="${cls} world-sky-${sky} world-light-${light}" aria-label="꾸민 공부방">
      <div class="world-room-image"></div><div class="world-room-tint"></div>
      <div class="world-room-decoration world-room-window">${windowIcons[window]||''}</div>
      <div class="world-room-decoration world-room-lights">${lightIcons[light]||''}</div>
      <div class="world-room-decoration world-room-desk">${deskIcons[desk]||''}</div>
      <div class="world-room-label">☁ 나만의 포근한 공부방</div>
    </div>`;
  }
  window.CozyWorld={ensure,level,decorHTML};
})();
