import assert from 'node:assert/strict';
import {test} from 'node:test';
import {inworldSpeech,inworldSpokenText,sanitizeSpokenText} from '../tools/inworld.mjs';
import {createTtsResponse} from '../tools/tts-route.mjs';
const mp3=Buffer.from([0xff,0xfb,...Array(120).fill(1)]);
const message=bytes=>JSON.stringify({result:{audioContent:bytes.toString('base64')}});
function setup(t){
 const names=['INWORLD_API_KEY','INWORLD_VOICE_ID','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','VERCEL','REQUIRE_AUTH'];
 const old=Object.fromEntries(names.map(k=>[k,process.env[k]])),fetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=fetch;for(const k of names){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}});
 for(const k of names)delete process.env[k];process.env.INWORLD_API_KEY=' encoded-server-key ';process.env.INWORLD_VOICE_ID=' comfy-poppy-7588__ayuu ';
}
test('Inworld uses the exact fixed snake_case streaming payload and unchanged Basic credential',async t=>{
 setup(t);const calls=[];
 globalThis.fetch=async(url,options)=>{calls.push({url,options,body:JSON.parse(options.body)});return new Response(message(mp3)+'\n');};
 for(const text of ['Arm ki speed rakho.','Chhe gend daalo.']){
  const bytes=[];for await(const b of inworldSpeech(text,{language:'hi'}))bytes.push(b);assert.deepEqual(Buffer.concat(bytes),mp3);
 }
 assert.equal(calls.length,2);
 assert.ok(calls.every(c=>c.url==='https://api.inworld.ai/tts/v1/voice:stream'&&c.options.headers.Authorization==='Basic encoded-server-key'));
 assert.deepEqual(calls[0].body,{text:inworldSpokenText('Arm ki speed rakho.','hi'),voice_id:'comfy-poppy-7588__ayuu',model_id:'inworld-tts-2',audio_config:{audio_encoding:'MP3',speaking_rate:1},delivery_mode:'STABLE',language:'hi-IN',enhance_generation:true});
 assert.equal(calls[1].body.voice_id,calls[0].body.voice_id);
 assert.ok(calls.every(c=>c.body.model_id==='inworld-tts-2'&&c.body.delivery_mode==='STABLE'&&c.body.language==='hi-IN'&&c.body.enhance_generation===true));
});
test('NDJSON audio survives split lines, multiple messages and final line without newline',async t=>{
 setup(t);const raw=message(mp3)+'\r\n'+JSON.stringify({result:{usage:{processedCharactersCount:12}}})+'\n'+message(Buffer.from([2,3,4]));
 globalThis.fetch=async()=>new Response(new ReadableStream({start(c){for(let i=0;i<raw.length;i+=7)c.enqueue(new TextEncoder().encode(raw.slice(i,i+7)));c.close();}}));
 const chunks=[];for await(const b of inworldSpeech('Chhe gend.'))chunks.push(b);
 assert.deepEqual(Buffer.concat(chunks),Buffer.concat([mp3,Buffer.from([2,3,4])]));
});
test('HTTP 200 stream error is reported and never replaced by a different voice',async t=>{
 setup(t);let calls=0;globalThis.fetch=async()=>{calls++;return new Response(message(mp3)+'\n'+JSON.stringify({error:{code:8,message:'upstream'}}));};
 await assert.rejects(async()=>{for await(const _ of inworldSpeech('Chhe gend.')){}},/synthesis failed/);assert.equal(calls,1);
});
test('speech sanitizer removes markup and control characters while retaining Roman cricket words',()=>{
 assert.equal(sanitizeSpokenText('<b>Arm</b> ki **speed**\u0000 rakho. Chhe gend.'),'Arm ki speed rakho. Chhe gend.');
});
test('TTS response delivers its first MP3 bytes before upstream generation completes',async t=>{
 setup(t);let finish;
 globalThis.fetch=async()=>new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(message(mp3)+'\n'));finish=()=>{c.enqueue(new TextEncoder().encode(message(Buffer.from([2,3]))));c.close();};}}));
 const response=await createTtsResponse({headers:{}},{text:'Chhe gend.'});
 assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'audio/mpeg');assert.equal(response.headers.get('x-voice-provider'),'inworld');
 const reader=response.body.getReader();assert.deepEqual(Buffer.from((await reader.read()).value),mp3);finish();
 assert.deepEqual(Buffer.from((await reader.read()).value),Buffer.from([2,3]));assert.equal((await reader.read()).done,true);
});
test('Inworld HTTP failure returns a safe retry response without leaking upstream content',async t=>{
 setup(t);globalThis.fetch=async()=>new Response('secret upstream details',{status:401});
 const response=await createTtsResponse({headers:{}},{text:'Chhe gend.'});assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/secret|encoded-server-key/);
});
test('production TTS requires authentication before contacting Inworld',async t=>{
 setup(t);process.env.VERCEL='1';process.env.SUPABASE_URL='https://test.supabase.co';process.env.SUPABASE_PUBLISHABLE_KEY='public';let called=false;globalThis.fetch=async()=>{called=true;throw Error('unexpected');};
 const response=await createTtsResponse({headers:{}},{text:'Chhe gend.'});assert.equal(response.status,401);assert.equal(called,false);
});

test('the deployed Node TTS endpoint streams MP3 and prioritizes Inworld over other keys',async t=>{
 setup(t);
 const {createServer}=await import('node:http');const {handleApi}=await import('../tools/coach-api.mjs');const realFetch=globalThis.fetch;
 const calls=[];
 globalThis.fetch=async(url,options)=>{if(String(url).startsWith('http://127.0.0.1:'))return realFetch(url,options);calls.push(String(url));return new Response(message(mp3)+'\n');};
 const server=createServer((req,res)=>handleApi(req,res,new URL(req.url,'http://localhost')));await new Promise(ok=>server.listen(0,'127.0.0.1',ok));t.after(()=>server.close());
 const response=await fetch(`http://127.0.0.1:${server.address().port}/api/tts`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'Arm ki speed ek jaisi rakho.'})});
 assert.equal(response.status,200);assert.equal(response.headers.get('x-voice-id'),'comfy-poppy-7588__ayuu');assert.deepEqual(Buffer.from(await response.arrayBuffer()),mp3);
 assert.deepEqual(calls,['https://api.inworld.ai/tts/v1/voice:stream']);
});


test('Hindi speech disambiguates arm and chhe without changing other words or underarm',()=>{
 const text=inworldSpokenText('Arm smooth rakho. Chhe gend underarm daalo. Bat seedha rakho.','hi');
 assert.match(text,/आर्म smooth rakho\. छह gend underarm daalo\. Bat seedha rakho\./);
 assert.doesNotMatch(text,/\barm\b|\bchhe\b/i);
 assert.match(inworldSpokenText('Arm stays relaxed.','en'),/Arm stays relaxed/);
 assert.equal(inworldSpokenText('[shout] Arm ko zor mat do.','hi').split('[').length,2);
});
