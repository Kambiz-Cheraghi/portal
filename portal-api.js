/* Shared browser transport. No solver, license secrets or engineering formulas. */
(function(root){
 'use strict';
 const URL='https://script.google.com/macros/s/AKfycbxO0Acx0AgrXt02kk0l64kHrAvo-WvMLq0IwMEbjmBMkPxs6-6hoUzmd3ebLlb5LOgv/exec';
 async function request(tool,action,fields={},signal){
  const requestId=crypto.randomUUID();
  const body=Object.assign({},fields,{apiVersion:1,tool,action,requestId});
  const response=await fetch(URL,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),signal});
  if(!response.ok)throw Error('سرور پاسخ معتبر نداد. دوباره تلاش کنید.');
  let reply;
  try{reply=await response.json();}catch(e){if(e.name==='AbortError')throw e;throw Error('پاسخ سرور قابل خواندن نیست.');}
  if(!reply||reply.requestId!==requestId||reply.apiVersion!==1||reply.tool!==tool)throw Error('پاسخ سرور با درخواست مطابقت ندارد.');
  if(!reply.ok)throw Error(reply.message||'انجام عملیات ممکن نشد.');
  return reply;
 }
 root.PortalApi=Object.freeze({request});
})(window);
