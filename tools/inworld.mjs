export const INWORLD_MODEL='inworld-tts-2';
export const INWORLD_DELIVERY='STABLE';
export const INWORLD_VOICE_VERSION='stable-hi-aarav-v1';
export const inworldEnabled=()=>!!process.env.INWORLD_API_KEY?.trim();
export const inworldVoice=()=>process.env.INWORLD_VOICE_ID?.trim()||'Aarav';
export const sanitizeSpokenText=text=>String(text||'').replace(/<[^>]*>/g,'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\ufeff]/g,' ').replace(/[*_`#]/g,'').replace(/\s+/g,' ').trim().slice(0,600);

// Inworld returns NDJSON, not raw MP3: decode each audio message separately.
export function inworldSpokenText(text,language='en'){
 // Fixed direction is interpreted by TTS-2, never displayed or spoken as content.
 // Hindi spellings disambiguate ambiguous Roman cricket words without rewriting the answer.
 const clean=sanitizeSpokenText(text).replace(/\[[^\]]*\]/g,'').trim();
 const words=language==='hi'?clean.replace(/\barm\b/gi,'आर्म').replace(/\bchhe\b/gi,'छह').replace(/\bbat\b/gi,'बैट'):clean;
 const direction=language==='hi'?'speak in clear conversational indian hindi with a warm relaxed light tone and steady pitch and pace':'speak in clear conversational indian english with a warm relaxed light tone and steady pitch and pace';
 return `[${direction}] ${words}`;
}

export async function* inworldSpeech(text,{signal,language='en'}={}){
 const apiKey=process.env.INWORLD_API_KEY?.trim();
 if(!apiKey)throw Object.assign(Error('Inworld voice is not configured'),{status:503});
 const response=await fetch('https://api.inworld.ai/tts/v1/voice:stream',{
  method:'POST',headers:{Authorization:`Basic ${apiKey}`,'Content-Type':'application/json'},
  body:JSON.stringify({text:inworldSpokenText(text,language),voice_id:inworldVoice(),model_id:INWORLD_MODEL,audio_config:{audio_encoding:'MP3',speaking_rate:1},delivery_mode:INWORLD_DELIVERY,language:language==='hi'?'hi-IN':'en-IN',enhance_generation:true}),
  signal:signal?AbortSignal.any([signal,AbortSignal.timeout(45000)]):AbortSignal.timeout(45000)
 });
 if(!response.ok)throw Object.assign(Error(`Inworld speech returned ${response.status}`),{status:503,providerStatus:response.status});
 if(!response.body)throw Error('Inworld returned no stream');
 const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',total=0,complete=false;
 function decode(line){
  if(!line.trim())return null;
  let message;try{message=JSON.parse(line);}catch{throw Error('Invalid Inworld stream message');}
  if(message.error||message.code&&message.code!==0)throw Error('Inworld synthesis failed');
  const encoded=message.result?.audioContent||message.result?.audio_content;
  if(!encoded)return null;
  if(typeof encoded!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('Invalid Inworld audio encoding');
  const bytes=Buffer.from(encoded,'base64');
  if(!total&&!(bytes.toString('ascii',0,3)==='ID3'||bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0))throw Error('Invalid Inworld MP3 stream');
  total+=bytes.length;if(total>2_000_000)throw Error('Inworld audio exceeds size limit');
  return bytes;
 }
 try{
  while(true){const {value,done}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});if(pending.length>3_000_000)throw Error('Inworld stream message too large');let index;while((index=pending.indexOf('\n'))>=0){const line=pending.slice(0,index);pending=pending.slice(index+1);const bytes=decode(line);if(bytes?.length)yield bytes;}}
  pending+=decoder.decode();const last=decode(pending);if(last?.length)yield last;
  if(!total)throw Error('Inworld returned no audio');complete=true;
 }finally{if(!complete)await reader.cancel().catch(()=>{});reader.releaseLock();}
}
