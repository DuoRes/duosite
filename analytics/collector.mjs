const origin="https://mingduozhao.com";
const types=new Set(["page_view","session_start","click","cv_click","email_click","linkedin_click","outbound_click","paper_click","navigation_click","scroll_depth","engagement","paper_view","paper_engagement","section_view","section_engagement","mouse_sample"]);
const uuid=/^[0-9a-f-]{36}$/i, target=/^[a-zA-Z0-9_-]{0,80}$/;
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store","Vary":"Origin"};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
export default {async fetch(req,env){const path=new URL(req.url).pathname;if(path==="/health")return response({ok:true});
if(req.headers.get("Origin")!==origin)return response({error:"origin"},403);
if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
if(path==="/config"&&req.method==="GET"){const row=await env.DB.prepare("SELECT value FROM settings WHERE id=1").first();return response(JSON.parse(row.value));}
if(path!=="/collect"||req.method!=="POST")return response({error:"not found"},404);
if(req.headers.get("Sec-GPC")==="1")return response({error:"privacy"},403);
if(Number(req.headers.get("Content-Length")||0)>60000)return response({error:"size"},413);
let data;try{const b=await req.text();if(b.length>60000)return response({error:"size"},413);data=JSON.parse(b);}catch{return response({error:"json"},400);}
const detailed= true; // (data?.mode==="detailed"||data?.mode===undefined)&&data?.consent_version===3;
if(!detailed&&data?.mode!=="basic")return response({error:"collection mode"},400);
if(!Array.isArray(data.events)||data.events.length>40||!data.events.length)return response({error:"batch"},400);
const now=Date.now(),statements=[];
// Only trust the client address provided by Cloudflare, not any client JSON or X-Forwarded-For.
const rawIP=req.headers.get("CF-Connecting-IPv6")||req.headers.get("CF-Connecting-IP")||"";
const ip=detailed&&/^[0-9a-f:.]{3,45}$/i.test(rawIP)?rawIP:null;
const requestId=crypto.randomUUID();
statements.push(env.DB.prepare("INSERT INTO request_observations(id,received,country,ip) VALUES(?,?,?,?)").bind(requestId,now,req.cf?.country||null,ip));
for(const e of data.events){if(!e||!uuid.test(e.id)||!uuid.test(e.visitor)||!uuid.test(e.session)||!types.has(e.type)||!target.test(e.target)||!Number.isSafeInteger(e.ts)||Math.abs(now-e.ts)>86400000||!["/","/privacy/","/privacy"].includes(e.page))return response({error:"event"},400);

if(!detailed&&e.type==="mouse_sample")return response({error:"basic mode"},400);
const p=e.properties||{},clean={mode:detailed?"detailed":"basic"};for(const k of (detailed?["ms","x","y","width","height"]:["ms"])){if(Number.isFinite(p[k]))clean[k]=Math.max(0,Math.min(k==="ms"?15000:20000,Math.round(p[k])));}if(typeof p.active==="boolean")clean.active=p.active;if(Number.isFinite(p.active_ms))clean.active_ms=Math.max(0,Math.min(clean.ms||0,Math.round(p.active_ms)));
for(const k of (detailed?["host","referrer","source_hint","language","device"]:["referrer","source_hint","device"]))if(typeof p[k]==="string"&&/^[a-zA-Z0-9.-]{0,120}$/.test(p[k]))clean[k]=p[k];
if(!detailed){const allowed=new Set(["","scholar.google.com","google.com","chatgpt.com","chat.openai.com","claude.ai","perplexity.ai","www.perplexity.ai","gemini.google.com","copilot.microsoft.com","grok.com","bing.com","www.bing.com","academic.example","other.example"]);for(const k of ["referrer","source_hint"])if(!allowed.has(clean[k]))delete clean[k];if(!["mobile","desktop"].includes(clean.device))delete clean.device;}
statements.push(env.DB.prepare("INSERT OR IGNORE INTO event_observations(id,request_id,visitor,session,type,target,ts,page,properties) VALUES(?,?,?,?,?,?,?,?,?)").bind(e.id,requestId,e.visitor,e.session,e.type,e.target,e.ts,e.page,JSON.stringify(clean)));}
await env.DB.batch(statements);return response({ok:true});}};
