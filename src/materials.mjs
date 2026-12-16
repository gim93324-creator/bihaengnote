import {credentials} from "./career.mjs";
import {readFileSync} from "node:fs";
const pack=JSON.parse(readFileSync(new URL("./practice.json",import.meta.url),"utf8"));
export const careerMaterials=credentials;
export const newQuestions=pack.items.map(q=>{
 const set=pack.sets[q.setId]||{};
 const transcript=q.script||(set.audio||[]).map(a=>a.speaker+": "+a.text).join("\n");
 return {id:"p"+q.id,part:q.part,band:q.band,skill:q.skill,group:q.setId||q.id,groupTitle:set.title||"",prompt:q.part===2?"가장 알맞은 응답을 고르세요.":q.stem,choices:q.choices,answer:q.answer,why:q.explanation,text:"",audio:transcript,voiceLines:q.script?[q.script]:(set.audio||[]).map(a=>a.text),passages:set.passages||[],graphic:set.graphic||null,illustrationSvg:set.illustrationSvg||"",description:set.alt||""};
});
