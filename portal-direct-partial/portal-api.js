/* Shared browser transport. No solver, license secrets or engineering formulas. */
(function(root){
 'use strict';
 const URL='https://script.google.com/macros/s/AKfycbxO0Acx0AgrXt02kk0l64kHrAvo-WvMLq0IwMEbjmBMkPxs6-6hoUzmd3ebLlb5LOgv/exec';
 async function request(tool,action,fields={},signal){
  const requestId=crypto.randomUUID();
  const body=Object.assign({},fields,{apiVersion:1,tool,action,requestId});
  const controller=new AbortController();const abort=()=>controller.abort();const timer=setTimeout(abort,120000);if(signal){if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});}
  try { let response;try{response=await fetch(URL,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),signal:controller.signal});}catch(e){throw Error(e.name==='AbortError'||e.name==='TimeoutError'?'زمان پاسخ سرور طولانی شد. دوباره تلاش کنید.':'ارتباط با سرور برقرار نشد. اینترنت را بررسی کنید.');}
  if(!response.ok)throw Error('سرور پاسخ معتبر نداد. دوباره تلاش کنید.');
  let reply;
  try{reply=await response.json();}catch(e){if(e.name==='AbortError')throw e;throw Error('پاسخ سرور قابل خواندن نیست.');}
  if(!reply||reply.requestId!==requestId||reply.apiVersion!==1||reply.tool!==tool)throw Error('پاسخ سرور با درخواست مطابقت ندارد.');
  if(!reply.ok)throw Error(reply.message||'انجام عملیات ممکن نشد.');
  return reply; } finally {clearTimeout(timer);if(signal)signal.removeEventListener('abort',abort);}
 }
 root.PortalApi=Object.freeze({request});
})(window);
