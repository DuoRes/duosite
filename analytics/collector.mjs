const origin="https://mingduozhao.com";
const types=new Set(["page_view","click","cv_click","email_click","linkedin_click","outbound_click","paper_click","navigation_click","scroll_depth","engagement","paper_view","paper_engagement","section_view","section_engagement","mouse_sample"]);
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
if(!Array.isArray(data.events)||data.events.length>40||!data.events.length)return response({error:"batch"},400);
const now=Date.now(),statements=[];for(const e of data.events){if(!e||!uuid.test(e.id)||!uuid.test(e.visitor)||!uuid.test(e.session)||!types.has(e.type)||!target.test(e.target)||!Number.isSafeInteger(e.ts)||Math.abs(now-e.ts)>86400000||!["/","/privacy/","/privacy"].includes(e.page))return response({error:"event"},400);
const p=e.properties||{},clean={};for(const k of ["ms","x","y","width","height"]){if(Number.isFinite(p[k]))clean[k]=Math.max(0,Math.min(k==="ms"?2000:20000,Math.round(p[k])));}if(typeof p.active==="boolean")clean.active=p.active;
for(const k of ["host","referrer","language","device"])if(typeof p[k]==="string"&&/^[a-zA-Z0-9.-]{0,120}$/.test(p[k]))clean[k]=p[k];
statements.push(env.DB.prepare("INSERT OR IGNORE INTO events VALUES(?,?,?,?,?,?,?,?,?,?)").bind(e.id,e.visitor,e.session,e.type,e.target,e.ts,now,e.page,req.cf?.country||null,JSON.stringify(clean)));}
await env.DB.batch(statements);return response({ok:true});},
async scheduled(_event,env){await env.DB.prepare("DELETE FROM events WHERE id IN (SELECT id FROM events WHERE received < ? LIMIT 2000)").bind(Date.now()-365*86400000).run();}};
