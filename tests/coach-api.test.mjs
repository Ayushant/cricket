import assert from 'node:assert/strict';
import {test} from 'node:test';
import {coachReply,handleApi} from '../tools/coach-api.mjs';

test('Hinglish reply uses identical Roman words for display and speech',()=>{
 const reply=coachReply('{"displayText":"Bat se yorker khelo. Target kahan rakha?","speechText":"बैट से यॉर्कर खेलो। टारगेट कहाँ रखा?"}','hi');
 assert.equal(reply.text,'Bat se yorker khelo. Target kahan rakha?');
 assert.equal(reply.speechText,reply.text);
 assert.equal(coachReply('{"displayText":"Bat ko seedha rakho.","speechText":"bat को सीधा रखो।"}','hi').speechText,'Bat ko seedha rakho.');
 assert.equal(coachReply('Try a steady run-up. Where did it land?','en').speechText,'Try a steady run-up. Where did it land?');
 assert.equal(coachReply('Towel try kiya? Release point aage lao. Ball ab kahan girti hai?','hi').text,'Release point aage lao. Ball ab kahan girti hai?');
});

test('urgent injury advice is handled before an AI request',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 let calls=0;globalThis.fetch=async()=>{calls++;throw Error('Provider should not be called');};
 for(const input of [{message:'I have a concussion',profile:{age:'adult',ball:'tennis'}}]){
  const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify(input));}};
  const res={status:0,payload:'',writeHead(status){this.status=status;},end(value){this.payload=value;}};
  await handleApi(req,res,new URL('http://localhost/api/coach'));
  assert.equal(res.status,200);
  assert.ok(JSON.parse(res.payload).text);
 }
 assert.equal(calls,0);
});

test('routine yorker coaching answers the question without an automatic equipment warning',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 let sent,calls=0;
 globalThis.fetch=async(_url,options)=>{const payload=JSON.parse(options.body);calls++;if(payload.model==='openai/gpt-4.1-mini')return new Response(JSON.stringify({choices:[{message:{content:'पहले टॉवल टारगेट पर छह यॉर्कर आराम से डालो। गेंद शॉर्ट गिरती है या फुल टॉस बनती है?'}}]}));sent=payload;const displayText='Pehle towel target par chhe yorker comfortable pace se daalo; jab length stable ho tab dheere pace badhao. Tumhari ball short girti hai ya full toss banti hai?';return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({displayText})}}]}));};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({message:'Bowling speed main kaise fast karun aur yorker ball pe kaise focus karun?',profile:{age:'kid',ball:'leather',lang:'hi'}}));}};
 const res={status:0,payload:'',writeHead(status){this.status=status;},end(value){this.payload=value;}};
 await handleApi(req,res,new URL('http://localhost/api/coach'));
 const reply=JSON.parse(res.payload);
 assert.equal(res.status,200);assert.equal(calls,1);
 assert.equal(JSON.parse(sent.messages[1].content).message.includes('yorker'),true);
 assert.doesNotMatch(reply.text,/adult coach|protective gear|helmet/i);
 assert.match(reply.text,/towel target.*pace/);
 assert.doesNotMatch(reply.text,/Abhi tum kis skill/);
 assert.equal(reply.speechText,reply.text);
});

test('coach receives recent player words and replies as conversation context',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 let sent;
 globalThis.fetch=async(_url,options)=>{const payload=JSON.parse(options.body);if(payload.model==='openai/gpt-4.1-mini')return new Response(JSON.stringify({choices:[{message:{content:'फुल टॉस बन रही है तो अगली गेंद कहाँ गिर रही है?'}}]}));sent=payload;return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({displayText:'Full toss ban rahi hai toh release point thoda peeche lao. Ab ball kahan gir rahi hai?'})}}]}));};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({message:'Towel lagaya but now full toss hai',profile:{age:'adult',ball:'tennis',lang:'hi'},conversation:[{player:'Yorker short padti hai',coach:'Towel ko target banao. Kitni ball paas gayi?'},{player:'Towel lagaya',coach:'Release point check karo. Ab kya ho raha hai?'}]}));}};
 const res={status:0,payload:'',writeHead(status){this.status=status;},end(value){this.payload=value;}};
 await handleApi(req,res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,200);
 assert.equal(sent.messages[1].content.includes('Towel lagaya but now full toss hai'),true);
 assert.equal(JSON.parse(sent.messages[1].content).conversation.length,2);
 assert.match(JSON.parse(res.payload).text,/Full toss/);
});

test('coach retries when it asks the same question again',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 let calls=0;
 globalThis.fetch=async()=>{calls++;const displayText=calls===1?'Use a towel as target. How many landed near it?':'Since it became a full toss, shorten your release slightly. Where does the next ball land?';return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({displayText,speechText:displayText})}}]}));};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({message:'It is now a full toss',previousReply:'Keep the run-up steady. How many landed near it?'}));}};
 const res={status:0,payload:'',writeHead(status){this.status=status;},end(value){this.payload=value;}};
 await handleApi(req,res,new URL('http://localhost/api/coach'));
 assert.equal(calls,2);
 assert.equal(res.status,200);
 assert.match(JSON.parse(res.payload).text,/full toss/);
});

