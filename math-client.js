/* Calculus Studio — browser transport only. No solver or private key. */
(function(root){
  'use strict';
  const ENDPOINT='https://script.google.com/macros/s/AKfycbxO0Acx0AgrXt02kk0l64kHrAvo-WvMLq0IwMEbjmBMkPxs6-6hoUzmd3ebLlb5LOgv/exec';
  let session=null, generation=0;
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
  function logout(){generation++;session=null;}
  function active(){return !!(session&&session.expiresAt>Date.now());}
  function status(){return active()?{access:session.access,expiresAt:session.expiresAt,remaining:session.remaining}:null;}
  function accept(data,access,g){
    if(g!==generation)throw error('ABORTED','نشست تغییر کرده است.');
    if(!data||typeof data.token!=='string'||!Number.isFinite(data.expiresAt)||data.expiresAt<=Date.now())throw error('INVALID_REPLY','نشست معتبر دریافت نشد.');
    session={token:data.token,access,expiresAt:data.expiresAt,remaining:Number.isSafeInteger(data.remaining)?data.remaining:null};
    return status();
  }
  async function openLicense(license,signal){
    logout();const g=generation;
    return accept(await request('mathLicenseOpen',{license:String(license).trim()},signal),'paid',g);
  }
  async function startTrial(email,signal){
    return request('mathTrialStart',{email:String(email).trim()},signal);
  }
  async function verifyTrial(email,code,signal){
    logout();const g=generation;
    return accept(await request('mathTrialVerify',{email:String(email).trim(),code:String(code).trim()},signal),'trial',g);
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
    if(!active()){logout();throw error('ACCESS_DENIED','ابتدا وارد شوید یا مجوز را فعال کنید.');}
    const s=session,g=generation;
    try{
      const data=await request(action,{model,...extra,access:s.access,token:s.token},signal);
      if(g!==generation||session!==s)throw error('ABORTED','نشست تغییر کرده است.');
      if(!data||!data.result||data.result.transportVersion!==1)throw error('INVALID_REPLY','ساختار نتیجه معتبر نیست.');
      if(Number.isSafeInteger(data.remaining))s.remaining=data.remaining;
      return {result:revive(data.result),remaining:s.remaining};
    }catch(e){if(e.code==='ACCESS_DENIED'&&session===s)logout();throw e;}
  }
  root.PortalMathClient=Object.freeze({status,logout,openLicense,startTrial,verifyTrial,calculate:(model,signal)=>compute('mathCalculate',model,{},signal),graph:(model,frame,signal)=>compute('mathGraph',model,{frame},signal)});
})(window);
