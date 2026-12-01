import {groups,lessons,packs,chipsBy,romanChips,romanize,playerCue,chooseLesson,localReply} from './coach-data.js';
import * as model from './state.js';
import {initAuth,configured as authConfigured,googleEnabled,signedIn,refreshProfile,email as playerEmail,signInGoogle,requestMagicLink,signOut,apiHeaders} from './auth.js';
import {recordingPayload} from './audio-capture.js';
const $=(q)=>document.querySelector(q);
const safe=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',back:'<path d="M19 12H5m6 6-6-6 6-6"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-3 0h6"/>',home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',person:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>',sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',check:'<path d="m4 12 5 5L20 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',shield:'<path d="m12 2 8 4v6c0 6-8 10-8 10s-8-4-8-10V6z"/><path d="m9 11 2 2 4-4"/>',replay:'<path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-4m-6 6 6 4"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',chart:'<path d="M4 19h16M7 15v-4m5 4V7m5 8V4"/>'};
const icon=(n,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[n]||''}</svg>`;
const mark=`<span class="brand"><img src="./icon.svg" width="36" height="36" alt=""><span>Cric<span>Buddy</span></span></span>`;
const button=(label,action,{style='btn',value='',end='',start='',disabled=false,attrs=''}={})=>`<button type="button" class="${style}" data-act="${action}" data-value="${safe(value)}" ${disabled?'disabled':''} ${attrs}>${start?icon(start):''}${label}${end?icon(end):''}</button>`;
const modes=[['fix','Fix a problem','One change you can feel','target'],['plan','Make a practice plan','Get a focused nets routine','chart'],['match','Pre-match prep','Walk in with a game plan','bolt']];
let data=model.restore(localStorage), screen=data.trial&&data.profile?'home':data.entered?(data.profile?'trial':'setup'):'welcome';
let installEvent=null, audio=null, audioContext=null, audioSource=null, recognition=null, recorder=null, recordStream=null, recordTimer=null, stopped=false, dialog=null, profileEdit=false, voiceToken=0, checkoutPending=false, audioState='idle', memoInput='', toastTimer, aiEnabled=false, voiceEnabled=false;
let aiRemaining=null,aiVoiceRemaining=null,voiceResetAt=null,configLoaded=false,voiceProblem='';
const speechCache=new Map();
const configReady=fetch('/api/config',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Coach configuration unavailable');return r.json()}).then(async c=>{
 aiEnabled=!!c?.aiEnabled;voiceEnabled=!!c?.voiceEnabled;
 await initAuth(c);if(signedIn()&&await refreshProfile()){
  if(!data.trial)persist({...data,trial:true});
  screen=data.profile?'home':'setup';
  await loadQuota();
 }
 configLoaded=true;render();
}).catch(()=>{configLoaded=false;status('Could not connect to the AI coach. Check your connection and reload.');});
async function loadQuota(){
 if(!signedIn())return;
 try{const response=await fetch('/api/quota',{headers:await apiHeaders()});if(response.ok){const quota=await response.json();aiRemaining=quota.coach.remaining;aiVoiceRemaining=quota.speak?.remaining??null;voiceResetAt=quota.resetAt||null;render();}}
 catch{}
}
const loc=()=>data.profile?.lang==='hi'?'hi':'en';
const profile=()=>data.profile||{};
const first=()=>safe(profile().name?.split(/\s+/)[0]||'Player');
const fmt=(at)=>at?new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short'}).format(at):'No active pack';
const liveCredits=()=>authConfigured()?aiRemaining??50:model.left(data);
function voiceQuotaExhausted(){
 if(aiVoiceRemaining!==0)return false;
 if(voiceResetAt&&Date.now()>=Date.parse(voiceResetAt)){aiVoiceRemaining=null;voiceResetAt=null;return false;}
 return true;
}
const titleOf=(key)=>lessons[key]?.[loc()==='hi'?'hiTitle':'title']||'Coaching session';
const parts=(key)=>lessons[key]?.[loc()==='hi'?'hiSteps':'steps']||[];
const status=(t)=>{const el=$('#toast');el.textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.textContent=''},3800)};
function persist(next){data=next;try {localStorage.setItem('cricbuddy.v1',JSON.stringify(next))}catch {status('Browser storage is unavailable. Progress won’t survive a reload.');}}
function patch(val){persist({...data,...val})}
function nav(next){stopVoice();stopDictation();memoInput='';dialog=null;screen=next;render(true);window.scrollTo(0,0)}
function mast(){return `<header class="mast">${mark}<span class="account-status">${authConfigured()?(signedIn()?`<span class="demo"><i></i> ${safe(playerEmail()||'SIGNED IN')}</span>${button('Sign out','signout',{style:'btn ghost'})}`:button('Sign in','signin',{style:'btn secondary'})):'<span class="demo"><i></i> PREVIEW MODE</span>'}</span></header>`;}
function dock(){return `<nav class="dock" aria-label="Main navigation">${[['home','Home','home'],['coach','Coach','mic'],['account','Account','person']].map(([id,name,glyph])=>button(name,'nav',{value:id,start:glyph,style:'dock-btn'+(screen===id?' current':''),attrs:screen===id?'aria-current="page"':''})).join('')}</nav>`;}
function welcome(){return `<div class="welcome-grid">
 <section class="intro"><div class="kicker"><span class="rule"></span> THE PERSONAL CRICKET COACH</div><h1>Better<br>next <em>ball.</em></h1><p class="lede">One good cue can change an innings. Get a cricket coach in your pocket, from the first net to the final over.</p>
 <div class="entry">${authConfigured()&&!signedIn()?button('Sign in to start','signin',{end:'arrow',style:'btn primary'}):button('Start as a demo player','enter',{end:'arrow',style:'btn primary'})}${button('Hear Coach CricBuddy','sample',{start:'sound',style:'btn secondary',attrs:'id="sample"'})}</div><p class="fine">${icon('shield',15)} ${authConfigured()?'Sign in to use your daily AI coaching allowance.':'No login, bank details or real payments in this preview.'}</p></section>
 <section class="hero-poster" aria-label="Coach CricBuddy under the floodlights"><div class="poster-top"><span><i></i> THE NET SESSION</span><b>01 / 05</b></div><div class="poster-rings"></div><img class="poster-coach" src="./coach.svg" alt="Illustration of Coach CricBuddy"><div class="poster-bottom"><div><small>YOUR CRICKET MENTOR</small><strong>Coach CricBuddy</strong></div><span class="poster-lang">EN / HI</span></div></section>
 </div><div class="feature-strip">${[['mic','Talk it through','English or Roman Hinglish'],['target','Take one drill','Small steps, useful feedback'],['chart','Track your form','Build a better practice habit']].map(([g,h,p],i)=>`<div><span>${icon(g,19)}</span><div><strong>${h}</strong><small>${p}</small></div><b>0${i+1}</b></div>`).join('')}</div>`;}
const names={age:'Age group',gender:'Gender',ball:'Ball format',skill:'Skill level',lang:'Coach language'};
function form(edit=false){
 const p=profile();
 const keys=edit?['ball','skill','lang']:Object.keys(groups);
 return `<form id="profile-form" class="card profile-form">${edit?'':`<label class="name-label">Player name<input name="name" placeholder="e.g. Aarav" autocomplete="nickname" minlength="2" maxlength="24" required value="${safe(p.name)}"></label>`}
 ${keys.map(k=>`<fieldset><legend>${names[k]}</legend><div class="choice-row">${groups[k].map(([v,name])=>`<label class="option"><input type="radio" required name="${k}" value="${v}" ${p[k]===v?'checked':''}><span>${name}</span></label>`).join('')}</div></fieldset>`).join('')}
 <div class="form-cta"><button class="btn primary" type="submit">${edit?'Save preferences':'Reveal my player card'}${icon('arrow')}</button>${edit?button('Cancel','edit',{style:'btn secondary'}):''}</div></form>`;
}
function playerCard(){return `<article class="player-card"><div class="player-inner"><small>CRICBUDDY PLAYER FORM</small><div class="rating"><b>${data.form}</b><span>FORM<br>RATING</span></div><h2>${safe(profile().name)}</h2><div class="player-badges"><span>${safe(model.label('ball',profile().ball))}</span><span>${safe(model.label('skill',profile().skill))}</span></div></div></article>`;}
function heading(k,t,p=''){return `<div class="heading"><div class="kicker"><span class="rule"></span>${k}</div><h1>${t}</h1>${p?`<p>${p}</p>`:''}</div>`;}
function setup(){return `<div class="stack narrow">${button('Back','nav',{value:'welcome',start:'back',style:'btn ghost'})}${heading('PLAYER SETUP · 01','Make it your game.','Tell Coach CricBuddy how you play. Your profile is saved only in this browser.')}${form()}</div>`;}
function trial(){return `<div class="stack trial-wrap">${button('Edit profile','nav',{value:'setup',start:'back',style:'btn ghost'})}${heading('PLAYER SETUP · 02','You’re on the team.','Your starting rating rewards practice, not your skill level. Now try the academy trial.')}${playerCard()}<section class="card buy-intro"><div><span class="eyebrow">ACADEMY STARTER TRIAL</span><h2>₹9 <small>for 3 days</small></h2><p>40 Coach Replies. A free hello at every session.</p></div>${button('Try demo checkout','buy',{value:'trial',style:'btn primary',end:'arrow'})}<span class="fine">Simulated UPI. No money is collected.</span></section></div>`;}
function drillCard(){const d=data.drill,done=data.lastDone===model.day();return `<section class="card drill"><span class="eyebrow">TODAY’S DRILL</span><h2>${d?safe(d.title||titleOf(d.key)):'Start with one useful drill.'}</h2>${d?`<ol>${(d.steps||parts(d.key)).map(x=>`<li>${safe(x)}</li>`).join('')}</ol>`:`<p>Ask Coach CricBuddy for a drill and save it here. Do it once today to build your streak.</p>`}${d?button(done?'Done today':'Mark drill done','drill-done',{start:'check',disabled:done,style:'btn '+(done?'secondary':'primary')}):button('Get a drill','start',{value:'plan',end:'arrow',style:'btn secondary'})}</section>`;}
function home(){return `${heading('PLAYER CLUBHOUSE',`Ready, ${first()}?`,'A better next ball starts with one good rep.')}`
 +(authConfigured()?`<p class="notice">${signedIn()?`${aiRemaining??'50'} of 50 AI questions left today. Demo wallet credits are separate.`:'Sign in to talk to the AI coach. '+button('Sign in','signin',{style:'btn secondary'})}</p>`:'')
 +`<div class="stats">${[[model.currentStreak(data),'DAY STREAK','bolt'],[data.form,'FORM RATING','chart'],[liveCredits(),'COACH REPLIES','mic']].map(([n,l,g])=>`<div class="card stat">${icon(g,18)}<strong>${n}</strong><small>${l}</small></div>`).join('')}</div>`
 +(model.rusty(data)?`<p class="notice">Form a little rusty? One small drill gets you back into rhythm.</p>`:'')
 +`<div class="dashboard"><section class="coach-invite card"><div class="invite-copy"><span class="eyebrow">THE NETS ARE OPEN</span><h2>Work with<br>Coach CricBuddy.</h2><p>Talk it through, take one useful cue, then try it out in the nets.</p>${authConfigured()&&!signedIn()?button('Sign in to talk to your coach','signin',{style:'btn primary',end:'arrow'}):button(data.active?'Resume coaching':'Talk to your cricket coach',data.active?'resume':'start',{value:'fix',style:'btn primary',end:'arrow'})}</div><img src="./coach.svg" alt=""></section>${drillCard()}</div>
 <div class="section-head"><h2>Pick your session</h2><span>THREE WAYS TO TRAIN</span></div>
 <div class="mode-grid">${modes.map(([k,t,d,g])=>button(`<span class="mode-ic">${icon(g,21)}</span><span><strong>${t}</strong><small>${d}</small></span>`,'start',{value:k,style:'mode card',end:'arrow'})).join('')}</div>
 <div class="section-head"><h2>Coaching notes</h2><span>${data.history.length} SAVED</span></div>
 <div class="card notes">${data.history.length?data.history.slice(0,6).map(h=>button(`<span><strong>${titleOf(h.key)}</strong><small>${fmt(h.at)} · ${safe(takeaway(h.key))}</small></span>`,'note',{value:h.id,end:'arrow',style:'note-row'})).join(''):`<p>Once you finish a session, your match note will appear here.</p>`}</div>
 ${data.installHidden||window.matchMedia('(display-mode: standalone)').matches?'':`<div class="card install"><div>${icon('download')} <span><strong>Keep the coach one tap away</strong><small>Install CricBuddy on your home screen.</small></span></div>${button('Install app','install',{style:'btn secondary'})}${button(icon('close',16),'hide-install',{style:'btn icon',attrs:'aria-label="Dismiss install banner"'})}</div>`}`;}
function focusKey(){const a=data.active;return a?.turn?a.key:data.history.length?'returning':'opening';}
function replyParts(value){
 const text=String(value||'').trim(),question=text.match(/(?:^|[.!?]\s+)([^.!?]*\?)\s*$/);
 return question?{cue:text.slice(0,text.length-question[1].length).trim(),question:question[1].trim()}:{cue:text,question:''};
}
function coach(){let a=data.active;if(!a)return `${heading('LIVE COACHING','Pick a session.')}`+home();
 const key=focusKey(),l=lessons[key],ln=loc(),steps=a.actionCard?.steps||parts(key),can=a.turn<5&&liveCredits()>0;
 const remembered=data.history[0]?titleOf(data.history[0].key):'';
 const reply=replyParts(a.replyText||a.aiText||l[ln]),done=a.completedSteps||[];
 const safetyAlreadySaid=/\b(leather.ball|leather ball)\b/i.test(reply.cue)&&/\b(adult|coach|bade)\b/i.test(reply.cue)&&/\b(gear|protective|protection|helmet|pads|gloves)\b/i.test(reply.cue);
 const repeatedFocus=(a.usedKeys||[]).filter(used=>used===key).length>1;
 const cue=a.aiText||safetyAlreadySaid||repeatedFocus?'':playerCue(profile(),key);
 const lastPlayerMessage=a.conversation?.at(-1)?.player;
 const voiceNotice=voiceQuotaExhausted()?`<p class="notice" role="status">AI voice is used up for today. Coach CricBuddy’s reply stays on screen.</p>`:voiceProblem?`<p class="notice" id="voice-problem" role="status">${safe(voiceProblem)}</p>`:'';
 return `<div class="coach-layout"><div class="stage"><div class="stage-head">${button(icon('back'),'exit',{style:'btn icon',attrs:'aria-label="Back to clubhouse"'})}<div class="session-progress" aria-label="Session progress ${a.turn} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=a.turn?'filled':''}"></i>`).join('')}</div><span class="credits">${authConfigured()?`${aiRemaining??'50'} / 50 AI today`:`${liveCredits()} replies`}</span>${button(icon(data.muted?'mute':'sound'),'mute',{style:'btn icon',attrs:`aria-label="${data.muted?'Unmute':'Mute'} coach" aria-pressed="${data.muted}"`})}</div>
 <div class="stage-art"><div class="stage-rings"></div><span class="stage-index">NETS / ${String(a.turn+1).padStart(2,'0')}</span><svg class="stage-coach" viewBox="0 0 400 330" role="img" aria-label="Coach CricBuddy"><image href="./coach.svg" width="400" height="330"></image><path class="coach-mouth" d="M185 178q15-4 31 0-6 11-16 12-10-1-15-12Z" fill="#251c18"></path></svg><span class="live-state" id="phase" data-phase="${audioState}"><i></i><span>${audioState==='speaking'?'Speaking':audioState==='thinking'?'Thinking':audioState==='listening'?'Listening':'Ready'}</span></span><div class="stage-caption"><strong>Coach CricBuddy</strong><small>${modes.find(m=>m[0]===a.mode)?.[1]}</small></div></div></div>
 <div class="focus-panel">${voiceNotice}<section class="card focus" aria-live="polite"><header><span class="eyebrow">${a.turn?'FOCUS · '+String(a.turn).padStart(2,'0')+' / 05':'FIRST BALL'}</span>${button(icon('replay',16)+' Listen again','replay',{style:'btn ghost replay',attrs:'aria-label="Listen to coach again"'})}</header><h2>${titleOf(key)}</h2>${!a.turn&&remembered?`<p class="focus-context">Last session: ${remembered}</p>`:''}${lastPlayerMessage?`<p class="focus-context"><strong>${ln==='hi'?'TUMNE KAHA':'YOU SAID'}</strong> ${safe(lastPlayerMessage)}</p>`:''}<div class="coach-says"><span class="eyebrow">COACH CRICBUDDY</span><p class="reply">${!a.turn?`${first()}, `:''}${safe(reply.cue)}</p></div>${reply.question?`<div class="coach-asks"><span class="eyebrow">${ln==='hi'?'AB TUM BATAO':'YOUR TURN'}</span><p>${safe(reply.question)}</p></div>`:''}${cue?`<p class="player-cue"><strong>PLAYER TIP</strong> ${cue}</p>`:''}${steps.length?`<div class="action-card"><div class="action-head"><span class="eyebrow">${icon('target',15)} ${a.actionCard?safe(a.actionCard.title):ln==='hi'?'AAJ KI REPS':'YOUR NEXT REPS'}</span><small>${done.length} / ${steps.length} tried</small></div><ol class="rep-list">${steps.map((x,i)=>`<li>${button(`<span class="rep-mark">${done.includes(i)?icon('check',14):String(i+1).padStart(2,'0')}</span><span>${safe(x)}</span>`,'toggle-step',{value:String(i),style:'rep-step'+(done.includes(i)?' done':''),attrs:`aria-pressed="${done.includes(i)}" aria-label="${done.includes(i)?'Mark not tried':'Mark tried'}: ${safe(x)}"`})}</li>`).join('')}</ol>${button(a.appliedDrill?'Saved to Today’s Drill':'Save as today’s drill','set-drill',{style:'btn secondary save-drill',start:'check',disabled:a.appliedDrill})}</div>`:''}</section>
 ${can?`<div class="chips" aria-label="Suggested replies">${((ln==='hi'?romanChips:chipsBy)[key]||chipsBy.opening).map(x=>button(safe(x),'chip',{value:x,style:'btn secondary'})).join('')}</div><form id="coach-form" class="compose"><label class="sr" for="entry">Ask your cricket coach</label><input id="entry" name="message" maxlength="250" required placeholder="${ln==='hi'?'Apni cricket ki dikkat batao…':'What happened in the nets?'}" value="${safe(memoInput)}" autocomplete="off">${button(icon('mic'),'record',{style:'btn icon',attrs:'aria-label="Start or stop speaking to coach" aria-pressed="false" id="record"'})}<button type="submit" class="btn primary send" aria-label="Send message">${icon('arrow')}</button></form><div id="mic-state" class="fine" aria-live="polite">Tap the mic and speak. Your final words are sent to Coach CricBuddy.</div>`:a.turn<5?`<div class="notice">${authConfigured()?'Your daily AI questions are used up. Come back tomorrow.':`You’re out of replies. Top up to continue this session. ${button('Open wallet','nav',{value:'account',style:'btn secondary'})}`}</div>`:''}
 ${a.turn?button(a.turn>=5?'Finish & get match note':'Finish session','finish',{end:'arrow',style:'btn '+(a.turn>=5?'primary':'ghost')}):''}</div></div>`;
}
function account(){return `${heading('PLAYER LOCKER','Your account.','Manage your gear, your coaching language, and your next session.')}`
 +(authConfigured()?`<p class="notice">${signedIn()?`Signed in as ${safe(playerEmail())}. ${aiRemaining??'50'} of 50 AI questions remain today.`:'Sign in to use the AI coach.'}</p>`:'')
 +`<div class="account-grid">${playerCard()}<section class="card wallet"><span class="eyebrow">${authConfigured()?'DAILY AI ALLOWANCE':'COACH WALLET'}</span><h2>${liveCredits()} <small>replies left</small></h2><progress value="${liveCredits()}" max="${authConfigured()?50:Math.max(data.purchased,1)}" aria-label="Remaining Coach Replies"></progress><p>${authConfigured()?'Resets at midnight UTC.':liveCredits()?'Pack expires '+fmt(data.expires):'No active replies. Select a practice pack below.'}</p>${button(profileEdit?'Hide preferences':'Edit coaching preferences','edit',{style:'btn secondary',end:'arrow'})}</section></div>`
 +(profileEdit?form(true):'')
 +(authConfigured()?'':`<div class="section-head"><h2>Top-up packs</h2><span>DEMO CHECKOUT</span></div><div class="packs">${packs.filter(p=>p.id!=='trial').map(p=>`<article class="card pack"><span class="eyebrow">${p.label}</span><h3>${p.name}</h3><b>₹${p.price}</b><p>${p.credits} replies · ${p.days} days</p>${button('Select pack','buy',{value:p.id,style:'btn secondary',end:'arrow'})}</article>`).join('')}</div>`)
 +(authConfigured()?'':`${data.packs.length?`<div class="section-head"><h2>Demo purchases</h2></div><section class="card notes">${data.packs.map(p=>`<p class="receipt">${packs.find(b=>b.id===p.id)?.name} <span>${fmt(p.at)}</span></p>`).join('')}</section>`:''}<p class="fine">This preview stores data on this device. No purchase or real payment is made.</p>`)
 +`${button('Reset local demo data','reset',{style:'btn ghost'})}`;}