test('coach catches a paraphrased question and gives the model prior questions',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 const requests=[];
 globalThis.fetch=async(_url,options)=>{requests.push(JSON.parse(options.body));const displayText=requests.length===1?'Aim at a towel. Is your yorker landing short or turning into a full toss?':'Keep the same run-up and move the towel nearer the crease. How many of the next six hit it?';return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({displayText})}}]}));};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({message:'My yorker is still short',previousReply:'Keep the run-up steady. Does your yorker land short or turn into a full toss?'}));}};
 const res={status:0,payload:'',writeHead(status){this.status=status;},end(value){this.payload=value;}};
 await handleApi(req,res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,200);assert.equal(requests.length,2);
 assert.match(JSON.parse(requests[0].messages[1].content).askedQuestions[0],/land short/);
 assert.match(JSON.parse(res.payload).text,/next six/);
});

test('coach reports repeated AI replies instead of silently serving a canned lesson',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldGemini=process.env.GEMINI_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=oldGemini;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 delete process.env.GEMINI_API_KEY;
 let calls=0;
 globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({choices:[{message:{content:'{"displayText":"Towel ko target banao. Agli chhe ball mein kitni towel par lagi?"}'}}]}));};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({message:'Yorker short padti hai',profile:{lang:'hi',ball:'tennis'},previousReply:'Towel ko target banao. Agli chhe ball mein kitni towel par lagi?'}));}};
 const res={status:0,payload:'',writeHead(status){this.status=status;},end(value){this.payload=value;}};
 await handleApi(req,res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,503);assert.equal(calls,2);
 assert.match(JSON.parse(res.payload).error,/repeated an earlier reply/);
});

test('coach uses Gemini as a second model when OpenRouter repeats twice',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldGemini=process.env.GEMINI_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;if(oldGemini===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=oldGemini;});
 process.env.OPENROUTER_API_KEY='test-server-secret';process.env.GEMINI_API_KEY='test-gemini-key';
 const calls=[];
 globalThis.fetch=async(url,options)=>{calls.push(String(url));if(String(url).includes('openrouter.ai')){const payload=JSON.parse(options.body);return new Response(JSON.stringify({choices:[{message:{content:payload.model==='openai/gpt-4.1-mini'?'रिलीज़ पॉइंट को थोड़ा आगे ले जाओ। अब बॉल क्रीज़ के किस हिस्से में गिर रही है?':'{"displayText":"Towel ko target banao. Agli chhe ball mein kitni towel par lagi?"}'}}]}));}return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"displayText":"Release point ko thoda aage le jao. Ab ball crease ke kis hissa mein gir rahi hai?"}'}]}}]}));};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({message:'Yorker short padti hai',profile:{lang:'hi',ball:'tennis'},previousReply:'Towel ko target banao. Agli chhe ball mein kitni towel par lagi?'}));}};
 const res={status:0,payload:'',writeHead(status){this.status=status;},end(value){this.payload=value;}};
 await handleApi(req,res,new URL('http://localhost/api/coach'));
 assert.equal(res.status,200);assert.deepEqual(calls.map(url=>new URL(url).hostname),['openrouter.ai','openrouter.ai','generativelanguage.googleapis.com']);
 assert.equal(JSON.parse(res.payload).source,'gemini');
 assert.match(JSON.parse(res.payload).text,/Release point/);
});

test('speech keeps the same provider when OpenRouter cannot fund TTS',async t=>{
 const saved={openrouter:process.env.OPENROUTER_API_KEY,gemini:process.env.GEMINI_API_KEY,fetch:globalThis.fetch};
 t.after(()=>{globalThis.fetch=saved.fetch;for(const [name,value] of [['OPENROUTER_API_KEY',saved.openrouter],['GEMINI_API_KEY',saved.gemini]]){if(value===undefined)delete process.env[name];else process.env[name]=value;}});
 process.env.OPENROUTER_API_KEY='test-openrouter-key';process.env.GEMINI_API_KEY='test-gemini-key';
 const calls=[];
 globalThis.fetch=async url=>{calls.push(String(url));return new Response(JSON.stringify({error:{message:'credits'}}),{status:402});};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({text:'Bowl fuller.',language:'en'}));}};
 const res={status:0,payload:null,writeHead(status,headers){this.status=status;this.headers=headers;},end(value){this.payload=value;}};
 await handleApi(req,res,new URL('http://localhost/api/speak'));
 assert.equal(res.status,503);
 assert.deepEqual(calls.map(url=>new URL(url).hostname),['openrouter.ai']);
 assert.match(JSON.parse(res.payload).error,/AI service unavailable/);
});

