import assert from 'node:assert/strict';
import {test} from 'node:test';
import {pcm16Wav,recordingPayload} from '../public/audio-capture.js';

test('recorded audio becomes a 16 kHz mono WAV for Gemini',async()=>{
 const source={sampleRate:32000,length:3200,numberOfChannels:2,getChannelData:i=>new Float32Array(3200).fill(i?0.25:0.75)};
 const wav=pcm16Wav(source);
 assert.equal(String.fromCharCode(...wav.subarray(0,4)),'RIFF');
 assert.equal(String.fromCharCode(...wav.subarray(8,12)),'WAVE');
 assert.equal(new DataView(wav.buffer).getUint32(24,true),16000);
 assert.equal(new DataView(wav.buffer).getUint16(22,true),1);
 assert.equal(wav.length,3244);
 const previous=globalThis.AudioContext;
 globalThis.AudioContext=class{async decodeAudioData(){return source}async close(){}};
 try{
  const result=await recordingPayload([new Uint8Array(120)],'audio/mp4');
  assert.equal(result.mime,'audio/wav');
  assert.deepEqual(Buffer.from(result.audio,'base64'),Buffer.from(wav));
 }finally{if(previous)globalThis.AudioContext=previous;else delete globalThis.AudioContext;}
});
