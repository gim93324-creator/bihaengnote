import {readFile,writeFile,rename} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const base='https://jejuair.recruiter.co.kr';
const strip=s=>s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").trim().slice(0,220);
const isCabin=/객실\s*승무|객실\s*크루|cabin\s*crew/i;
export function idsFrom(xml){
 if(!/<(?:\w+:)?urlset\b/.test(xml)||!xml.includes(base+'/career/jobs'))throw Error('Unexpected sitemap');
 return [...new Set([...xml.matchAll(/<loc>\s*https:\/\/jejuair\.recruiter\.co\.kr\/career\/jobs\/(\d+)\s*<\/loc>/g)].map(m=>m[1]))].slice(0,45);
}
export function officialTitle(page){
 if(!page)return '';
 const raw=page.match(/<title>\s*([^<]+?)\s*<\/title>/i)?.[1]??'';
 if(!raw)throw Error('No detail title');
 const t=strip(raw).replace(/^제주항공\s*채용\s*\|\s*/,'');
 return isCabin.test(t)?t:'';
}
export async function refresh(previous,{get=fetch,key=process.env.JEJU_SEARCH_KEY,license=process.env.JEJU_SEARCH_LICENSE,now=new Date()}={}){
 const stamp=now.toISOString(), feed={...previous,checkedAt:stamp};
 async function source(url){const r=await get(url,{redirect:'error',signal:AbortSignal.timeout(17000),headers:{'User-Agent':'TakeoffStudy/1.0 (public recruitment link monitor)'}});if(!r.ok&&r.status!==404)throw Error('HTTP '+r.status);return r.status===404?'':await r.text();}
 try{
  const ids=idsFrom(await source(base+'/app/seo/sitemap.xml')), rows=[];
  for(let i=0;i<ids.length;i+=4)rows.push(...await Promise.all(ids.slice(i,i+4).map(async id=>{const url=base+'/career/jobs/'+id,t=officialTitle(await source(url));return t?{title:t,url,label:'공식 목록 발견 · 접수 여부 원문 확인'}:null;})));
  feed.official=rows.filter(Boolean);feed.officialStatus='ok';feed.officialCheckedAt=stamp;
 }catch(e){feed.officialStatus='unavailable';console.warn('공식 자료 확인 실패:',e.message);}
 if(key&&license==='confirmed'){
  for(const [slot,q] of [['reviews','제주항공 객실승무원 면접 채용 후기'],['related','제주항공 객실승무원 채용 소식']]){
   try{
    const url=new URL('https://api.search.brave.com/res/v1/web/search');url.search=new URLSearchParams({q,count:'15',country:'KR',search_lang:'ko',freshness:'py'});
    const r=await get(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:'application/json','X-Subscription-Token':key}});if(!r.ok)throw Error('HTTP '+r.status);
    const {web}=await r.json();const found=new Map();
    for(const hit of web?.results??[]){let u;try{u=new URL(hit.url)}catch{continue}if(u.protocol!=='https:'||u.username||u.password||u.port)continue;
     const title=strip(String(hit.title??''));if(!/제주\s*항공/.test(title)||!isCabin.test(title)||(slot==='reviews'&&!/후기|면접/.test(title)))continue;
     u.hash='';found.set(u.href,{title,url:u.href,label:slot==='reviews'?'외부 후기 · 공식 자료 아님':'외부 기사 · 공고 아님'});
    }
    feed[slot]=[...found.values()].sort((a,b)=>a.url.localeCompare(b.url)).slice(0,8);feed[slot+'Status']='ok';feed[slot+'CheckedAt']=stamp;
   }catch(e){feed[slot+'Status']='unavailable';console.warn('검색 확인 실패:',slot,e.message);}
  }
 }else{
  feed.reviewsStatus=feed.relatedStatus='not_configured';
  feed.reviews=[];feed.related=[];
  delete feed.reviewsCheckedAt;delete feed.relatedCheckedAt;
 }
 return feed;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const file=new URL('../src/jeju-feed.json',import.meta.url), tmp=new URL('../src/jeju-feed.tmp',import.meta.url);
 const prev=await readFile(file,'utf8').then(JSON.parse), next=await refresh(prev);
 const shape=x=>JSON.stringify(Object.fromEntries(Object.entries(x).filter(([k])=>!/checkedat$/i.test(k))));
 console.log('Run status:',next.officialStatus,next.relatedStatus,next.reviewsStatus);
 if(shape(prev)!==shape(next)||!prev.checkedAt||Date.now()-Date.parse(prev.checkedAt)>6*3600e3){
   await writeFile(tmp,JSON.stringify(next,null,2)+'\n');await rename(tmp,file);
 }
 if(next.officialStatus!=='ok')process.exitCode=2;
}
