// SPDX-License-Identifier: GPL-3.0-only
"use strict";
browser.action.onClicked.addListener(()=>browser.runtime.openOptionsPage());
browser.runtime.onInstalled.addListener(e=>{
  if(e.reason==="install") browser.runtime.openOptionsPage();
});
browser.runtime.onMessage.addListener(async (msg,sender)=>{
  if(sender.id!==browser.runtime.id || !sender.tab || sender.frameId!==0) return;
  const {base,roots}=await browser.storage.local.get(["base","roots"]);
  if(!base || !sender.url.startsWith(base)) return;
  if(msg.action==="ready") return {base};
  if(!["reveal","folder"].includes(msg.action) || typeof msg.path!=="string" || msg.path.length>8192) return;
  const key=Object.keys(roots||{}).filter(k=>msg.path===k||msg.path.startsWith(k+"/"))
    .sort((a,b)=>b.length-a.length)[0];
  if(!key)return {ok:false,message:"No folder mapping matches this path. Check qBit Explorer settings."};
  try {
    return await browser.runtime.sendNativeMessage("local.qbit_explorer",{action:msg.action,path:msg.path,roots:{[key]:roots[key]}});
  } catch(e) {return {ok:false,message:"Check the Windows helper installation. "+e.message};}
});
