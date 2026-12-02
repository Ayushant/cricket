import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OPENROUTER_MODELS,openRouterCoach,openRouterTranscribe,openRouterSpeak} from '../tools/openrouter.mjs';

test('OpenRouter routes coaching, transcription and speech with a server-only key',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 const requests=[];
 const wav=Buffer.alloc(120);wav.write('RIFF');wav.write('WAVE',8);
 globalThis.fetch=async(url,options)=>{
  requests.push({url:String(url),headers:options.headers,body:JSON.parse(options.body)});
  if(String(url).endsWith('/chat/completions'))return new Response(JSON.stringify({choices:[{message:{content:'{"displayText":"Keep your head steady. Where did it land?"}'}}],usage:{total_tokens:50}}));
  if(String(url).endsWith('/audio/transcriptions'))return new Response(JSON.stringify({text:'Meri yorker short pad rahi hai',usage:{cost:0.001}}));
  return new Response(wav,{headers:{'Content-Type':'audio/mpeg'}});
 };
 const coach=await openRouterCoach({message:'My yorker is short',language:'hi'});
 const transcript=await openRouterTranscribe('UklGRg==','audio/wav');
 const audio=await openRouterSpeak('Chhe gend daalo.','hi');
 assert.match(coach.text,/head steady/);
 assert.equal(transcript.text,'Meri yorker short pad rahi hai');
 assert.equal(audio.toString('ascii',0,4),'RIFF');
 assert.deepEqual(requests.map(req=>req.body.model),[OPENROUTER_MODELS.coach,OPENROUTER_MODELS.transcribe,OPENROUTER_MODELS.hindiSpeak]);
 assert.ok(requests.every(req=>req.headers.Authorization==='Bearer test-server-secret'));
 assert.equal(requests[1].body.input_audio.format,'wav');
 assert.equal(requests[2].body.response_format,'wav');
 assert.equal(requests[2].body.voice,'Puck');
 assert.match(requests[2].body.instructions,/native, everyday Indian Hindi/);
 assert.equal(requests[2].body.input,'Chhe gend daalo.');
 assert.equal(requests[0].body.response_format.type,'json_schema');
 assert.deepEqual(requests[2].body.provider.only,['google-ai-studio']);
 assert.equal(requests[2].body.provider.allow_fallbacks,false);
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

test('an oversized reply is shortened independently while preserving its action card',async t=>{
 const oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;});
 const requests=[];
 const original='Ayushant, '+Array(45).fill('steady').join(' ')+'. Where did it land?';
 const shortened='Ayushant, one good yorker gives us a starting point. Keep a comfortable pace and aim at the same flat target for six deliveries. How many land near it this time?';
 const actionCard={title:'Yorker control',steps:['Use a flat target','Keep the same pace','Count six landing spots']};
 globalThis.fetch=async(_url,options)=>{
  requests.push(JSON.parse(options.body));
  const answer=requests.length===1?{displayText:original,actionCard}:{displayText:shortened};
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(answer)}}]}));
 };
 const answer=JSON.parse((await openRouterCoach({message:'My yorker is short',conversation:[{player:'Earlier context',coach:'Old reply'}]})).text);
 assert.equal(requests.length,2);
 assert.equal(answer.displayText,shortened);
 assert.deepEqual(answer.actionCard,actionCard);
 assert.doesNotMatch(requests[1].messages[1].content,/Earlier context/);
 assert.ok(answer.displayText.split(/\s+/).length<=40);
});

test('consecutive Hindi replies use one model, voice and pronunciation direction',async t=>{
 const oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;});
 const requests=[];
 const wav=Buffer.alloc(120);wav.write('RIFF');wav.write('WAVE',8);
 globalThis.fetch=async(_url,options)=>{requests.push(JSON.parse(options.body));return new Response(wav);};
 await openRouterSpeak('Chhe gend nishaan par daalo.','hi');
 await openRouterSpeak('Ab pace thoda badhao.','hi');
 assert.deepEqual(requests.map(r=>r.input),['Chhe gend nishaan par daalo.','Ab pace thoda badhao.']);
 assert.ok(requests.every(r=>r.model===OPENROUTER_MODELS.hindiSpeak&&r.voice==='Puck'));
 assert.ok(requests.every(r=>r.instructions===requests[0].instructions&&r.provider.allow_fallbacks===false));
 assert.match(requests[0].instructions,/arm is pronounced aarm/);
});


test('OpenRouter request-budget errors retain their cause without claiming the key is empty',async t=>{
 const oldFetch=globalThis.fetch;t.after(()=>{globalThis.fetch=oldFetch;});
 globalThis.fetch=async()=>new Response(JSON.stringify({error:{metadata:{reason:'weight_exceeds_budget',limit_source:'openrouter_credits'}}}),{status:402});
 await assert.rejects(openRouterSpeak('Chhe gend daalo.','hi'),error=>error.status===503&&error.providerStatus===402&&error.providerReason==='weight_exceeds_budget'&&error.limitSource==='openrouter_credits'&&/request estimate/.test(error.message));
});
