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
  return new Response(JSON.stringify(String(url).includes('/rpc/')?{allowed:false,limit:50,remaining:0}:{id:'player-1'}),{status:200});
 };
 calls=[];res=response();await handleApi(request('valid'),res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,429);assert.equal(calls.length,2);assert.ok(calls.every(url=>!url.includes('generativelanguage.googleapis.com')));

 globalThis.fetch=async(url)=>{
  calls.push(String(url));
  if(String(url).includes('/auth/v1/user'))return new Response(JSON.stringify({id:'player-1'}),{status:200});
  if(String(url).includes('/rpc/'))return new Response(JSON.stringify({allowed:true,limit:50,remaining:49}),{status:200});
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"displayText":"Keep your head still. Where does the ball land?"}'}]}}]}),{status:200});
 };
 calls=[];res=response();await handleApi(request('valid'),res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,200);assert.equal(JSON.parse(res.payload).remainingToday,49);assert.equal(calls.length,3);
});
