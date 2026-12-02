import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {inworldEnabled} from './inworld.mjs';
import {createTtsResponse} from './tts-route.mjs';
import {COACH_SYSTEM_PROMPT} from './coach-prompt.mjs';
import {COACH_VOICE,coachVoiceStyle,HINDI_SPEECH_MODEL,validateSpeechAudio} from './coach-voice.mjs';
import {authEnabled,authRequired,googleAuthEnabled,checkQuota,consumeQuota,quotaStatus} from './ai-quota.mjs';
import {openRouterEnabled,openRouterCoach,openRouterTranscribe,openRouterSpeak} from './openrouter.mjs';

const openaiKey=()=>process.env.OPENAI_API_KEY;
const geminiKey=()=>process.env.GEMINI_API_KEY;
const json=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body));};
async function body(req,max=2_100_000){
 let size=0,chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>max)throw Error('Request too large');chunks.push(chunk);}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function api(path,options){
 const response=await fetch('https://api.openai.com/v1/'+path,{...options,headers:{Authorization:`Bearer ${openaiKey()}`,...options.headers},signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error(`AI service returned ${response.status}`);
 return response.json();
}
async function gemini(path,payload){
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/'+path,{method:'POST',headers:{'x-goog-api-key':geminiKey(),'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(45000)});
 if(!response.ok){const detail=await response.json().catch(()=>({}));throw Object.assign(Error(`Gemini service returned ${response.status}: ${String(detail.error?.message||'Unknown provider error').slice(0,240)}`),{status:response.status===429?503:response.status,providerStatus:response.status});}
 return response.json();
}
const interactionText=result=>String(result.output_text||result.steps?.flatMap(step=>step.content||[]).filter(part=>part.type==='text').map(part=>part.text).join(' ')||'').trim();
async function geminiCoach(context){
 const result=await gemini(`models/${process.env.GEMINI_COACH_MODEL||'gemini-3.5-flash-lite'}:generateContent`,{systemInstruction:{parts:[{text:COACH_SYSTEM_PROMPT}]},contents:[{role:'user',parts:[{text:JSON.stringify(context)}]}],generationConfig:{maxOutputTokens:350,temperature:0.8,responseMimeType:'application/json'}});
 return String(result.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join(' ')||'').trim();
}
export function coachReply(raw,language='en'){
 let result;
 try{result=JSON.parse(String(raw).replace(/^```(?:json)?\s*|\s*```$/g,''));}catch{result={displayText:raw};}
 const clean=value=>{
  const sentences=String(value||'').replace(/[*_`#]/g,'').replace(/\s+/g,' ').trim().split(/(?<=[.!?।])\s+/);
  const lastQuestion=sentences.findLastIndex(sentence=>sentence.includes('?'));
  return sentences.filter((sentence,index)=>index===lastQuestion||!sentence.includes('?')).join(' ').slice(0,600);
 };
 const text=clean(result.displayText||result.text||raw);

 const card = result.actionCard;
 const validCard = card && typeof card.title === 'string' && card.title.trim()
  && Array.isArray(card.steps) && card.steps.length === 3
  && card.steps.every(step => typeof step === 'string' && step.trim()
   && step.trim().split(/\s+/).length <= 12 && !/[\u0900-\u097f]/.test(step));
 return {text, speechText:text, ...(validCard ? {actionCard:{title:card.title.slice(0,80),steps:card.steps.map(step=>step.trim())}} : {})};
}
function safetyReply(context){
 if(/\b(concussion|head injury|head hit|hit (?:my|the) head|severe pain|fracture|bleeding|behosh|chakkar|sar pe lagi|bahut dard)\b/i.test(context.message)){const text=context.language==='hi'?'Abhi practice rok do. Parent ya coach ko batao aur doctor se check karvao. Kya tum safe jagah par ho?':'Stop practice now. Tell a parent or coach and get medical help. Are you somewhere safe?';return {text,speechText:text};}
 return null;
}
function repeatedCoachReply(reply,context){
 const normalize=value=>String(value||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const earlier=[context.previousReply,...context.conversation.map(turn=>turn.coach)].filter(Boolean);
 const question=text=>text.match(/[^.!?]*\?\s*$/)?.[0]||'';
 const cue=text=>text.slice(0,text.length-question(text).length).trim();
 const words=text=>new Set(normalize(text).split(' ').filter(word=>word.length>2&&!/^(the|and|you|your|did|does|what|where|when|with|from|this|that|have|are|can|will|tum|abhi|kya|hai|hain|aur|mein|par|kar|rahe|rahi|bhi|kaise)$/.test(word)).map(word=>word.length>5&&word.endsWith('ing')?word.slice(0,-3):word.length>4&&word.endsWith('ed')?word.slice(0,-2):word.length>4&&word.endsWith('s')&&!word.endsWith('ss')?word.slice(0,-1):word));
 const overlap=(a,b,min)=>{const first=words(a),second=words(b),shared=[...first].filter(word=>second.has(word)).length;return first.size>=min&&second.size>=min&&shared>=min&&shared/Math.min(first.size,second.size)>=0.7;};
 return earlier.some(text=>normalize(text)===normalize(reply.text)||overlap(question(reply.text),question(text),2)||overlap(cue(reply.text),cue(text),4));
}
function coachingGuide(message,conversation=[]){
 let value=message.toLowerCase();
 const continuingBowling=/\b(nishaan|target|short|pace|speed|length|yorker)\b/.test(value);
 const changingTopic=/\b(bat|batting|drive|catch|fielding|fitness|diet|food|wicketkeeping)\b/.test(value);
 if(!value.includes('yorker')&&continuingBowling&&!changingTopic&&conversation.some(turn=>/\byorker\b/i.test(turn.player)))value='yorker '+value;
 if(value.includes('yorker')&&/nishaan.*pehle|before.*target/.test(value))value='short '+value;
 if(/\byorker\b/.test(value)&&/\b(short|chhoti|choti|peeche)\b/.test(value))return 'The player says a yorker lands short. Acknowledge any target already tried. Mark the intended landing area near the batter’s toes at the batting crease with flat chalk, not another object. Keep run-up and pace stable for six balls and count short, on-target, and full-toss landings. When control is good slowly but lost at full pace, practise at a comfortable intermediate pace first and increase tempo gradually after repeatable target hits. Do not guess their release timing, diagnose wrist faults or prescribe a new bowling action.';
 if(/\b(yorker|bowling)\b/.test(value)&&/\b(speed|fast|pace|tez)\b/.test(value))return 'Address both pace and yorker accuracy. Start with a repeatable run-up rhythm, then six balls at a flat target near the batter’s toes. Count target hits. Increase tempo gradually only after line and length stay controlled; do not tell them to force the arm or change the action.';
 if(/\b(bat|batting)\b/.test(value)&&/\b(late|timing|full)\b/.test(value))return 'For late bat contact on a full ball, suggest six gentle underarm feeds from a partner. Prepare the bat early, play with a short straight swing, and note whether contact happens near the front pad under the head. Do not assert a backlift or footwork fault from text alone.';
 return '';
}
async function geminiTranscribe(encoded,mime){
 const model=process.env.GEMINI_TRANSCRIBE_MODEL||'gemini-3.5-transcribe';
 const result=await gemini('interactions',{model:model.startsWith('models/')?model:`models/${model}`,input:[{type:'audio',data:encoded,mime_type:mime.split(';')[0]==='audio/mp4'?'audio/m4a':mime.split(';')[0]}]});
 return interactionText(result);
}
export async function geminiSpeak(text,language){
 const model=language==='hi'?HINDI_SPEECH_MODEL:(process.env.GEMINI_TTS_MODEL||HINDI_SPEECH_MODEL);
 const voice=language==='hi'?COACH_VOICE:(process.env.GEMINI_TTS_VOICE||COACH_VOICE);
 const payload={model,input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style:coachVoiceStyle(language)}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice}]}};
 // Keep the same model and speaker on every turn, including after rate limits.
 const result=await gemini('interactions',payload);
 const audio=result.steps?.flatMap(step=>step.content||[]).filter(part=>part.type==='audio'&&part.data).at(-1);
 if(!audio)throw Error('Gemini returned no audio');
 const bytes=validateSpeechAudio(Buffer.from(audio.data,'base64'),'wav');
 console.info('[coach-voice]',JSON.stringify({provider:'gemini',model,voice,language,bytes:bytes.length}));
 return bytes;
}
export async function handleApi(req,res,url){
 if(url.pathname==='/api/config'&&req.method==='GET'){
  const available=!authRequired()||authEnabled();
  json(res,200,{aiEnabled:available&&!!(openRouterEnabled()||geminiKey()||openaiKey()),voiceEnabled:available&&!!(inworldEnabled()||openRouterEnabled()||geminiKey()),authEnabled:authEnabled(),googleAuthEnabled:await googleAuthEnabled(),supabaseUrl:authEnabled()?process.env.SUPABASE_URL:undefined,supabasePublishableKey:authEnabled()?process.env.SUPABASE_PUBLISHABLE_KEY:undefined});return true;
 }
 if(url.pathname==='/api/quota'){
  if(req.method!=='GET'){json(res,405,{error:'GET required'});return true;}
  try{json(res,200,await quotaStatus(req));}catch(err){json(res,err.status||503,{error:err.message});}return true;
 }
 if(!['/api/coach','/api/transcribe','/api/speak','/api/tts'].includes(url.pathname))return false;
 if(req.method!=='POST'){json(res,405,{error:'POST required'});return true;}
 if(authRequired()&&!authEnabled()){json(res,503,{error:'Sign-in service is not configured.'});return true;}
 if(!(openRouterEnabled()||geminiKey()||openaiKey()||inworldEnabled()&&['/api/speak','/api/tts'].includes(url.pathname))){json(res,503,{error:'AI is not configured on this server.'});return true;}
 try{
  const input=await body(req);
  if(url.pathname==='/api/speak'||url.pathname==='/api/tts'){
   if(inworldEnabled()){
    const controller=new AbortController();
    const closed=()=>{if(!res.writableFinished)controller.abort();};res.on('close',closed);
    try{const response=await createTtsResponse(req,input,controller.signal);res.writeHead(response.status,Object.fromEntries(response.headers));await pipeline(Readable.fromWeb(response.body),res);}
    finally{res.off('close',closed);}
    return true;
   }
   if(!(openRouterEnabled()||geminiKey())){json(res,503,{error:'AI voice is not configured.'});return true;}
   const text=String(input.text||'').trim().slice(0,600);
   if(!text){json(res,400,{error:'Text is required.'});return true;}
   if(authEnabled())await checkQuota(req,'speak');
   const language=input.language==='hi'?'hi':'en';
   let audio,voiceProvider;
   if(openRouterEnabled()){
    audio=await openRouterSpeak(text,language);voiceProvider='openrouter';
   }else {audio=await geminiSpeak(text,language);voiceProvider='gemini';}
   if(authEnabled())await consumeQuota(req,'speak');
   res.writeHead(200,{'Content-Type':voiceProvider==='openrouter'&&language!=='hi'?'audio/mpeg':'audio/wav','Content-Length':audio.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Voice-Provider':voiceProvider});res.end(audio);return true;
  }
  if(url.pathname==='/api/coach'){
   const message=String(input.message||'').trim().slice(0,500);
   if(!message){json(res,400,{error:'A message is required.'});return true;}
   if(authEnabled())await checkQuota(req,'coach');
   const p=input.profile||{};
   const conversation=(Array.isArray(input.conversation)?input.conversation:[]).slice(-4).map(turn=>({player:String(turn?.player||'').slice(0,250),coach:String(turn?.coach||'').slice(0,600)})).filter(turn=>turn.player&&turn.coach);
   const statedBall=/\b(leather|season[ -]?ball|red[ -]?ball)\b/i.test(message)?'leather':/\b(tennis|soft[ -]?ball|tape[ -]?ball)\b/i.test(message)?'tennis':null;
   const context={message,language:p.lang==='hi'?'hi':'en',age:['kid','youth','adult'].includes(p.age)?p.age:'adult',skill:['beginner','intermediate','advanced'].includes(p.skill)?p.skill:'beginner',ball:statedBall||(['tennis','leather','both'].includes(p.ball)?p.ball:'both'),mode:['fix','plan','match'].includes(input.mode)?input.mode:'fix',previousFocus:String(input.previousFocus||'').slice(0,60),previousReply:String(input.previousReply||'').slice(0,600),conversation,firstName:String(p.name||p.full_name||'').trim().split(/\s+/)[0].slice(0,24),gender:['male','female','other'].includes(p.gender)?p.gender:'other',activeDrill:String(input.activeDrill||'').slice(0,200),turnsCount:conversation.length+1,coachingGuide:coachingGuide(message,conversation)};
   const previousQuestions=[context.previousReply,...conversation.map(turn=>turn.coach)].filter(Boolean).map(text=>text.match(/[^.!?]*\?\s*$/)?.[0]?.trim()).filter(Boolean);
   context.askedQuestions=[...new Set(previousQuestions)];
   const safety=safetyReply(context);
   if(safety){json(res,200,safety);return true;}
   const generate=async(nextContext)=>{
    if(openRouterEnabled())return {text:(await openRouterCoach(nextContext)).text,provider:'openrouter'};
    if(geminiKey())return {text:await geminiCoach(nextContext),provider:'gemini'};
    const answer=await api('responses',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',instructions:COACH_SYSTEM_PROMPT,input:JSON.stringify(nextContext),max_output_tokens:350,store:false})});
    return {text:answer.output?.flatMap(item=>item.content||[]).filter(part=>part.type==='output_text').map(part=>part.text).join(' ').trim(),provider:'openai'};
   };
   let generated=await generate(context);
   let reply=coachReply(generated.text,context.language);
   if(repeatedCoachReply(reply,context)){
    const rejectedReply=reply.text;
    generated=await generate({...context,rejectedReply,retryInstruction:'This reply repeated an earlier cue or question. Respond to the current player message with a new concrete drill adjustment and a different diagnostic question.'});
    reply=coachReply(generated.text,context.language);
   }
   if(repeatedCoachReply(reply,context)&&generated.provider==='openrouter'&&geminiKey()){
    generated={text:await geminiCoach({...context,rejectedReply:reply.text,retryInstruction:'Give a new coaching step and a different question. The earlier response repeated the conversation.'}),provider:'gemini'};
    reply=coachReply(generated.text,context.language);
   }
   if(repeatedCoachReply(reply,context))throw Object.assign(Error('Coach repeated an earlier reply. Please try again.'),{status:503});
   if(!reply.text)throw Error('AI returned no coaching text');
   const safeReply={...reply};
   const quota=authEnabled()?await consumeQuota(req,'coach'):null;
   json(res,200,{...safeReply,source:generated.provider,...(quota?{remainingToday:quota.remaining,dailyLimit:quota.limit}: {})});return true;
  }
  const mime=String(input.mime||'');
  const encoded=String(input.audio||'');
  if(!/^(audio\/webm|audio\/ogg|audio\/mp4|audio\/mpeg|audio\/wav)(;|$)/.test(mime)||encoded.length>2_000_000||!encoded){json(res,400,{error:'Unsupported or oversized recording.'});return true;}
  const bytes=Buffer.from(encoded,'base64');
  if(bytes.length>1_500_000){json(res,413,{error:'Recording is too large.'});return true;}
  if(authEnabled())await checkQuota(req,'transcribe');
  let text;
  if(openRouterEnabled())text=(await openRouterTranscribe(encoded,mime)).text;
  else if(geminiKey())text=await geminiTranscribe(encoded,mime);
  else {const extension=mime.includes('webm')?'webm':mime.includes('ogg')?'ogg':mime.includes('mp4')?'mp4':mime.includes('wav')?'wav':'mp3';const form=new FormData();form.append('model','gpt-transcribe');form.append('file',new Blob([bytes],{type:mime}),`voice.${extension}`);const transcript=await api('audio/transcriptions',{method:'POST',body:form});text=transcript.text;}
  const transcript=String(text||'').trim().slice(0,500);
  if(!transcript)throw Object.assign(Error('No speech heard. Please try again.'),{status:503});
  if(authEnabled())await consumeQuota(req,'transcribe');
  json(res,200,{text:transcript});return true;
 }catch(err){if(res.headersSent){res.destroy?.();return true;}console.error('[coach-api]',url.pathname,err.message);const status=err.status|| (err.message==='Request too large'?413:502);json(res,status,{error:err.providerStatus?'AI service unavailable. Please try again.':[401,429,503,413].includes(status)?err.message:'AI request failed. Please try again.',...(status===429?{remainingToday:0,dailyLimit:err.limit,resetAt:err.resetAt}:{})});return true;}
}
