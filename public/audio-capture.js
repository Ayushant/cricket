function base64(bytes){
 let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(binary);
}

export function pcm16Wav(buffer,targetRate=16000){
 const sourceRate=buffer.sampleRate;
 const count=Math.floor(buffer.length*targetRate/sourceRate);
 if(!sourceRate||!count)throw Error('Empty recording');
 const bytes=new Uint8Array(44+count*2),view=new DataView(bytes.buffer);
 const word=(offset,value)=>view.setUint32(offset,value,true),short=(offset,value)=>view.setUint16(offset,value,true);
 for(const [offset,label] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<4;i++)bytes[offset+i]=label.charCodeAt(i);
 word(4,bytes.length-8);word(16,16);short(20,1);short(22,1);word(24,targetRate);word(28,targetRate*2);short(32,2);short(34,16);word(40,count*2);
 const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
 if(!channels.length)throw Error('Empty recording');
 for(let i=0;i<count;i++){
  const position=i*sourceRate/targetRate,left=Math.floor(position),right=Math.min(left+1,buffer.length-1),fraction=position-left;
  let sample=0;for(const channel of channels)sample+=channel[left]*(1-fraction)+channel[right]*fraction;
  sample=Math.max(-1,Math.min(1,sample/channels.length));
  view.setInt16(44+i*2,Math.round(sample<0?sample*32768:sample*32767),true);
 }
 return bytes;
}

export async function recordingPayload(chunks,mime){
 const blob=new Blob(chunks,{type:mime});
 if(blob.size<100)throw Error('Empty recording');
 const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(Context){
  const context=new Context();
  try{
   const decoded=await context.decodeAudioData(await blob.arrayBuffer());
   return {audio:base64(pcm16Wav(decoded)),mime:'audio/wav'};
  }catch{}finally{await context.close?.().catch(()=>{});}
 }
 return {audio:base64(new Uint8Array(await blob.arrayBuffer())),mime};
}
