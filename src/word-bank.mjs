// Public word cards only; ratings and browsing history stay in the browser.
const wordCatalog=[...originalWordCards,...tslWordRows.map(([id,rank,word,pos,meaning,gloss,via])=>({
 id,rank,word,pos,meaning,gloss,via,track:"toeic",topic:"공개 토익 어휘",band:rank<=320?"foundation":rank<=710?"core":"stretch"
}))];
const vocabularyTracks=["toeic","toefl"];
const wordTrackOf=w=>w.track||"toeic";
function serveWordBank(u){
 const track=vocabularyTracks.includes(u.searchParams.get("track"))?u.searchParams.get("track"):"toeic";
 const level=u.searchParams.get("level")||"all", q=(u.searchParams.get("q")||"").trim().toLowerCase().slice(0,60);
 const bounded=(x,f,max)=>/^\d+$/.test(x||"")?Math.min(Number(x),max):f;
 const from=bounded(u.searchParams.get("from"),0,wordCatalog.length);
 const limit=Math.max(1,bounded(u.searchParams.get("limit"),10,20));
 const rows=wordCatalog.filter(w=>wordTrackOf(w)===track&&(level==="all"||w.band===level)&&(!q||[w.word,w.meaning,w.topic,w.collocation,w.gloss].some(text=>typeof text==="string"&&text.toLowerCase().includes(q))));
 const items=rows.slice(from,from+limit),next=from+items.length;
 return {track,total:rows.length,next:next<rows.length?next:null,items};
}
