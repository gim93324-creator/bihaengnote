import http from "node:http";
import {createHmac,randomBytes,timingSafeEqual} from "node:crypto";
import {readFile} from "node:fs/promises";
import worker from "./worker/index.js";
const origin=process.env.PUBLIC_ORIGIN?.replace(/\/$/,"")||"";
const secret=process.env.SESSION_SECRET||"";
const googleId=process.env.GOOGLE_CLIENT_ID||"", googleSecret=process.env.GOOGLE_CLIENT_SECRET||"";
const dbURL=process.env.DATABASE_URL||"";
const liveLogin=Boolean(origin.startsWith("https://")&&secret.length>=32&&googleId&&googleSecret&&dbURL);
let database;
if(dbURL){
 const {Pool}=await import("pg");
 const pool=new Pool({connectionString:dbURL,max:4,idleTimeoutMillis:15000,connectionTimeoutMillis:3000});
 await pool.query("CREATE TABLE IF NOT EXISTS study_progress (user_id TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP)");
 database={prepare(sql){return{bind(...values){const text=sql.replace(/\?/g,(_,index)=>"$"+(sql.slice(0,index).split("?").length));return {async first(){return (await pool.query(text,values)).rows[0]??null},async run(){return pool.query(text,values)}}}}}};
}
const enc=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
const mac=x=>createHmac("sha256",secret).update(x).digest("base64url");
function seal(x){const v=enc(x);return v+"."+mac(v)}
function unseal(x){
 if(!x||!secret||x.length>1200)return null;
 const [v,m,...rest]=x.split(".");
 if(!v||!m||rest.length)return null;
 const a=Buffer.from(mac(v)),b=Buffer.from(m);if(a.length!==b.length||!timingSafeEqual(a,b))return null;
 try{const data=JSON.parse(Buffer.from(v,"base64url").toString("utf8"));return data.exp>Date.now()?data:null}catch{return null;}
}
function cookies(r){return Object.fromEntries((r.headers.cookie||"").split(";").map(x=>x.trim().split(/=(.*)/s).slice(0,2)).filter(x=>x.length===2));}
function cookie(n,v,s){return n+"="+v+"; Path=/; Max-Age="+s+"; HttpOnly; Secure; SameSite=Lax";}
function relative(x){return /^\/(?:#[a-z]{1,18})?$/.test(x||"")?x:"/";}
function redirect(res,h,c){res.writeHead(303,{"Location":h,"Cache-Control":"no-store",...(c?{"Set-Cookie":c}:{})});res.end()}
function plain(res,status,text){res.writeHead(status,{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(text)}
async function body(r){let size=0,a=[];for await(const b of r){size+=b.length;if(size>64000)throw new Error("too big");a.push(b)}return Buffer.concat(a);}
const extra=await readFile(new URL("./src/extra.json",import.meta.url),"utf8").catch(()=>"{}");
const runtime={DB:database,STUDY_EXTRA:process.env.STUDY_EXTRA||extra};
const port=Number(process.env.PORT||3000);
http.createServer(async(req,res)=>{
 try{
 const u=new URL(req.url,"http://127.0.0.1:"+port);const c=cookies(req);
 if(u.pathname==="/auth/login"){
  if(!liveLogin){redirect(res,"/#profile");return;}
  const state=randomBytes(27).toString("base64url"), verifier=randomBytes(40).toString("base64url");
  const {createHash}=await import("node:crypto");
  const challenge=createHash("sha256").update(verifier).digest("base64url");
  const a=new URL("https://accounts.google.com/o/oauth2/v2/auth");
  a.search=new URLSearchParams({client_id:googleId,redirect_uri:origin+"/auth/callback",response_type:"code",scope:"openid",state,code_challenge:challenge,code_challenge_method:"S256"}).toString();
  redirect(res,a.href,cookie("__Host-ts_oauth",seal({state,verifier,rt:relative(u.searchParams.get("return_to")),exp:Date.now()+600000}),600));return;
 }
 if(u.pathname==="/auth/callback"){
  if(!liveLogin)return plain(res,503,"로그인이 설정되지 않았습니다.");
  const data=unseal(c["__Host-ts_oauth"]), code=u.searchParams.get("code");
  if(!data||!code||data.state!==u.searchParams.get("state"))return plain(res,400,"로그인 요청이 만료됐어요. 사이트에서 다시 로그인하세요.");
  const tokenResp=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({code,client_id:googleId,client_secret:googleSecret,redirect_uri:origin+"/auth/callback",grant_type:"authorization_code",code_verifier:data.verifier}),signal:AbortSignal.timeout(8000)});
  const token=await tokenResp.json();
  if(!tokenResp.ok||typeof token.access_token!=="string")return plain(res,401,"Google 로그인에 실패했습니다.");
  const userResp=await fetch("https://openidconnect.googleapis.com/v1/userinfo",{headers:{Authorization:"Bearer "+token.access_token},signal:AbortSignal.timeout(8000)});
  const user=await userResp.json();
  if(!userResp.ok||!/^\d{1,50}$/.test(user.sub||""))return plain(res,401,"로그인 계정을 확인하지 못했습니다.");
  const age=60*60*24*14;
  redirect(res,data.rt,[cookie("__Host-ts_oauth","",0),cookie("__Host-ts_session",seal({sub:user.sub,exp:Date.now()+age*1000}),age)]);return;
 }
 if(u.pathname==="/auth/signout"){redirect(res,"/",cookie("__Host-ts_session","",0));return;}
 const session=liveLogin?unseal(c["__Host-ts_session"]):null;
 if(u.pathname==="/api/me"){res.writeHead(200,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify({signedIn:!!session,login:liveLogin,sync:!!database}));return;}
 const headers=new Headers();
 for(const k of ["content-type","content-length","origin","x-study-write"]){if(typeof req.headers[k]==="string")headers.set(k,req.headers[k]);}
 if(session)headers.set("oai-authenticated-user-id","google:"+session.sub);
 const result=await worker.fetch(new Request((origin||"http://127.0.0.1:"+port)+u.pathname+u.search,{method:req.method,headers,...(["POST","PUT","PATCH"].includes(req.method)?{body:await body(req)}:{})}),runtime);
 res.writeHead(result.status,Object.fromEntries(result.headers));
 res.end(req.method==="HEAD"?undefined:Buffer.from(await result.arrayBuffer()));
 }catch(err){plain(res,err?.message==="too big"?413:503,"요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.");}
}).listen(port,"0.0.0.0",()=>console.log("Takeoff Study listening on "+port));
