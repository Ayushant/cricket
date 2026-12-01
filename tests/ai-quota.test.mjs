import assert from 'node:assert/strict';
import {test} from 'node:test';
import {handleApi} from '../tools/coach-api.mjs';

function request(token=''){
 const input=Buffer.from(JSON.stringify({message:'My front foot is stuck'}));
 return {method:'POST',headers:{authorization:token?'Bearer '+token:''},async *[Symbol.asyncIterator](){yield input;}};
}
function response(){return {status:0,payload:'',writeHead(status){this.status=status;return this;},end(value){this.payload=value||'';return this;}};}

test('production AI requires a valid session and an available daily quota',async t=>{
 const saved={VERCEL:process.env.VERCEL,SUPABASE_URL:process.env.SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY:process.env.SUPABASE_PUBLISHABLE_KEY,GEMINI_API_KEY:process.env.GEMINI_API_KEY,fetch:globalThis.fetch};
 t.after(()=>{for(const [key,value] of Object.entries(saved)){if(key==='fetch')globalThis.fetch=value;else if(value===undefined)delete process.env[key];else process.env[key]=value;}});
 Object.assign(process.env,{VERCEL:'1',SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',GEMINI_API_KEY:'test'});
 let calls=[];
 globalThis.fetch=async(url)=>{calls.push(String(url));return new Response(JSON.stringify({id:'player-1'}),{status:200});};
 let res=response();await handleApi(request(),res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,401);assert.deepEqual(calls,[]);

 globalThis.fetch=async(url)=>{
  calls.push(String(url));
  return new Response(JSON.stringify(String(url).includes('/rest/v1/cricbuddy_ai_usage')?[{coach_count:50}]:{id:'player-1'}),{status:200});
 };
 calls=[];res=response();await handleApi(request('valid'),res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,429);assert.equal(calls.length,2);assert.ok(calls.every(url=>!url.includes('generativelanguage.googleapis.com')));

 globalThis.fetch=async(url)=>{
  calls.push(String(url));
  if(String(url).includes('/auth/v1/user'))return new Response(JSON.stringify({id:'player-1'}),{status:200});
  if(String(url).includes('/rest/v1/cricbuddy_ai_usage'))return new Response('[]',{status:200});
  if(String(url).includes('/rpc/'))return new Response(JSON.stringify({allowed:true,limit:50,remaining:49}),{status:200});
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"displayText":"Keep your head still. Where does the ball land?"}'}]}}]}),{status:200});
 };
 calls=[];res=response();await handleApi(request('valid'),res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,200);assert.equal(JSON.parse(res.payload).remainingToday,49);assert.equal(calls.length,5);
});

test('provider voice rate limits do not exhaust the player voice allowance',async t=>{
 const names=['VERCEL','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','GEMINI_API_KEY','OPENROUTER_API_KEY'];
 const saved=Object.fromEntries(names.map(name=>[name,process.env[name]])),oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;for(const name of names){if(saved[name]===undefined)delete process.env[name];else process.env[name]=saved[name];}});
 Object.assign(process.env,{VERCEL:'1',SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',GEMINI_API_KEY:'test'});
 delete process.env.OPENROUTER_API_KEY;
 const calls=[];
 globalThis.fetch=async url=>{
  calls.push(String(url));
  if(String(url).includes('/auth/v1/user'))return new Response(JSON.stringify({id:'player-1'}));
  if(String(url).includes('/rest/v1/cricbuddy_ai_usage'))return new Response('[]');
  return new Response(JSON.stringify({error:{message:'Provider daily rate limit'}}),{status:429});
 };
 const req={method:'POST',headers:{authorization:'Bearer valid'},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({text:'Bowl fuller.',language:'en'}));}};
 const res=response();await handleApi(req,res,new URL('http://localhost/api/speak'));
 assert.equal(res.status,503);
 assert.equal(JSON.parse(res.payload).error,'AI service unavailable. Please try again.');
 assert.ok(calls.some(url=>url.includes('generativelanguage.googleapis.com')));
 assert.ok(calls.every(url=>!url.includes('/rpc/cricbuddy_consume_ai_quota')));
});

test('Google sign-in is advertised only when the Supabase provider is enabled',async t=>{
 const names=['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','GOOGLE_AUTH_ENABLED'];
 const saved=Object.fromEntries(names.map(name=>[name,process.env[name]])),oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;for(const name of names){if(saved[name]===undefined)delete process.env[name];else process.env[name]=saved[name];}});
 Object.assign(process.env,{SUPABASE_URL:'https://test.supabase.co',SUPABASE_PUBLISHABLE_KEY:'public-test'});
 delete process.env.GOOGLE_AUTH_ENABLED;
 let enabled=false;
 globalThis.fetch=async url=>{
  assert.equal(String(url),'https://test.supabase.co/auth/v1/settings');
  return new Response(JSON.stringify({external:{google:enabled}}));
 };
 for(const expected of [false,true]){
  enabled=expected;
  const res=response();await handleApi({method:'GET'},res,new URL('http://localhost/api/config'));
  assert.equal(JSON.parse(res.payload).googleAuthEnabled,expected);
 }
 globalThis.fetch=async()=>{throw Error('offline');};
 const res=response();await handleApi({method:'GET'},res,new URL('http://localhost/api/config'));
 assert.equal(JSON.parse(res.payload).googleAuthEnabled,false);
});
