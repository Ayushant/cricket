// Begin MP3 playback as HTTP bytes arrive when the browser supports MSE MP3.
// Other browsers retain the identical generated voice via complete-clip playback.
export async function receiveSpeech(response,{signal,onAudio,onPlaying,onEnded}={}){
 const Source=window.MediaSource;
 if(!response.headers.get('content-type')?.includes('audio/mpeg')||!Source?.isTypeSupported?.('audio/mpeg'))return {blob:await response.blob(),played:false};
 const media=new Source(),mediaUrl=URL.createObjectURL(media),clip=new Audio(mediaUrl);
 let buffer,played=false,usable=true,settled=false,playAttempt=null;
 const cleanup=()=>{if(settled)return;settled=true;clip.pause();URL.revokeObjectURL(mediaUrl);};
 onAudio?.(clip,cleanup);
 clip.addEventListener('playing',()=>onPlaying?.());
 clip.addEventListener('ended',()=>{cleanup();onEnded?.();});
 const event=(target,name)=>new Promise((resolve,reject)=>{
  const clear=()=>{target.removeEventListener(name,done);target.removeEventListener('error',fail);signal?.removeEventListener('abort',abort);};
  const done=()=>{clear();resolve();},fail=()=>{clear();reject(Error('Voice playback failed'));},abort=()=>{clear();reject(new DOMException('Voice cancelled','AbortError'));};
  if(signal?.aborted){abort();return;}target.addEventListener(name,done,{once:true});target.addEventListener('error',fail,{once:true});signal?.addEventListener('abort',abort,{once:true});
 });
 const chunks=[];let size=0;
 try{
  await event(media,'sourceopen');buffer=media.addSourceBuffer('audio/mpeg');
  for await(const chunk of response.body){
   if(signal?.aborted)throw new DOMException('Voice cancelled','AbortError');
   size+=chunk.length;if(size>2_000_000)throw Error('Voice response too large');chunks.push(chunk);
   if(usable){
    try{const updated=event(buffer,'updateend');buffer.appendBuffer(chunk);await updated;if(!playAttempt)playAttempt=clip.play().then(()=>{played=true;},()=>{usable=false;cleanup();});}
    catch(error){if(signal?.aborted||played)throw error;usable=false;played=false;cleanup();}
   }
  }
  if(!size)throw Error('Voice response empty');
  if(usable&&media.readyState==='open')media.endOfStream();
  if(playAttempt)await playAttempt;
  return {blob:new Blob(chunks,{type:'audio/mpeg'}),played};
 }catch(error){cleanup();throw error;}
}
