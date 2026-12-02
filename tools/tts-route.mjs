import {authEnabled,authRequired,checkQuota,consumeQuota} from './ai-quota.mjs';
import {inworldSpeech,inworldVoice,INWORLD_MODEL,INWORLD_DELIVERY,INWORLD_VOICE_VERSION,sanitizeSpokenText} from './inworld.mjs';

// Shared by the deployed Vercel Node endpoint and the Next.js route adapter.
export async function createTtsResponse(req,input,signal){
 const controller=new AbortController();
 const cancel=()=>controller.abort();
 signal?.addEventListener('abort',cancel,{once:true});
 if(signal?.aborted)cancel();
 let iterator;
 try{
  if(authRequired()&&!authEnabled())throw Object.assign(Error('Sign-in service is not configured.'),{status:503});
  const text=sanitizeSpokenText(input.text);
  if(!text)throw Object.assign(Error('Text is required.'),{status:400});
  if(authEnabled())await checkQuota(req,'speak');
  iterator=inworldSpeech(text,{signal:controller.signal,language:input.language==='hi'?'hi':'en'});
  const first=await iterator.next();
  if(authEnabled())await consumeQuota(req,'speak');
  let bytes=first.value.length;
  const clean=()=>signal?.removeEventListener('abort',cancel);
  const stream=new ReadableStream({
   start(output){output.enqueue(first.value);},
   async pull(output){
    try{const next=await iterator.next();if(next.done){clean();console.info('[coach-voice]',JSON.stringify({provider:'inworld',model:INWORLD_MODEL,voice:inworldVoice(),delivery:INWORLD_DELIVERY,language:input.language==='hi'?'hi-IN':'en-IN',version:INWORLD_VOICE_VERSION,bytes}));output.close();}else{bytes+=next.value.length;output.enqueue(next.value);}}
    catch{clean();cancel();console.error('[coach-voice] Inworld stream interrupted');output.error(Error('Voice stream interrupted'));}
   },
   async cancel(){clean();controller.abort();await iterator.return().catch(()=>{});}
  });
  return new Response(stream,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Voice-Provider':'inworld','X-Voice-ID':inworldVoice(),'X-Voice-Version':INWORLD_VOICE_VERSION,'X-Accel-Buffering':'no'}});
 }catch(error){
  signal?.removeEventListener('abort',cancel);cancel();await iterator?.return().catch(()=>{});
  console.error('[coach-voice]',error.providerStatus?`Inworld HTTP ${error.providerStatus}`:error.status?`Voice request ${error.status}`:'Inworld synthesis unavailable');
  const status=error.status||503;
  return Response.json({error:[400,401,429].includes(status)?error.message:'Coach voice is temporarily unavailable. Please retry.',...(status===429?{remainingToday:0,dailyLimit:error.limit,resetAt:error.resetAt}:{})},{status,headers:{'Cache-Control':'no-store'}});
 }
}

export async function handleTtsRequest(request){
 try{
  const raw=await request.text();if(raw.length>2100)return Response.json({error:'Request too large'},{status:413});
  return createTtsResponse({headers:Object.fromEntries(request.headers)},JSON.parse(raw),request.signal);
 }catch{return Response.json({error:'Invalid voice request'},{status:400});}
}
