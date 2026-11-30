import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OPENROUTER_MODELS,openRouterCoach,normalizeHindiSpeech,openRouterHindiSpeech,openRouterTranscribe,openRouterSpeak} from '../tools/openrouter.mjs';

test('OpenRouter routes coaching, transcription and speech with a server-only key',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 const requests=[];
 const mp3=Buffer.alloc(120);mp3[0]=0xff;mp3[1]=0xf3;
 globalThis.fetch=async(url,options)=>{
  requests.push({url:String(url),headers:options.headers,body:JSON.parse(options.body)});
  if(String(url).endsWith('/chat/completions'))return new Response(JSON.stringify({choices:[{message:{content:'{"displayText":"Keep your head steady. Where did it land?"}'}}],usage:{total_tokens:50}}));
  if(String(url).endsWith('/audio/transcriptions'))return new Response(JSON.stringify({text:'Meri yorker short pad rahi hai',usage:{cost:0.001}}));
  return new Response(mp3,{headers:{'Content-Type':'audio/mpeg'}});
 };
 const coach=await openRouterCoach({message:'My yorker is short',language:'hi'});
 const transcript=await openRouterTranscribe('UklGRg==','audio/wav');
 const audio=await openRouterSpeak('छह गेंद डालो।','hi');
 assert.match(coach.text,/head steady/);
 assert.equal(transcript.text,'Meri yorker short pad rahi hai');
 assert.equal(audio[0],0xff);
 assert.deepEqual(requests.map(req=>req.body.model),[OPENROUTER_MODELS.coach,OPENROUTER_MODELS.transcribe,OPENROUTER_MODELS.hindiSpeak]);
 assert.ok(requests.every(req=>req.headers.Authorization==='Bearer test-server-secret'));
 assert.equal(requests[1].body.input_audio.format,'wav');
 assert.equal(requests[2].body.response_format,'mp3');
 assert.equal(requests[2].body.voice,'liam');
 assert.equal(requests[2].body.speed,1);
 assert.equal(requests[0].body.response_format.type,'json_object');
 assert.ok(!JSON.stringify(requests.map(req=>req.body)).includes('test-server-secret'));
});

test('Hindi speech conversion preserves the cricket words without Latin script',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 let sent;
 globalThis.fetch=async(_url,options)=>{sent=JSON.parse(options.body);return new Response(JSON.stringify({choices:[{message:{content:'बैट को सीधा रखो। अगली यॉर्कर कहाँ गिरी?'}}]}));};
 assert.equal(await openRouterHindiSpeech('Bat ko seedha rakho. Agli yorker kahan giri?'),'बैट को सीधा रखो। अगली यॉर्कर कहाँ गिरी?');
 assert.equal(sent.model,'openai/gpt-4.1-mini');
 assert.match(sent.messages[1].content,/Bat ko seedha rakho/);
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

test('Hindi drill counts use six deliveries with clear pronunciation',()=>{
 assert.equal(normalizeHindiSpeech('६ बॉल डालो। छे बॉल्स और 6 गेंदें।'),'छह गेंद डालो। छह गेंद और छह गेंद।');
 assert.equal(normalizeHindiSpeech('16 गेंद और ६० रन।'),'16 गेंद और ६० रन।');
});
