/* Calculus Studio — browser transport only. No solver or private key. */
(function(root){
  'use strict';
  const ENDPOINT='https://script.google.com/macros/s/AKfycbxO0Acx0AgrXt02kk0l64kHrAvo-WvMLq0IwMEbjmBMkPxs6-6hoUzmd3ebLlb5LOgv/exec';
  function error(code,message){const e=new Error(message);e.code=code;return e;}
  function requestId(){
    if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function request(action,fields={},signal){
    const id=requestId(),c=new AbortController(),abort=()=>c.abort();
    const timer=setTimeout(abort,120000);
    if(signal){if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});}
    try{
      let response;
      try{
        response=await fetch(ENDPOINT,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',cache:'no-store',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({...fields,apiVersion:1,tool:'calc',action,requestId:id}),signal:c.signal});
      }catch(e){throw error(c.signal.aborted?'ABORTED':'NETWORK_ERROR',c.signal.aborted?'درخواست متوقف شد یا زمان پاسخ سرور پایان یافت.':'ارتباط با سرور برقرار نشد.');}
      if(!response.ok)throw error('HTTP_ERROR','سرور پاسخ معتبر نداد.');
      let r;
      try{r=await response.json();}catch(e){throw error('INVALID_REPLY','پاسخ سرور قابل خواندن نیست.');}
      if(!r||r.apiVersion!==1||r.tool!=='calc'||r.requestId!==id||typeof r.ok!=='boolean')throw error('INVALID_REPLY','پاسخ سرور با درخواست مطابقت ندارد.');
      if(!r.ok)throw error(typeof r.code==='string'?r.code:'SERVER_ERROR',typeof r.message==='string'?r.message:'انجام عملیات ممکن نشد.');
      return r.data;
    }finally{clearTimeout(timer);if(signal)signal.removeEventListener('abort',abort);}
  }
  function revive(x){
    if(Array.isArray(x))return x.map(revive);
    if(x&&typeof x==='object'){
      if(Object.keys(x).length===1&&Object.prototype.hasOwnProperty.call(x,'$mathNumber')){
        if(x.$mathNumber==='Infinity')return Infinity;
        if(x.$mathNumber==='-Infinity')return -Infinity;
        if(x.$mathNumber==='NaN')return NaN;
        throw error('INVALID_REPLY','عدد نامعتبر در پاسخ سرور.');
      }
      return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,revive(v)]));
    }
    return x;
  }
  async function compute(action,model,extra,signal){
    const data=await request(action,{model,...extra},signal);
    if(!data||!data.result||data.result.transportVersion!==1)throw error('INVALID_REPLY','ساختار نتیجه معتبر نیست.');
    return {result:revive(data.result)};
  }
  root.PortalMathClient=Object.freeze({calculate:(model,signal)=>compute('mathCalculate',model,{},signal),graph:(model,frame,signal)=>compute('mathGraph',model,{frame},signal)});
})(window);
