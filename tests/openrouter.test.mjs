import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OPENROUTER_MODELS,openRouterCoach,openRouterTranscribe,openRouterSpeak} from '../tools/openrouter.mjs';

test('OpenRouter routes coaching, transcription and speech with a server-only key',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 const requests=[];
 const wav=Buffer.alloc(44);wav.write('RIFF');wav.write('WAVE',8);
 globalThis.fetch=async(url,options)=>{
  requests.push({url:String(url),headers:options.headers,body:JSON.parse(options.body)});
  if(String(url).endsWith('/chat/completions'))return new Response(JSON.stringify({choices:[{message:{content:'{"displayText":"Keep your head steady. Where did it land?"}'}}],usage:{total_tokens:50}}));
  if(String(url).endsWith('/audio/transcriptions'))return new Response(JSON.stringify({text:'Meri yorker short pad rahi hai',usage:{cost:0.001}}));
  return new Response(wav,{headers:{'Content-Type':'audio/wav'}});
 };
 const coach=await openRouterCoach({message:'My yorker is short',language:'hi'});
 const transcript=await openRouterTranscribe('UklGRg==','audio/wav');
 const audio=await openRouterSpeak('Try one fuller ball.','hi');
 assert.match(coach.text,/head steady/);
 assert.equal(transcript.text,'Meri yorker short pad rahi hai');
 assert.equal(audio.toString('ascii',0,4),'RIFF');
 assert.deepEqual(requests.map(req=>req.body.model),[OPENROUTER_MODELS.coach,OPENROUTER_MODELS.transcribe,OPENROUTER_MODELS.speak]);
 assert.ok(requests.every(req=>req.headers.Authorization==='Bearer test-server-secret'));
 assert.equal(requests[1].body.input_audio.format,'wav');
 assert.equal(requests[2].body.response_format,'wav');
 assert.equal(requests[2].body.voice,'Puck');
 assert.match(requests[2].body.instructions,/vary the emphasis.*real curiosity/);
 assert.ok(!JSON.stringify(requests.map(req=>req.body)).includes('test-server-secret'));
});

test('Devanagari transcription is normalized to readable Roman Hinglish',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 let calls=0;
 globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify(calls===1?{text:'मेरी यॉर्कर शॉर्ट पड़ रही है।'}:{choices:[{message:{content:'Meri yorker short pad rahi hai.'}}]}));};
 const result=await openRouterTranscribe('UklGRg==','audio/wav');
 assert.equal(result.text,'Meri yorker short pad rahi hai.');
 assert.equal(calls,2);
});