function takeaway(key){const l=lessons[key];return l?.[loc()]?.match(/^[^.!?]+[.!?]?/)?.[0]||'Pick one thing to practise next.';}
function shareText(n){return `CricBuddy Match Note\n${profile().name} · Form ${n.form}/99\n${titleOf(n.key)}\nTakeaway: ${takeaway(n.key)}\nNext drill: ${n.drill?titleOf(n.drill):'Pick one skill before your next session.'}`;}
function modal(){
 if(!dialog)return '';
 if(dialog.type==='signin')return `<dialog open class="card modal" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><span class="eyebrow">PLAYER SIGN IN</span>${button(icon('close'),'dismiss',{style:'btn icon',attrs:'aria-label="Close sign in"'})}</div><h2 id="dialog-title">Get your AI coach.</h2><p>Choose how you want to sign in.</p>${googleEnabled()?button('Continue with Google','google',{style:'btn primary'}):''}<form id="signin-form"><label class="name-label">Email<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label><button type="submit" class="btn primary">Email me a sign-in link</button></form></dialog>`;
 if(dialog.type==='checkout'){
  const p=packs.find(b=>b.id===dialog.id);
  return `<dialog open class="card modal" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><span class="eyebrow">UPI SANDBOX</span>${button(icon('close'),'dismiss',{style:'btn icon',attrs:'aria-label="Close checkout"'})}</div><h2 id="dialog-title">${p.name}</h2><p>₹${p.price} · ${p.credits} replies · ${p.days} days</p><p class="notice">This only unlocks local demo credits. No QR code, UPI app, or money transfer is involved.</p>${button('Confirm simulated payment','pay',{value:p.id,style:'btn primary',end:'arrow'})}</dialog>`;
 }
 if(dialog.type==='install')return `<dialog open class="card modal" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><span class="eyebrow">ADD TO HOME SCREEN</span>${button(icon('close'),'dismiss',{style:'btn icon',attrs:'aria-label="Close install instructions"'})}</div><h2 id="dialog-title">Install CricBuddy</h2><p><strong>iPhone:</strong> Open in Safari → Share → Add to Home Screen.</p><p><strong>Android:</strong> In Chrome, open the menu → Install app or Add to home screen.</p><p class="fine">Installation needs HTTPS or localhost. If this preview is not installable, open its address directly in the browser.</p></dialog>`;
 if(dialog.type==='reset')return `<dialog open class="card modal" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><span class="eyebrow">LOCAL DATA</span>${button(icon('close'),'dismiss',{style:'btn icon',attrs:'aria-label="Cancel reset"'})}</div><h2 id="dialog-title">Clear this demo?</h2><p>This removes your local profile, demo purchases, and session notes on this browser.</p>${button('Clear local demo data','reset-confirm',{style:'btn primary'})}</dialog>`;
 const n=data.history.find(h=>h.id===dialog.id); if(!n)return '';
 return `<dialog open class="card modal match-note" aria-modal="true" aria-labelledby="dialog-title"><div class="modal-head"><span class="eyebrow">CRICBUDDY MATCH NOTE</span>${button(icon('close'),'dismiss',{style:'btn icon',attrs:'aria-label="Close match note"'})}</div><h2 id="dialog-title">${titleOf(n.key)}</h2><div class="note-score"><span>${safe(profile().name)}<small>${fmt(n.at)} · ${n.turn} COACH REPLIES</small></span><b>${n.form}<small>FORM</small></b></div><p><strong>One takeaway:</strong> ${safe(takeaway(n.key))}</p><p><strong>Next drill:</strong> ${n.drill?titleOf(n.drill):'Pick one skill before your next session.'}</p><div class="note-actions">${button('Share to WhatsApp','whatsapp',{start:'share',style:'btn primary'})}${button('Download card','download',{start:'download',style:'btn secondary'})}</div></dialog>`;
}
let origin=null;
function render(focus=false){
 const body={welcome,setup,trial,home,coach,account}[screen]();
 const mdl=modal(); $('#app').innerHTML=`${mast()}<main tabindex="-1" id="screen" class="page page-${screen}" ${mdl?'inert':''}>${body}</main>${['home','coach','account'].includes(screen)?`<div ${mdl?'inert':''}>${dock()}</div>`:''}${mdl?'<div class="shade">':''}${mdl}${mdl?'</div>':''}`;
 if(mdl) $('dialog button')?.focus();
 else if(focus) $('#screen')?.focus({preventScroll:true});
}
function openDialog(val){origin=document.activeElement?.dataset.act;dialog=val;render()}
function dismiss(){dialog=null;render();if(origin)document.querySelector(`button[data-act="${origin}"]`)?.focus();}
function phase(next){audioState=next;const el=$('#phase');if(el){el.dataset.phase=next;el.lastElementChild.textContent={idle:'Ready',speaking:'Speaking',listening:'Listening',thinking:'Thinking'}[next]}}
function stopVoice(){voiceToken++;if(audio){audio.pause();audio=null;}if(audioSource){try{audioSource.stop()}catch{}audioSource=null;}window.speechSynthesis?.cancel();phase('idle')}
function unlockAudio(){
 const AudioContext=window.AudioContext||window.webkitAudioContext;
 if(!AudioContext)return;
 try{audioContext ||= new AudioContext();if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});}catch{}
}
function playSavedVoice(key,mine){
 const clip=new Audio(`./voice/${loc()}-${key}.mp3`);audio=clip;
 clip.addEventListener('playing',()=>{if(mine===voiceToken)phase('speaking')});
 clip.addEventListener('ended',()=>{if(mine===voiceToken)phase('idle')});
 clip.addEventListener('error',()=>{if(mine===voiceToken){phase('idle');status('Voice clip unavailable. You can still read the coach’s reply.')}});
 clip.play().catch(()=>{if(mine===voiceToken){phase('idle');status('Tap Replay to start the audio.')}});
}
async function voice(key,manual=false,sample=false){
 if(manual)unlockAudio();
 if(data.muted&&!manual)return;
 if(data.muted&&manual){patch({muted:false});render();}
 stopVoice();const mine=voiceToken;
 const storedSpeech=data.active?.speechText;
 const speech=sample?lessons.opening?.[loc()]:((loc()==='hi'&&/[\u0900-\u097f]/.test(storedSpeech||'')?'':storedSpeech)||data.active?.replyText||data.active?.aiText||lessons[key]?.[loc()]);
 const savedVoice=speech===lessons[key]?.[loc()]&&(sample||!authConfigured());
 if(savedVoice){playSavedVoice(key,mine);return;}
 if(speech&&authConfigured()&&!signedIn()){voiceProblem='Sign in to hear Coach CricBuddy’s voice.';render();return;}
 const cacheKey=loc()+':'+speech;
 if(speech&&voiceEnabled&&(!authConfigured()||signedIn())&&(speechCache.has(cacheKey)||!voiceQuotaExhausted())){
  try{
   let url=speechCache.get(cacheKey);
   if(!url){phase('thinking');const response=await fetch('/api/speak',{method:'POST',headers:await apiHeaders(),body:JSON.stringify({text:speech,language:loc()})});if(!response.ok){if(response.status===429){const limit=await response.json().catch(()=>({}));aiVoiceRemaining=0;voiceResetAt=limit.resetAt||new Date(Math.ceil(Date.now()/86400000)*86400000).toISOString();render();}throw Object.assign(Error(`voice service ${response.status}`),{status:response.status});}url=URL.createObjectURL(await response.blob());speechCache.set(cacheKey,url);if(Number.isInteger(aiVoiceRemaining))aiVoiceRemaining=Math.max(0,aiVoiceRemaining-1);if(speechCache.size>8){const oldest=speechCache.keys().next().value;URL.revokeObjectURL(speechCache.get(oldest));speechCache.delete(oldest);}}
   if(mine!==voiceToken)return;
   voiceProblem='';$('#voice-problem')?.remove?.();
   if(audioContext?.state==='running'){
    try{
     const buffer=await audioContext.decodeAudioData(await (await fetch(url)).arrayBuffer());
     if(mine!==voiceToken)return;
     const source=audioContext.createBufferSource();source.buffer=buffer;source.connect(audioContext.destination);audioSource=source;
     source.onended=()=>{if(mine===voiceToken){audioSource=null;phase('idle')}};source.start();phase('speaking');return;
    }catch{}
   }
   const clip=new Audio(url);audio=clip;clip.addEventListener('playing',()=>{if(mine===voiceToken)phase('speaking')});clip.addEventListener('ended',()=>{if(mine===voiceToken)phase('idle')});clip.addEventListener('error',()=>{if(mine===voiceToken){phase('idle');status('Voice playback failed. Tap Replay to try again.')}});await clip.play();return;
  }catch(error){if(mine!==voiceToken)return;phase('idle');if(authConfigured()){voiceProblem=error.status===429?'':error?.name==='NotAllowedError'?'Tap Listen again to hear Coach CricBuddy.':error.status===401?'Sign in again to hear Coach CricBuddy.':'Coach CricBuddy’s voice is temporarily unavailable. His reply stays on screen; tap Listen again to retry.';render();return;}if(error.status!==429)status('AI voice is temporarily unavailable. Using another voice.');}
 }
 if(authConfigured()){
  if(!voiceQuotaExhausted()&&!voiceProblem){voiceProblem='Coach CricBuddy’s voice is temporarily unavailable. His reply stays on screen; tap Listen again to retry.';render();}
  return;
 }
 if(savedVoice){playSavedVoice(key,mine);return;}
 if(speech&&window.speechSynthesis&&window.SpeechSynthesisUtterance){
  const utterance=new window.SpeechSynthesisUtterance(speech),voices=window.speechSynthesis.getVoices?.()||[],hindi=loc()==='hi'&&/[\u0900-\u097f]/.test(speech);
  utterance.lang=hindi?'hi-IN':'en-IN';utterance.voice=(hindi?voices.find(v=>v.lang?.toLowerCase()==='hi-in'&&/natural|premium|enhanced/i.test(v.name))||voices.find(v=>v.lang?.toLowerCase()==='hi-in'):null)||voices.find(v=>v.lang?.toLowerCase()==='en-in'&&/natural|premium|enhanced/i.test(v.name))||voices.find(v=>v.lang?.toLowerCase()==='en-in')||voices.find(v=>/^en-/i.test(v.lang)&&/natural|premium|enhanced/i.test(v.name))||voices.find(v=>/^en-/i.test(v.lang))||null;
  utterance.rate=1;utterance.pitch=1;
  utterance.onstart=()=>{if(mine===voiceToken)phase('speaking')};utterance.onend=()=>{if(mine===voiceToken)phase('idle')};utterance.onerror=()=>{if(mine===voiceToken){phase('idle');status('Voice playback failed. You can read the reply on screen.');}};
  try{window.speechSynthesis.speak(utterance)}catch{phase('idle');status('Voice playback failed. You can read the reply on screen.')}return;
 }
 status('This browser cannot speak the new reply. You can read it on screen.');
}
function start(mode){
 if(authConfigured()&&!signedIn()){openDialog({type:'signin'});return;}
 if(!data.profile){nav('setup');status('Complete your player profile to start coaching.');return;}
 const next=model.start(data,mode,Date.now(),model.cryptoId(),authConfigured());
 if(!next){nav('trial');status('Complete the demo setup to start coaching.');return;}
 persist(next);nav('coach');voice(focusKey());
}
function resume(){if(!data.active){start('fix');return}nav('coach');voice(focusKey());}
async function submit(text){
 if(!data.active||stopped||!text.trim()||data.active.turn>=5||!liveCredits())return;
 stopped=true;
 await configReady;
 if(!configLoaded){stopped=false;status('Could not connect to the AI coach. Reload and try again.');return;}
 if(authConfigured()&&!aiEnabled){stopped=false;status('AI coach is not configured on the server. Please try again later.');return;}
 if(authConfigured()&&!signedIn()){stopped=false;openDialog({type:'signin'});return;}
 stopDictation();stopVoice();phase('thinking');
 let ball=data.active.ball;
 if(/\b(tennis|tape.ball)\b/i.test(text))ball='tennis';
 if(/\b(leather|season.ball|red.ball)\b/i.test(text))ball='leather';
 const id=data.active.id,requestId=model.cryptoId(),key=chooseLesson(text,profile(),data.active.mode,data.active.key,ball);
 const priorKeys=data.active.usedKeys|| (data.active.turn?[data.active.key]:data.history[0]?.usedKeys||[]),previousReply=data.active.replyText||data.active.aiText||'';
 const conversation=Array.isArray(data.active.conversation)&&data.active.conversation.length?data.active.conversation.slice(-4):Array.isArray(data.history[0]?.conversation)?data.history[0].conversation.slice(-2):[];
 const previousFocus=data.active.turn?data.active.key:data.history[0]?.key||data.active.key;
 let aiText='',speechText='',actionCard=null;
 if(aiEnabled){try{const response=await fetch('/api/coach',{method:'POST',headers:await apiHeaders(),body:JSON.stringify({message:text,profile:profile(),mode:data.active.mode,previousFocus,previousReply,conversation,activeDrill:data.drill?(data.drill.title||titleOf(data.drill.key)):''})});if(response.ok){const result=await response.json();aiText=result.text||'';speechText=result.speechText||'';actionCard=result.actionCard||null;if(Number.isInteger(result.remainingToday))aiRemaining=result.remainingToday;}else {if(response.status===429){aiRemaining=0;status('Daily AI limit reached. Try again tomorrow.');render();}else if(response.status===401)status('Sign in again to continue.');else status('AI coach unavailable. Please try again.');if(authConfigured()){stopped=false;phase('idle');return;}}}catch{status('AI coach unavailable. Please try again.');if(authConfigured()){stopped=false;phase('idle');return;}}}
 if(aiText&&aiText.trim().toLowerCase()===previousReply.trim().toLowerCase()){
  if(authConfigured()){stopped=false;phase('idle');status('Coach repeated the last reply. Please try again.');return;}
  aiText='';
 }
 setTimeout(()=>{
   stopped=false;
   if(screen!=='coach'||data.active?.id!==id)return;
   const next=model.turn(data,key,requestId,id,Date.now(),ball,authConfigured());
   if(!next){phase('idle');return;}
   const replyText=aiText||localReply(key,loc(),text,priorKeys);
   persist({...next,active:{...next.active,aiText,replyText,actionCard,completedSteps:[],appliedDrill:false,speechText:aiText?speechText:'',usedKeys:[...priorKeys,key].slice(-5),conversation:[...conversation,{player:String(text).slice(0,250),coach:replyText}].slice(-4)}});memoInput='';phase('idle');render();voice(key);
   if(data.active.turn>=5)document.querySelector('[data-act="finish"]')?.focus({preventScroll:true});
 },240);
}
function micMessage(message){const field=$('#mic-state');if(field)field.textContent=message;}
function stopDictation(){if(recognition){const r=recognition;recognition=null;try{r.abort()}catch{}}if(recorder){const r=recorder;recorder=null;if(r.state!=='inactive')r.stop()}recordStream?.getTracks().forEach(t=>t.stop());recordStream=null;clearTimeout(recordTimer);$('#record')?.setAttribute('aria-pressed','false');}
async function recordAudio(){
 try{
  recordStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  const type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
  const r=new MediaRecorder(recordStream,type?{mimeType:type}:undefined),chunks=[];recorder=r;
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  r.onstop=async()=>{if(recorder!==r)return;recorder=null;recordStream?.getTracks().forEach(t=>t.stop());recordStream=null;clearTimeout(recordTimer);$('#record')?.setAttribute('aria-pressed','false');phase('thinking');micMessage('Transcribing your voice…');try{const payload=await recordingPayload(chunks,r.mimeType);const response=await fetch('/api/transcribe',{method:'POST',headers:await apiHeaders(),body:JSON.stringify(payload)});if(!response.ok)throw Object.assign(Error('Transcription request failed'),{status:response.status});const spoken=romanize((await response.json()).text||'');if(!spoken){phase('idle');micMessage('No speech heard. Tap the mic and try again.');return;}memoInput=spoken;const field=$('#entry');if(field)field.value=spoken;micMessage('You said: '+spoken);submit(spoken);}catch(err){phase('idle');micMessage(err.message==='Empty recording'?'No audio was recorded. Tap the mic, speak, then tap it again.':err.status===401?'Sign in again to use the microphone.':err.status===429?'Daily microphone limit reached. Type your reply.':'Could not transcribe this recording. Please try again or type your reply.');}};
  r.start();phase('listening');$('#record')?.setAttribute('aria-pressed','true');micMessage('Listening… tap the mic again when you finish.');recordTimer=setTimeout(()=>{if(recorder===r&&r.state==='recording')r.stop()},20000);
 }catch(err){stopDictation();phase('idle');micMessage(err?.name==='NotAllowedError'?'Microphone blocked. Allow it in your browser settings and try again.':'Microphone unavailable. Check your input device or type your reply.');}
}
function dictation(){
 if(authConfigured()&&!signedIn()){openDialog({type:'signin'});return;}
 if(recorder){if(recorder.state==='recording')recorder.stop();return;}
 if(recognition){stopDictation();phase('idle');micMessage('Dictation stopped. Tap the mic to try again.');return;}
 if(!isSecureContext){micMessage('Microphone needs HTTPS or localhost. Open this app at http://localhost:4173.');return;}
 stopVoice();
 if(aiEnabled&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder){recordAudio();return;}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){micMessage('This browser cannot transcribe speech in demo mode. Open in Chrome, enable AI on the server, or type your reply.');return;}
 const r=new SR();r.lang=loc()==='hi'?'hi-IN':'en-IN';r.interimResults=true;r.continuous=false;recognition=r;let gotFinal=false,hadError=false;
 const startText=$('#entry').value;
 r.onstart=()=>{if(recognition!==r)return;phase('listening');$('#record')?.setAttribute('aria-pressed','true');micMessage('Listening… speak now. Your reply sends when you finish.');};
 r.onresult=e=>{if(recognition!==r)return;const raw=Array.from(e.results,x=>x[0].transcript).join(' ');
 const text=romanize(raw);
 const el=$('#entry');if(el&&text){el.value=(startText+(startText?' ':'')+text).slice(0,250);memoInput=el.value;micMessage('Heard: '+text);}if(Array.from(e.results,x=>x.isFinal).some(Boolean)&&el?.value){gotFinal=true;const spoken=el.value;stopDictation();phase('idle');submit(spoken);}};
 r.onerror=e=>{if(recognition!==r||e.error==='aborted')return;hadError=true;const message=({'not-allowed':'Microphone blocked. Allow access in browser settings and try again.','service-not-allowed':'Speech service blocked. Enable AI on the server or type your reply.','network':'Speech service is offline. Try again or type your reply.','no-speech':'No speech heard. Tap the mic and speak closer to your device.'})[e.error]||'Speech recognition failed. Try again or type your reply.';stopDictation();phase('idle');micMessage(message);};
 r.onend=()=>{if(recognition!==r)return;recognition=null;phase('idle');$('#record')?.setAttribute('aria-pressed','false');if(!gotFinal&&!hadError)micMessage(memoInput?'Review the text and press Send.':'No speech heard. Tap the mic and try again.');};
 try{r.start()}catch{stopDictation();phase('idle');micMessage('Microphone could not start. Check browser permissions or type your reply.');}
}
function cardPNG(n){
 const c=document.createElement('canvas');c.width=900;c.height=1000;
 const g=c.getContext('2d');g.fillStyle='#102521';g.fillRect(0,0,900,1000);
 g.strokeStyle='#91b884';g.lineWidth=3;g.strokeRect(50,50,800,900);
 g.fillStyle='#d4fd96';g.font='bold 28px system-ui';g.fillText('CRICBUDDY / MATCH NOTE',88,135);
 g.fillStyle='#efefe2';g.font='bold 60px system-ui';
 function wrap(s,x,y,width,line){let chunk='';for(const word of s.split(/\s+/)){const check=chunk?chunk+' '+word:word;if(chunk&&g.measureText(check).width>width){g.fillText(chunk,x,y);y+=line;chunk=word;}else chunk=check;}if(chunk)g.fillText(chunk,x,y);return y+line;}
 let y=wrap(titleOf(n.key),88,246,720,65);g.font='32px system-ui';y=wrap(profile().name+' · Form '+n.form+'/99',88,y+25,720,41);
 g.font='bold 24px system-ui';g.fillStyle='#d4fd96';g.fillText('TAKEAWAY',88,y+70);g.fillStyle='#efefe2';g.font='32px system-ui';y=wrap(takeaway(n.key),88,y+122,690,43);
 g.font='bold 24px system-ui';g.fillStyle='#d4fd96';g.fillText('NEXT DRILL',88,y+55);g.fillStyle='#efefe2';g.font='32px system-ui';wrap(n.drill?titleOf(n.drill):'Pick one skill before your next session.',88,y+105,690,43);
 const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='CricBuddy-Match-Note.png';a.click();
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,v=b.dataset.value;
 if(a==='signin')openDialog({type:'signin'});
 if(a==='google'){
  b.disabled=true;
  try{await signInGoogle();}catch{b.disabled=false;status('Google sign-in could not start. Please try again or use an email link.');}
 }
 if(a==='signout'){await signOut();aiRemaining=null;aiVoiceRemaining=null;voiceResetAt=null;render();}
 if(a==='nav'){if(v==='coach')resume();else nav(v);}
 if(a==='enter'){patch({entered:true});nav(data.trial?'home':data.profile?'trial':'setup');}
 if(a==='sample'){if(audio&&!audio.paused){stopVoice();}else voice('opening',true,true);}
 if(a==='start'){if(data.active){resume();status('Finish your current session before starting another.');}else start(v);}
 if(a==='resume')resume();
 if(a==='exit')nav('home');
 if(a==='mute'){const on=!data.muted;patch({muted:on});if(on)stopVoice();render();if(!on)voice(focusKey());}
 if(a==='replay')voice(focusKey(),true);
 if(a==='toggle-step'&&data.active){const index=Number(v),steps=data.active.actionCard?.steps||parts(data.active.key);if(Number.isInteger(index)&&index>=0&&index<steps.length){const done=data.active.completedSteps||[];patch({active:{...data.active,completedSteps:done.includes(index)?done.filter(x=>x!==index):[...done,index].sort()}});render();}}
 if(a==='chip')submit(v);
 if(a==='record')dictation();
 if(a==='set-drill'&&(data.active?.actionCard?.steps||parts(data.active?.key)).length){patch({drill:{key:data.active.key,title:data.active.actionCard?.title,steps:data.active.actionCard?.steps,at:Date.now()},active:{...data.active,appliedDrill:true}});render();status('Saved to Today’s Drill.');}
 if(a==='drill-done'){const n=model.complete(data);if(n){persist(n);render();status('Nice work. Your form and streak are updated.');}}
 if(a==='finish'){const n=model.finish(data);if(n){const id=data.active.id;persist(n);nav('home');openDialog({type:'note',id});}}
 if(a==='note')openDialog({type:'note',id:v});
 if(a==='dismiss')dismiss();
 if(a==='buy')openDialog({type:'checkout',id:v});
 if(a==='pay'&&dialog?.type==='checkout'&&dialog.id===v&&!checkoutPending){
  checkoutPending=true;const n=model.buy(data,v);if(n){persist(n);nav(v==='trial'?'home':'account');status('Demo replies added. No payment was taken.');}else status('This pack cannot be added.');checkoutPending=false;
 }
 if(a==='edit'){profileEdit=!profileEdit;render();if(profileEdit)$('#profile-form')?.scrollIntoView({block:'nearest'});}
 if(a==='install'){if(installEvent){const ev=installEvent;installEvent=null;try{await ev.prompt();const result=await ev.userChoice;if(result?.outcome==='accepted')status('App installation accepted.');}catch{openDialog({type:'install'});}}else openDialog({type:'install'});}
 if(a==='hide-install'){patch({installHidden:true});render();}
 if(a==='reset')openDialog({type:'reset'});
 if(a==='reset-confirm'){persist(model.fresh());nav('welcome');status('Demo data cleared.');}
 if(['download','whatsapp'].includes(a)){const n=data.history.find(h=>h.id===dialog?.id);if(!n)return;if(a==='download')cardPNG(n);else window.open('https://wa.me/?text='+encodeURIComponent(shareText(n)),'_blank','noopener,noreferrer');}
});
document.addEventListener('input',e=>{if(e.target.id==='entry')memoInput=e.target.value;});
document.addEventListener('submit',e=>{
 if(e.target.id==='signin-form'){
  e.preventDefault();const address=String(new FormData(e.target).get('email')||'').trim();
  if(address)requestMagicLink(address).then(()=>{dismiss();status('Check your email for the sign-in link.');}).catch(err=>status(err.message));
 }
 if(e.target.id==='profile-form'){e.preventDefault();const p={...profile(),...Object.fromEntries(new FormData(e.target))};p.name=(p.name||'').trim();if(!model.validate(p)){status('Complete every profile field and enter at least two characters.');return;}patch({profile:p,trial:authConfigured()?true:data.trial});if(authConfigured()){profileEdit=false;nav(data.active?'account':'home');status('Preferences saved.');}else if(data.trial){profileEdit=false;nav('account');status('Preferences saved.');}else nav('trial');}
 if(e.target.id==='coach-form'){e.preventDefault();submit(new FormData(e.target).get('message')||'');}
});
document.addEventListener('keydown',e=>{
 if(!dialog)return;
 if(e.key==='Escape'){e.preventDefault();dismiss();}
 if(e.key==='Tab'){const xs=Array.from(document.querySelectorAll('dialog button:not(:disabled)'));if(!xs.length)return;if(e.shiftKey&&document.activeElement===xs[0]){e.preventDefault();xs.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===xs.at(-1)){e.preventDefault();xs[0].focus();}}
});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{});
render();
