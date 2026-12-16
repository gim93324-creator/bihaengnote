const JEJU_OFFICIAL="https://jejuair.recruiter.co.kr/career/jobs";
const JEJU_TIPS="https://www.youtube.com/watch?v=CsSCARTTUuA";
const FOCUS_OPTIONS=[15,25,40,45];
const gradeRank={IL:0,IM1:1,IM2:2,IM3:3,IH:4,AL:5,AM:6,AH:7};
const jejuCut={from:"2024-08-06",deadline:"2026-08-13",fitnessFrom:"2025-08-06"};
function jejuReady(s){
 const c=s.checks||{}, enough=s.test==="toeic"?Number(s.toeic)>=600:(gradeRank[s.level]??-1)>=1;
 const lang=Boolean(enough&&s.domestic&&s.taken>=jejuCut.from&&s.taken<=jejuCut.deadline&&s.published>=s.taken&&s.published<=jejuCut.deadline);
 const fitness=Boolean(c["credential:fitness"]&&["1","2","3"].includes(s.fitGrade)&&s.fitDate>=jejuCut.fitnessFrom&&s.fitDate<=(new Date(Date.now()+9*3600e3).toISOString().slice(0,10)));
 const preference=["jp","cn"].filter(id=>c["jeju:"+id]).length;
 return {lang,fitness,preference,initial:Number(lang)+Number(!!c["jeju:eligible"]),total:2};
}