test('action cards keep three short steps outside the spoken reply',()=>{
 const displayText='Rohan, aaj timing par kaam karte hain. Gend aane se pehle bat taiyaar rakho, phir dheere phenki gayi gend par seedha shot khelo. Gend bat ke beech lagi ya kinaare par?';
 const actionCard={title:'Timing practice',steps:['Pehle bat taiyaar rakho','Dost se halki gend phenkne ko kaho','Bat ke beech lagi gend gino']};
 const reply=coachReply(JSON.stringify({displayText,actionCard}),'hi');
 assert.equal(reply.speechText,displayText);
 assert.deepEqual(reply.actionCard,actionCard);
 assert.equal(coachReply(JSON.stringify({displayText,actionCard:{...actionCard,steps:['Only one']}}),'hi').actionCard,undefined);
});


test('a bowling follow-up retains its yorker guide without blocking a new batting topic',async t=>{
 const oldKey=process.env.OPENROUTER_API_KEY,oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;if(oldKey===undefined)delete process.env.OPENROUTER_API_KEY;else process.env.OPENROUTER_API_KEY=oldKey;});
 process.env.OPENROUTER_API_KEY='test-server-secret';
 const contexts=[];
 globalThis.fetch=async(_url,options)=>{
  contexts.push(JSON.parse(JSON.parse(options.body).messages[1].content));
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({displayText:'Ayushant, chaar sahi gend achha result hai. Ab wahi pace rakhkar nishaan ko dekho aur chhe gend daalo. Baaki gend nishaan se kitna pehle gir rahi hain?'})}}]}));
 };
 for(const message of ['Zyada gend nishaan se pehle gir rahi hai.','Mera bat full ball par late aa raha hai.']){
  const input={message,conversation:[{player:'Yorker short padti hai',coach:'Chhe gend daalo. Kitni sahi padi?'}]};
  const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify(input));}};
  const res={writeHead(status){this.status=status;},end(){}};
  await handleApi(req,res,new URL('http://localhost/api/coach'));
  assert.equal(res.status,200);
 }
 assert.match(contexts[0].coachingGuide,/Do not guess their release timing/);
 assert.match(contexts[1].coachingGuide,/late bat contact/);
});


test('Hindi speech always uses the fixed Gemini speaker even when OpenRouter is configured',async t=>{
 const names=['GEMINI_API_KEY','OPENROUTER_API_KEY','GEMINI_TTS_VOICE','GEMINI_TTS_MODEL'];
 const saved=Object.fromEntries(names.map(name=>[name,process.env[name]])),oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;for(const name of names){if(saved[name]===undefined)delete process.env[name];else process.env[name]=saved[name];}});
 Object.assign(process.env,{GEMINI_API_KEY:'test',OPENROUTER_API_KEY:'test',GEMINI_TTS_VOICE:'Charon',GEMINI_TTS_MODEL:'other-model'});
 const wav=Buffer.alloc(120);wav.write('RIFF');wav.write('WAVE',8);
 const calls=[];
 globalThis.fetch=async(url,options)=>{calls.push({url:String(url),body:JSON.parse(options.body)});return new Response(JSON.stringify({steps:[{content:[{type:'audio',data:wav.toString('base64')}]}]}));};
 for(const text of ['Arm ki speed ek jaisi rakho.','Chhe gend daalo.','Bat ka chehra seedha rakho.']){
  const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({text,language:'hi'}));}};
  const res={writeHead(status,headers){this.status=status;this.headers=headers;},end(payload){this.payload=payload;}};
  await handleApi(req,res,new URL('http://localhost/api/speak'));
  assert.equal(res.status,200);assert.equal(res.headers['Content-Type'],'audio/wav');assert.deepEqual(res.payload,wav);
  assert.equal(calls.at(-1).body.input[0].content[0].text,text);
 }
 assert.equal(calls.length,3);
 assert.ok(calls.every(c=>c.url==='https://generativelanguage.googleapis.com/v1beta/interactions'&&c.body.model==='gemini-3.8-flash-tts'&&c.body.generation_config.speech_config[0].voice==='Puck'));
 assert.ok(calls.every(c=>c.body.input[0].content[0].annotations[0].style===calls[0].body.input[0].content[0].annotations[0].style));
 assert.match(calls[0].body.input[0].content[0].annotations[0].style,/arm is pronounced aarm/);
});

test('Hindi speech failure never changes to an OpenRouter or lower-tier voice',async t=>{
 const names=['GEMINI_API_KEY','OPENROUTER_API_KEY'];
 const saved=Object.fromEntries(names.map(name=>[name,process.env[name]])),oldFetch=globalThis.fetch;
 t.after(()=>{globalThis.fetch=oldFetch;for(const name of names){if(saved[name]===undefined)delete process.env[name];else process.env[name]=saved[name];}});
 Object.assign(process.env,{GEMINI_API_KEY:'test',OPENROUTER_API_KEY:'test'});
 const calls=[];globalThis.fetch=async url=>{calls.push(String(url));return new Response('{}',{status:429});};
 const req={method:'POST',headers:{},async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({text:'Chhe gend daalo.',language:'hi'}));}};
 const res={writeHead(status){this.status=status;},end(){}};
 await handleApi(req,res,new URL('http://localhost/api/speak'));
 assert.equal(res.status,503);assert.deepEqual(calls,['https://generativelanguage.googleapis.com/v1beta/interactions']);
});
