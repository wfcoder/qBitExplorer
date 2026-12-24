// SPDX-License-Identifier: GPL-3.0-only
(async () => {
  "use strict";
  if(window!==window.top) return;
  const config=await browser.runtime.sendMessage({action:"ready"});
  if(!config?.base) return;
  const selector='#torrentsTableMenu a[href="#setLocation"]';
  if(!document.querySelector(selector)){
    await new Promise(resolve=>{
      const done=()=>{observer.disconnect();clearTimeout(timer);resolve()};
      const observer=new MutationObserver(()=>{if(document.querySelector(selector))done()});
      const timer=setTimeout(done,15000);
      observer.observe(document.documentElement,{subtree:true,childList:true});
    });
  }
  const anchor=document.querySelector(selector)?.closest("li");
  const menu=anchor?.closest("#torrentsTableMenu");
  if(!menu || globalThis.qbeInstalled===menu) return;
  globalThis.qbeInstalled=menu;
  menu.querySelectorAll("#qbe-reveal,#qbe-folder").forEach(el=>el.remove());
  let hash = "", busy = false, banner;
  const isHash = h => /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(h);
  document.addEventListener("contextmenu", event => {
    if (!event.isTrusted) return;
    const id = event.target.closest?.("tr[data-row-id]")?.dataset.rowId;
    hash = id && isHash(id) ? id : "";
  }, true);
  function notice(message, bad=false) {
    banner?.remove();
    const el = document.createElement("div");
    el.setAttribute("role",bad?"alert":"status");
    el.style.cssText = "position:fixed;z-index:2147483647;bottom:30px;right:18px;max-width:min(420px,80vw);font:14px/1.4 system-ui;color:white;padding:12px 16px;border-radius:8px;box-shadow:0 4px 16px #0005;overflow-wrap:anywhere;pointer-events:none;background:"+(bad?"#912e31":"#155955");
    el.textContent = message;
    document.body.append(el);
    banner=el;
    setTimeout(()=>el.remove(),bad?9500:2900);
  }
  async function open(item,action) {
    if (busy) return;
    if (!item) return notice("Right-click a torrent row first.",true);
    busy=true;
    try {
      const url = new URL("./api/v2/torrents/info", config.base);
      url.searchParams.set("hashes",item);
      const response = await fetch(url,{credentials:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw Error("qBittorrent returned HTTP "+response.status+". Check your Web UI login.");
      const rows = await response.json();
      const torrent = Array.isArray(rows) && rows.find(r=>r.hash?.toLowerCase()===item.toLowerCase());
      if (!torrent) throw Error("Torrent not found. Refresh the Web UI and try again.");
      const path = action==="folder" ? torrent.save_path : torrent.content_path;
      if (!path) throw Error("Content path unavailable. Try Open save folder.");
      notice("Looking for your "+(action==="folder"?"folder":"item")+" in Explorer…");
      const result=await browser.runtime.sendMessage({action,path});
      if (!result?.ok) throw Error(result?.message||"No response from the Windows helper.");
      notice(result.message);
    } catch(e) {notice(e.message,true);}
    finally {busy=false;}
  }
  for (const [action,label] of [["reveal","Open file location"],["folder","Open save folder"]]) {
    const li=document.createElement("li"), a=document.createElement("a");
    li.id="qbe-"+action;
    a.href="#qbe-"+action;
    const icon=document.createElement("span");
    icon.textContent=action==="reveal"?"↗":"▣";
    icon.style.cssText="display:inline-block;width:16px;margin-right:5px;text-align:center;color:inherit;font-weight:700";
    a.append(icon,document.createTextNode(" "+label));
    li.append(a);
    li.addEventListener("click",e=>{
      e.preventDefault();
      e.stopPropagation();
      if (!e.isTrusted) return;
      menu.classList.remove("visible");
      const item=hash;hash="";
      open(item,action);
    });
    anchor.before(li);
  }
})();
