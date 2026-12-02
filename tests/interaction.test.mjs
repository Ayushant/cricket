import assert from 'node:assert/strict';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';

test('Complete interactive journey through real app event handlers (DOM harness)',async t=>{
 const savedFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=savedFetch;});
 const handlers={}, storage=new Map(), clips=[], shared=[], downloaded=[];
 let html='', field={value:'',focus(){},setAttribute(){},scrollIntoView(){}};
 const el={set innerHTML(h){html=h},get innerHTML(){return html},focus(){}};
 const dict=[];
 const node=()=>({focus(){},setAttribute(){},scrollIntoView(){},dataset:{},lastElementChild:{},textContent:'',disabled:false});
 const ctx=new Proxy({measureText:(s)=>({width:s.length*13})},{get:(x,k)=>x[k]??(()=>{})});
 for(const [key,value] of Object.entries({
  isSecureContext:true,fetch:async()=>new Response(JSON.stringify({aiEnabled:false,voiceEnabled:false,authEnabled:false,googleAuthEnabled:false})),localStorage:{getItem:(k)=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  document:{querySelector:(q)=>q==='#app'?el:q==='#entry'?field:node(),querySelectorAll:()=>[],addEventListener:(k,v)=>handlers[k]=v,
   createElement:(tag)=>tag==='canvas'?{getContext:()=>ctx,toDataURL:()=>'data:image/png;base64,abc'}:{click(){downloaded.push(this.download)}}},
  cancelAnimationFrame(){},Audio:class{constructor(url){this.url=url;this.events={};clips.push(url);}addEventListener(k,f){this.events[k]=f;}pause(){}play(){this.events.playing?.();return Promise.resolve();}},
  window:{addEventListener(){},scrollTo(){},matchMedia:()=>({matches:false}),open:(...arg)=>shared.push(arg),SpeechRecognition:class{constructor(){dict.push(this);}start(){this.onstart()}abort(){this.onend?.();}}},
  navigator:{}, FormData:class{constructor(t){this.values=t.fields}*[Symbol.iterator](){yield*Object.entries(this.values)}get(k){return this.values[k]}}
 })) Object.defineProperty(globalThis,key,{configurable:true,value});
 const click=async(a,v='')=>{assert.ok(html.includes(`data-act="${a}"`),`control present: ${a}`);await handlers.click({target:{closest:()=>({dataset:{act:a,value:v}})}});};
 const submit=(id,fields)=>handlers.submit({target:{id,fields},preventDefault(){}});
 const profile={name:'Aarav',age:'youth',gender:'other',ball:'both',skill:'intermediate',lang:'hi'};
 const saved=()=>JSON.parse(storage.get('cricbuddy.v1'));
 await import('../public/app.js?harness');
 assert.match(html,/Your cricket coach/);assert.match(html,/Always in your corner/);assert.match(html,/Continue with Google/);assert.match(html,/Play as Guest/);
 await click('guest');assert.match(html,/Guest preview/);assert.equal(storage.has('cricbuddy.v1'),false);
 submit('profile-form',profile);assert.match(html,/Guest preview/);assert.equal(storage.has('cricbuddy.v1'),false);
 await click('start','fix');assert.match(clips.at(-1),/hi-opening/);await click('exit');await click('guest-exit');assert.match(html,/Your cricket coach/);assert.equal(storage.has('cricbuddy.v1'),false);
 storage.set('cricbuddy.v1',JSON.stringify({v:1,entered:true,profile:null}));await import('../public/app.js?legacy-demo');assert.match(html,/Create your profile/i);assert.match(html,/Live Player Card Preview/);assert.match(html,/Unlock 3-day trial/i);submit('profile-form',{...profile,name:' '});assert.match(html,/Create your profile/i);assert.doesNotMatch(html,/UPI SANDBOX/);
 submit('profile-form',{...profile,age:'youth-teen'});assert.match(html,/UPI SANDBOX/);assert.equal(saved().profile.age,'youth');assert.equal(saved().profile.ageBand,'youth-teen');await click('dismiss');assert.doesNotMatch(html,/UPI SANDBOX/);
 submit('profile-form',{...profile,age:'youth-teen'});assert.match(html,/UPI SANDBOX/);await click('pay','trial');assert.match(html,/Aur Aarav!/);assert.match(html,/Recent sessions/);assert.match(html,/Talk to Coach/);assert.match(html,/cb-coach-tab/);assert.equal(saved().credits,40);
 await click('install');assert.match(html,/Add to Home Screen/);await click('dismiss');await click('hide-install');assert.doesNotMatch(html,/data-act="install"/);
 await click('start','fix');assert.match(clips.at(-1),/hi-opening/);assert.equal(saved().credits,40);
 await click('mute');assert.equal(saved().muted,true);await click('replay');assert.equal(saved().muted,false);
 await click('record');const spoken=[{transcript:'I lose balance while batting'}];spoken.isFinal=true;dict.at(-1).onresult({results:[spoken]});assert.equal(field.value,'I lose balance while batting');
 submit('coach-form',{message:'I lose balance while batting'});await wait(310);
 assert.match(html,/Ball type chuno/);assert.equal(saved().credits,39);
 assert.equal(saved().active.conversation[0].player,'I lose balance while batting');
 assert.match(html,/TUMNE KAHA.*I lose balance while batting/);
 await click('chip','Tennis ball');await wait(310);assert.match(html,/Stable base se shot/);assert.match(clips.at(-1),/hi-tennis/);
 assert.deepEqual(saved().active.conversation.map(turn=>turn.player),['I lose balance while batting','Tennis ball']);
 await click('toggle-step','0');assert.match(html,/1 \/ 3 tried/);assert.deepEqual(saved().active.completedSteps,[0]);
 await click('set-drill');assert.match(html,/Saved to Today’s Drill/);assert.equal(saved().drill.key,'tennis');
 await click('exit');await click('resume');assert.match(html,/Stable base se shot/);await click('finish');assert.match(html,/CRICBUDDY MATCH NOTE/);
 await click('download');assert.equal(downloaded[0],'CricBuddy-Match-Note.png');
 await click('whatsapp');assert.match(shared[0][0],/^https:\/\/wa.me\/\?text=/);
 await click('dismiss');await click('drill-done');assert.equal(saved().form,70);
 await click('note',saved().history[0].id);assert.match(html,/Next drill:/);await click('dismiss');
 await click('nav','account');await click('edit');submit('profile-form',{lang:'en',ball:'leather',skill:'advanced'});assert.equal(saved().profile.lang,'en');
 await click('pa-wallet','open');await click('buy','week');await click('pay','week');assert.equal(saved().credits,158);
 await import('../public/app.js?reload');assert.match(html,/Hey Aarav!/);
 await click('nav','coach');assert.match(html,/Pick up where you left off/);
 await click('nav','account');await click('reset');await click('dismiss');assert.equal(saved().credits,158);
 await click('reset');await click('reset-confirm');assert.equal(saved().profile,null);assert.match(html,/Your cricket coach/);
});
test('Local entry point, scripts, manifest and voice ranges are available via HTTP',async(t)=>{
 const reservation=createServer(); await new Promise(ok=>reservation.listen(0,'127.0.0.1',ok));
 const port=reservation.address().port;await new Promise(ok=>reservation.close(ok));
 const child=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,OPENAI_API_KEY:'',GEMINI_API_KEY:'',OPENROUTER_API_KEY:'',INWORLD_API_KEY:'',PORT:String(port),HOST:'127.0.0.1'}});
 t.after(()=>child.kill());
 await new Promise((ok,no)=>{child.stdout.once('data',ok);child.once('exit',()=>no(Error('server quit')));});
 const base='http://127.0.0.1:'+port;
 for(const [file,kind] of [['/','text/html'],['/main.js','text/javascript'],['/app.js','text/javascript'],['/sw.js','text/javascript'],['/manifest.webmanifest','application/manifest+json'],['/icon-512.png','image/png'],['/coach.svg','image/svg+xml']]){
  const r=await fetch(base+file);assert.equal(r.status,200);assert.ok(r.headers.get('content-type').startsWith(kind));await r.arrayBuffer();
 }
 const r=await fetch(base+'/voice/hi-bowler.mp3',{headers:{Range:'bytes=0-224'}});assert.equal(r.status,206);assert.equal((await r.arrayBuffer()).byteLength,225);
 const config=await fetch(base+'/api/config');assert.equal(config.status,200);assert.deepEqual(await config.json(),{aiEnabled:false,voiceEnabled:false,authEnabled:false,googleAuthEnabled:false});
 const noKey=await fetch(base+'/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Help with batting'})});assert.equal(noKey.status,503);
 assert.equal((await fetch(base+'/not-here')).status,404);
 assert.equal((await fetch(base+'/',{method:'POST'})).status,405);
});
