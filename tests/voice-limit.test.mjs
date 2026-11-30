import assert from 'node:assert/strict';
import {test} from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';

test('voice quota failure shows one inline notice and stops repeated speech requests',async()=>{
 const handlers={},toast={textContent:''},screen={focus(){},setAttribute(){},dataset:{},lastElementChild:{textContent:''}},app={innerHTML:''};
 const profile={name:'Aarav',age:'youth',gender:'other',ball:'leather',skill:'intermediate',lang:'hi'};
 const saved={v:1,entered:true,profile,trial:true,credits:5,purchased:5,expires:Date.now()+86400000,history:[],active:{id:'session',mode:'fix',turn:1,key:'bowler',replyText:'Yorker target par rakho. Ab ball kahan girti hai?'},applied:[],packs:[],muted:false};
 let speechRequests=0,deviceSpeech=0;
 const fetchMock=async url=>{
  if(url==='/api/config')return new Response(JSON.stringify({aiEnabled:false,voiceEnabled:true,authEnabled:false}));
  if(url==='/api/speak'){speechRequests++;return new Response(JSON.stringify({resetAt:new Date(Date.now()+86400000).toISOString()}),{status:429});}
  throw Error(`Unexpected request: ${url}`);
 };
 for(const [key,value] of Object.entries({
  localStorage:{getItem:()=>JSON.stringify(saved),setItem(){}},fetch:fetchMock,
  document:{querySelector:q=>q==='#app'?app:q==='#toast'?toast:screen,querySelectorAll:()=>[],addEventListener:(k,v)=>handlers[k]=v},
  window:{addEventListener(){},scrollTo(){},matchMedia:()=>({matches:false}),speechSynthesis:{cancel(){},getVoices:()=>[],speak(){deviceSpeech++;}},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}},
  navigator:{},Audio:class{pause(){}play(){return Promise.resolve();}addEventListener(){}}
 }))Object.defineProperty(globalThis,key,{configurable:true,value});
 await import('../public/app.js?voice-limit');
 await wait(10);
 const click=async(act,value='')=>handlers.click({target:{closest:()=>({dataset:{act,value}})}});
 await click('nav','coach');
 await wait(10);
 assert.equal(speechRequests,1);
 assert.equal(deviceSpeech,1);
 assert.match(app.innerHTML,/AI voice is used up for today/);
 assert.doesNotMatch(toast.textContent,/voice limit reached/i);
 await click('replay');
 await wait(10);
 assert.equal(speechRequests,1);
 assert.equal(deviceSpeech,2);
});
