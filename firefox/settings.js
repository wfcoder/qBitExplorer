// SPDX-License-Identifier: GPL-3.0-only
"use strict";
const $=s=>document.getElementById(s);
function say(message,bad=false,id="status"){
  $(id).textContent=message;
  $(id).className=bad?"bad":"ok";
}
function row(from="",to=""){
  const line=document.createElement("div");line.className="row";
  for(const [value,label,hint] of [[from,"Server path","/downloads"],[to,"Windows folder","\\\\server.example\\Downloads"]]){
    const input=document.createElement("input");
    input.value=value;input.placeholder=hint;input.spellcheck=false;
    input.setAttribute("aria-label",label);line.append(input);
  }
  const del=document.createElement("button");del.textContent="×";del.title="Remove mapping";
  del.onclick=()=>{line.remove();say("Unsaved changes");};
  const result=document.createElement("span");result.className="check";
  line.append(del,result);$("rows").append(line);
}
function render(roots){
  $("rows").replaceChildren();
  for(const [k,v] of Object.entries(roots))row(k,v);
  if(!Object.keys(roots).length)row();
}
function collect(allowEmpty=false){
  const roots={};
  for(const line of $("rows").children){
    const [a,b]=line.querySelectorAll("input");
    if(allowEmpty && !a.value.trim() && !b.value.trim())continue;
    const k=a.value.trim().replace(/\/+$/,""),v=b.value.trim().replace(/\\+$/,"");
    if(!/^\/[^\\]+$/.test(k)||k.split("/").slice(1).some(x=>!x||x==="."||x==="..")||Object.hasOwn(roots,k))
      throw Error("Enter a unique absolute server path on each row, such as /downloads.");
    if(!/^(?:[a-z]:\\[^\\]|\\\\[\w.-]+\\[^\\])/i.test(v)||v.includes("/"))
      throw Error("Enter a Windows drive subfolder or network share for "+k);
    roots[k]=v;
  }
  if(!allowEmpty && !Object.keys(roots).length)throw Error("Add at least one folder.");
  if(new TextEncoder().encode(JSON.stringify(roots)).length>27000)throw Error("Too many mappings.");
  return roots;
}
function server(){
  const u=new URL($("url").value.trim());
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname.includes("*"))
    throw Error("Use an HTTP or HTTPS address without credentials, wildcards, query or fragment.");
  if(!u.pathname.endsWith("/"))u.pathname+="/";
  return u;
}
$("add").onclick=()=>row();
$("import").onclick=()=>$("file").click();
$("file").onchange=async()=>{
  try{
    const f=$("file").files[0];if(!f)return;
    if(f.size>65536) throw Error("Choose a small mapping file.");
    const obj=JSON.parse(await f.text());
    if(!obj||Array.isArray(obj)||typeof obj!=="object"||Object.values(obj).some(x=>typeof x!=="string"))throw Error("Expected a JSON map of server paths to Windows folders.");
    render(obj);say("Review imported paths before saving or testing.");
  }catch(e){say(e.message,true);}finally{$("file").value="";}
};
$("export").onclick=()=>{
  try{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(collect(),null,2)],{type:"application/json"}));
    a.download="qBitExplorer-mappings.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }catch(e){say(e.message,true);}
};
$("save").onclick=async()=>{
  try{
    const u=server(),roots=collect(true),pattern=u.protocol+"//"+u.hostname+"/*";
    if(!await browser.permissions.request({origins:[pattern]}))throw Error("Site access is required for the Web UI menu.");
    const [old]=await browser.scripting.getRegisteredContentScripts({ids:["qbe"]});
    const cfg={id:"qbe",matches:[pattern],js:["menu.js"],runAt:"document_idle",persistAcrossSessions:true};
    if(old)await browser.scripting.updateContentScripts([cfg]);
    else await browser.scripting.registerContentScripts([cfg]);
    const prev=await browser.storage.local.get("pattern");
    await browser.storage.local.set({base:u.href,roots,pattern});
    if(prev.pattern&&prev.pattern!==pattern)await browser.permissions.remove({origins:[prev.pattern]});
    $("url").value=u.href;
    say(Object.keys(roots).length?"Saved. Refresh the Web UI if the menu is missing.":"Address saved. Add folders to use Explorer.");
    say("Address saved. Test the signed-in Web UI tab.",false,"serverStatus");
    const tabs=await candidates(u.href);
    await Promise.allSettled(tabs.map(t=>attach(t.id)));
  }catch(e){say(e.message,true);}
};
async function candidates(base){
  return (await browser.tabs.query({})).filter(t=>t.url?.startsWith(base)&&!t.discarded)
    .sort((a,b)=>(b.lastAccessed||0)-(a.lastAccessed||0));
}
function attach(tabId){
  return browser.scripting.executeScript({target:{tabId},files:["menu.js"]});
}
// Runs in the same-origin tab, without relying on a persistent menu listener.
async function readVersion(base){
  if(!location.href.startsWith(base))return {error:"The tab changed. Try again."};
  try {
    const r=await fetch(new URL("api/v2/app/version",base),{mode:"same-origin",credentials:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6000)});
    if(!r.ok)return {error:"HTTP "+r.status+([401,403].includes(r.status)?". Sign in to the Web UI.":". Check the Web UI address and path.")};
    const v=(await r.text()).trim();
    if(!/^v?\d+\.\d+[.\w-]*$/.test(v))return {error:"Expected a version number. Check the Web UI address and sign in."};
    return {v,menu:!!document.querySelector('#torrentsTableMenu a[href="#setLocation"]')};
  }catch(e){return {error:"Version request failed. Check that the Web UI loads at the entered address."};}
}
$("probe").onclick=async()=>{
  $("probe").disabled=true;
  try{
    const u=server(),pattern=u.protocol+"//"+u.hostname+"/*";
    if(!await browser.permissions.request({origins:[pattern]}))throw Error("Allow Firefox access to this site to run the test.");
    say("Checking the Web UI…",false,"serverStatus");
    const tabs=await candidates(u.href);
    if(!tabs.length)throw Error("Open "+u.href+" in another Firefox tab and sign in, then retry.");
    const {base}=await browser.storage.local.get("base");
    let error="Refresh the signed-in Web UI tab and retry.",found;
    for(const tab of tabs){
      try {
        const [r]=await browser.scripting.executeScript({target:{tabId:tab.id},func:readVersion,args:[u.href]});
        if(r?.result?.v){
          found=r.result;
          if(found.menu){
            if(base===u.href)await attach(tab.id);
            break;
          }
        }else if(r?.result?.error)error=r.result.error;
      }catch(e){error="Firefox could not access this tab. Check site access and refresh the Web UI.";}
    }
    if(!found)throw Error(error);
    say("Connected to qBittorrent "+found.v+(base!==u.href?". Save settings to enable the menu.":found.menu?". Web UI menu detected.":". Open the main torrent list and refresh to load the menu."),false,"serverStatus");
  }catch(e){say(e.message,true,"serverStatus");}
  finally{$("probe").disabled=false;}
};
$("test").onclick=async()=>{
  $("test").disabled=true;
  try{
    const roots=collect(),lines=Array.from($("rows").children);
    let i=0,n=0;
    for(const path of Object.keys(roots)){
      const span=lines[i++].lastChild;span.textContent="Checking…";
      const res=await browser.runtime.sendNativeMessage("local.qbit_explorer",{action:"check",path,roots:{[path]:roots[path]}});
      span.textContent=res.message;span.className="check "+(res.ok?"ok":"bad");if(res.ok)n++;
    }
    say(n+" of "+i+" folders accessible. Testing does not save edits.",n!==i);
  }catch(e){say(e.message+" Check setup and mappings.",true);}
  finally{$("test").disabled=false;}
};
document.addEventListener("input",e=>{
  if(e.target.type==="file")return;
  const label=e.target.closest(".row")?.lastChild;if(label)label.textContent="";
  say("Unsaved changes");
});
browser.storage.local.get(["base","roots"]).then(x=>{$("url").value=x.base||"";render(x.roots||{});});
