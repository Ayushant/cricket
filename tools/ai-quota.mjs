const base=()=>String(process.env.SUPABASE_URL||'').replace(/\/$/,'');
const key=()=>process.env.SUPABASE_PUBLISHABLE_KEY||'';
export const authEnabled=()=>!!(base()&&key());
export const authRequired=()=>!!process.env.VERCEL||process.env.REQUIRE_AUTH==='true';

export async function googleAuthEnabled(){
 if(!authEnabled()||process.env.GOOGLE_AUTH_ENABLED==='false')return false;
 try{
  const response=await fetch(base()+'/auth/v1/settings',{
   headers:{apikey:key()},signal:AbortSignal.timeout(3000)
  });
  if(!response.ok)return false;
  const settings=await response.json();
  return settings.external?.google===true;
 }catch{return false;}
}

function bearer(req){
 const match=/^Bearer ([A-Za-z0-9._-]+)$/.exec(String(req.headers.authorization||''));
 return match?.[1]||'';
}
async function supabase(path,token,options={}){
 const response=await fetch(base()+path,{...options,headers:{apikey:key(),Authorization:`Bearer ${token}`,...options.headers},signal:AbortSignal.timeout(10000)});
 if(response.status===401||response.status===403)throw Object.assign(Error('Sign in required'),{status:401});
 if(!response.ok)throw Object.assign(Error(`Usage service returned ${response.status}`),{status:503});
 return response.json();
}
export async function verifyPlayer(req){
 if(!authEnabled())throw Object.assign(Error('Sign-in service is not configured'),{status:503});
 const token=bearer(req);
 if(!token)throw Object.assign(Error('Sign in required'),{status:401});
 const user=await supabase('/auth/v1/user',token);
 if(!user?.id)throw Object.assign(Error('Sign in required'),{status:401});
 return {id:user.id,token};
}
export async function consumeQuota(req,kind){
 const player=await verifyPlayer(req);
 const result=await supabase('/rest/v1/rpc/cricbuddy_consume_ai_quota',player.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_kind:kind})});
 if(!result?.allowed)throw Object.assign(Error('Daily AI limit reached'),{status:429,limit:result?.limit||0,remaining:0,resetAt:result?.resetAt});
 return result;
}
export async function quotaStatus(req){
 const player=await verifyPlayer(req);
 const today=new Date().toISOString().slice(0,10);
 const rows=await supabase(`/rest/v1/cricbuddy_ai_usage?select=coach_count,transcribe_count,speak_count&user_id=eq.${encodeURIComponent(player.id)}&day=eq.${today}`,player.token);
 const row=rows?.[0]||{};
 return {coach:{limit:50,remaining:Math.max(0,50-(row.coach_count||0))},transcribe:{limit:60,remaining:Math.max(0,60-(row.transcribe_count||0))},speak:{limit:100,remaining:Math.max(0,100-(row.speak_count||0))},resetAt:new Date(Date.parse(today+'T00:00:00.000Z')+86400000).toISOString()};
}
export async function checkQuota(req,kind){
 const quota=await quotaStatus(req);
 const allowance=quota[kind];
 if(!allowance||allowance.remaining<=0)throw Object.assign(Error('Daily AI limit reached'),{status:429,limit:allowance?.limit||0,remaining:0,resetAt:quota.resetAt});
 return allowance;
}
