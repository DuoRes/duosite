"use client";
import { useEffect, useState } from "react";
const endpoint = process.env.NEXT_PUBLIC_ANALYTICS_URL || "";
const key = "duosite-analytics-consent-v2";
const sections = "#home,#about,#job-market-paper,#working-papers,#publish-papers,#teaching,#contact,[data-section],[data-paper]";
export default function AnalyticsTracker() {
  const [consent,setConsent] = useState<string>("");
  useEffect(()=>{try{setConsent(localStorage.getItem(key)||"");}catch{}},[]);
  function choose(v:string){try{localStorage.setItem(key,v);if(v!=="yes"){localStorage.removeItem("duosite-visitor");sessionStorage.removeItem("duosite-session-v2");}}catch{}setConsent(v);}
  useEffect(()=>{
    if(consent!=="yes"||!endpoint||(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true) return;
    let visitor=crypto.randomUUID();try{visitor=localStorage.getItem("duosite-visitor")||visitor;localStorage.setItem("duosite-visitor",visitor);}catch{}
    let session=crypto.randomUUID(), last=Date.now(), tick=performance.now(), lastInput=tick, stopped=false;
    try{const s=JSON.parse(sessionStorage.getItem("duosite-session-v2")||"null");if(s&&typeof s.id==="string"&&typeof s.last==="number"&&last-s.last<1800000&&last>=s.last)session=s.id;}catch{}
    function saveSession(){try{sessionStorage.setItem("duosite-session-v2",JSON.stringify({id:session,last}));}catch{}}
    saveSession();
    let queue: Record<string,unknown>[]=[]; const pending=new Map<string,{type:string,target:string,ms:number,active_ms:number}>(); const seen=new Set<string>(), depths=new Set<number>();
    let config={click:true,section:true,paper:true,scroll:true,mouse:false,heartbeat:true};
    const base=endpoint.replace(/\/$/,"");
    const emit=(type:string,target="",properties:Record<string,unknown>={})=>{
      if(stopped)return;
      queue.push({id:crypto.randomUUID(),visitor,session,type,target,ts:Date.now(),page:location.pathname,properties});
      if(queue.length>=40)void flush();
    };
    let busy=false;
    async function flush(final=false){if(!queue.length||busy)return; const batch=queue.splice(0,40),body=JSON.stringify({consent_version:2,events:batch});
      if(final&&navigator.sendBeacon&&navigator.sendBeacon(base+"/collect",new Blob([body],{type:"text/plain"})))return;
      busy=true;try{const r=await fetch(base+"/collect",{method:"POST",body,headers:{"Content-Type":"text/plain"},keepalive:body.length<55000,credentials:"omit"});if(!r.ok&&r.status>=500)throw Error();}catch{if(!stopped)queue=[...batch,...queue].slice(-200);}finally{busy=false;}
    }
    function ref(){try{return new URL(document.referrer).hostname.toLowerCase();}catch{return "";}}
    function sourceHint(){const s=new URLSearchParams(location.search).get("utm_source")?.toLowerCase()||"";const map:Record<string,string>={"chatgpt":"chatgpt.com","chatgpt.com":"chatgpt.com","perplexity":"perplexity.ai","perplexity.ai":"perplexity.ai","claude":"claude.ai","claude.ai":"claude.ai","gemini":"gemini.google.com","gemini.google.com":"gemini.google.com","google":"google.com","google_scholar":"scholar.google.com","scholar.google.com":"scholar.google.com","copilot":"copilot.microsoft.com"};return Object.prototype.hasOwnProperty.call(map,s)?map[s]:"";}
    function view(){emit("page_view","", {referrer:ref(),source_hint:sourceHint(),language:navigator.language,device:innerWidth<768?"mobile":"desktop",width:innerWidth,height:innerHeight});}
    view();
    fetch(base+"/config",{credentials:"omit"}).then(r=>r.ok?r.json():null).then(c=>{if(c)config={...config,...c};}).catch(()=>{});
    function click(e:MouseEvent){input();if(!config.click)return;const el=(e.target as Element)?.closest?.("a,button,[data-track]");if(!el||el.closest("[data-privacy-control]"))return;
      const a=el instanceof HTMLAnchorElement?el:null, paper=el.closest("[data-paper]")?.getAttribute("data-paper")||"", explicit=el.getAttribute("data-track"),target=el.getAttribute("data-target")||paper||"";
      let type=explicit||"click",host="";if(a){try{const u=new URL(a.href);host=u.hostname;if(u.protocol==="mailto:")type="email_click";else if(a.href.includes("1pH_bCencAsriJI9ztSAAFlsbuOqLZVuj")||u.pathname==="/CV.pdf")type="cv_click";else if(paper&&(host==="arxiv.org"||host==="drive.google.com"||host==="doi.org"))type="paper_click";else if(host.includes("linkedin.com"))type="linkedin_click";else if(host!==location.hostname)type="outbound_click";}catch{}}
      emit(type,target,{host,x:Math.round(e.clientX/Math.max(innerWidth,1)*1000),y:Math.round(e.clientY/Math.max(innerHeight,1)*1000)});
    }
    function input(){const now=Date.now();if(now-last>1800000){drain();session=crypto.randomUUID();seen.clear();depths.clear();emit("session_start","",{referrer:ref(),source_hint:sourceHint()});}last=now;saveSession();lastInput=performance.now();}
    function scroll(){input();if(!config.scroll)return;const max=document.documentElement.scrollHeight-innerHeight;if(max<=0)return;const pct=scrollY/max*100;for(const d of [25,50,75,100])if(pct>=d-0.5&&!depths.has(d)){depths.add(d);emit("scroll_depth",String(d));}}
    let lastMouse=0;function mouse(e:MouseEvent){input();if(!config.mouse||performance.now()-lastMouse<1000)return;lastMouse=performance.now();emit("mouse_sample","",{x:Math.round(e.clientX/Math.max(innerWidth,1)*1000),y:Math.round(e.clientY/Math.max(innerHeight,1)*1000)});}
    function accumulate(type:string,target:string,ms:number,active:boolean){const k=type+":"+target;const p=pending.get(k)||{type,target,ms:0,active_ms:0};p.ms+=ms;if(active)p.active_ms+=ms;pending.set(k,p);}
    function drain(){for(const p of Array.from(pending.values()))emit(p.type,p.target,{ms:p.ms,active_ms:p.active_ms,active:p.active_ms>0});pending.clear();}
    function heartbeat(){const now=performance.now(),ms=Math.min(2000,Math.round(now-tick));tick=now;if(document.hidden||!document.hasFocus())return;
      const active=now-lastInput<60000;
      if(Date.now()-last>1800000)return;
      if(config.heartbeat)accumulate("engagement","",ms,active);
      for(const el of Array.from(document.querySelectorAll(sections))){const r=el.getBoundingClientRect();if(r.height<=0||r.width<=0)continue;const visible=Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));if(visible<Math.min(r.height,innerHeight)*0.5)continue;
        const paper=el.getAttribute("data-paper"),section=el.getAttribute("data-section")||el.id;
        for(const [kind,id,on] of [["paper",paper,config.paper],["section",section,config.section]] as const){if(!id||!on)continue;const k=kind+":"+id;if(!seen.has(k)){seen.add(k);emit(kind+"_view",id);}accumulate(kind+"_engagement",id,ms,active);}
      }
    }
    const timer=window.setInterval(heartbeat,1000),send=window.setInterval(()=>{drain();void flush();},10000);
    function visibility(){tick=performance.now();if(document.hidden){drain();void flush(true);}}
    function leave(){drain();void flush(true);}
    document.addEventListener("click",click,true);window.addEventListener("scroll",scroll,{passive:true});window.addEventListener("mousemove",mouse,{passive:true});window.addEventListener("keydown",input);window.addEventListener("touchstart",input,{passive:true});document.addEventListener("visibilitychange",visibility);window.addEventListener("pagehide",leave);
    return()=>{stopped=true;clearInterval(timer);clearInterval(send);document.removeEventListener("click",click,true);window.removeEventListener("scroll",scroll);window.removeEventListener("mousemove",mouse);window.removeEventListener("keydown",input);window.removeEventListener("touchstart",input);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pagehide",leave);queue=[];};
  },[consent]);
  if(!endpoint)return null;
  return consent? <button data-privacy-control type="button" className="fixed bottom-2 right-2 z-[100] rounded bg-white border px-2 py-1 text-xs text-gray-600" onClick={()=>choose("")}>Privacy settings</button>:
    <div data-privacy-control role="region" aria-label="Analytics privacy" className="fixed bottom-3 right-3 z-[100] max-w-sm rounded-lg border bg-white p-4 shadow-lg text-sm"><p>Allow optional website analytics? We collect pseudonymous browsing interactions, including your public IP address (kept for up to 30 days), but not form contents or passwords. <a className="underline" href="/privacy/">Privacy notice</a>.</p><div className="mt-3 flex gap-2"><button className="rounded border px-3 py-1" onClick={()=>choose("no")}>Decline</button><button className="rounded bg-gray-900 text-white px-3 py-1" onClick={()=>choose("yes")}>Allow analytics</button></div></div>;
}
