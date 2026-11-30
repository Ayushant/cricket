const lesson=(title,hiTitle,en,hi,steps,hiSteps)=>({title,hiTitle,en,hi,steps,hiSteps});
export const lessons={
  opening:lesson('First ball','Pehli ball','Good to see you. Let’s fix one thing today, not ten. What do you want to work on first?','Chalo, aaj ek cheez theek karte hain, das nahi. Sabse pehle kis cheez par kaam karein?'),
  returning:lesson('Pick up where you left off','Kal se aage','Welcome back. Let’s check what changed since your last session. What felt better when you tried the drill?','Phir se milkar achha laga. Pichhli practice se kya badla? Drill karte waqt kya behtar laga?'),
  plan:lesson('A 15-minute nets plan','15 minute ka nets plan','Make the first five minutes easy. Then practise one shot, and finish with a pressure round. Which shot costs you the most runs?','Pehle paanch minute aaraam se khelo. Phir ek shot ki practice karo, aur aakhir mein pressure round rakho. Kis shot par sabse zyada dikkat hoti hai?',['5 min: warm up and shadow-bat','7 min: repeat one shot off gentle feeds','3 min: play six balls with a target'],['5 minute: warm-up aur shadow batting','7 minute: dheemi ball par ek shot baar-baar khelo','3 minute: chhe ball mein ek target rakho']),
  match:lesson('The first-over plan','Pehle over ka plan','Don’t decide to attack before you’ve seen the pace. Watch the first two balls closely, then take the easy single. Are you opening the batting or coming in later?','Pehle pace samjho, phir attack karo. Pehli do ball dhyaan se dekho, phir aasaan single lo. Opening karoge ya baad mein aaoge?',['Before the innings: pick a safe scoring area','First two balls: watch pace and bounce','Next four: look for the easy single'],['Innings se pehle: ek safe scoring area chuno','Pehli do ball: pace aur bounce dekho','Agli chaar ball: aasaan single dhoondo']),
  tennis:lesson('Hit with a steady base','Stable base se shot','Try this: land softly and keep your head steady before swinging. Start at half speed. Do you lose balance when the ball is full or short?','Halka pair rakho aur swing se pehle sir stable rakho. Aadhi speed se shuru karo. Full ball pe balance jaata hai ya short ball pe?',['6 slow shadow swings with a stable finish','6 gentle feeds aimed straight down the ground','6 match-speed balls; reset after each swing'],['6 slow shadow swings, finish stable rakho','6 aasan feeds, seedha ground mein khelo','6 match-speed ball, har swing ke baad reset']),
  leather:lesson('Play it under your eyes','Ball ko paas aane do','Wait a fraction longer and meet the ball under your eyes. Keep the bat close instead of reaching away from your body. Is the edge coming off the front foot or back foot?','Ball ko thoda paas aane do. Bat ko shareer ke kareeb rakho, door jaakar mat khelo. Edge front foot par lagta hai ya back foot par?',['6 shadow drives; hold your finish','6 gentle feeds; meet the ball later','6 new-ball feeds; count clean contacts, not runs'],['6 shadow drives, finish hold karo','6 gentle feeds, ball ko thoda late khelo','6 new-ball feeds, clean contact gino, runs nahi']),
  bowler:lesson('Land the yorker','Yorker ki practice','Put a small towel just in front of the crease. Bowl at a comfortable pace until you can hit it twice in a row. Does your yorker usually land short or turn into a full toss?','Crease ke just aage ek chhota towel rakho. Aaraam se bowl karo, jab tak do baar lagataar target hit na ho. Tumhari yorker short padti hai ya full toss ban jaati hai?',['Place a small towel in the yorker zone','Bowl six at a comfortable pace','Count hits and only add pace when the landing is consistent'],['Yorker zone mein chhota towel rakho','Aaraam ki pace par chhe ball daalo','Hits gino, length stable ho tab pace badhao']),
  full:lesson('Make room for the full ball','Full ball ke liye jagah','A big step can trap you when the ball is full. Take a smaller step and let the bat come through straight. Does that feel easier when you try it slowly?','Full ball par bada step tumhe phansa sakta hai. Chhota step lo aur bat seedha lao. Dheere try karne par aasaan lagta hai?',['Mark a small front-foot step','Shadow-bat six straight swings','Try six soft full-length feeds'],['Chhote front-foot step ke liye mark lagao','Chhe seedhe shadow swings karo','Chhe soft full-length feeds try karo']),
  short:lesson('Give yourself time','Apne aap ko waqt do','Pick up the length early and start with a controlled leave or a soft block. There’s no need to pull every short ball. Do you pick up that length early enough?','Length jaldi pakdo aur pehle ball chhodna ya soft block try karo. Har short ball ko pull karna zaroori nahi. Kya length time par samajh aati hai?',['Read length from a safe distance','Use soft feeds first, with appropriate protection','Choose one safe response before adding pace'],['Safe distance se length padho','Protection ke saath soft feeds se shuru karo','Pace badhane se pehle ek safe response chuno']),
  specify:lesson('Start with the ball','Ball type chuno','Before we change the technique, tell me what ball you’re using. A tennis-ball session and a leather-ball net need different starting points. Which one is it today?','Technique badalne se pehle ball type batao. Tennis ball aur leather ball ke nets alag hote hain. Aaj kaunsi ball hai?'),
  pressure:lesson('Reset between balls','Har ball ke baad reset','After a mistake, look away, breathe once, and pick one job for the next ball. That’s your reset. Does pressure make you rush your shot or hesitate?','Galti ke baad nazar hatao, ek saans lo, aur agli ball ke liye ek kaam chuno. Yahi reset hai. Pressure mein shot jaldi lete ho ya ruk jaate ho?',['One breath after each ball','Pick one cue, such as “watch the ball”','Finish a six-ball round without judging the last shot'],['Har ball ke baad ek saans','Ek cue chuno, jaise “ball dekho”','Pichhla shot judge kiye bina chhe ball poori karo']),
  fitness:lesson('A safe warm-up','Safe warm-up','Start easy: walk, move your joints, then build up gently before bowling or sprinting. Stop if anything hurts. Are you preparing for nets or for a match?','Dheere shuru karo: walk, joints move karo, phir bowling ya sprint se pehle pace badhao. Dard ho toh ruk jao. Nets ke liye taiyaar ho ya match ke liye?',['Two minutes of easy movement','Controlled arm circles and gentle leg movements','Ease into a few practice deliveries or short runs'],['Do minute halki movement','Aaraam se arm circles aur leg movements','Thodi practice bowling ya short runs se pace badhao']),
  field:lesson('Throw to a target','Target par throw','Get your feet behind the ball before you pick it up. Aim at one small target rather than throwing as hard as you can. Is your bigger problem the pickup or the throw?','Ball uthaane se pehle pair uske peeche lao. Puri taakat se throw karne ki jagah ek chhota target chuno. Pickup mein dikkat hai ya throw mein?',['Roll six balls to a partner','Practise clean pickups with balanced feet','Throw to one marked target, then swap'],['Partner ko chhe ball roll karo','Balance ke saath clean pickup karo','Ek marked target par throw karo, phir swap']),
  gear:lesson('Check your kit','Kit check karo','Start with equipment that fits and suits your ball format. For leather-ball nets, ask your coach to check your protective kit before you start. Which item are you choosing?','Fit aur ball format ke hisaab se equipment chuno. Leather-ball nets se pehle coach se protective kit check karao. Kaunsi cheez chun rahe ho?'),
  injury:lesson('Put safety first','Pehle safety','If you’re hurt, stop playing and tell a parent, coach or healthcare professional. I can help with a practice plan once you’re cleared to play. Is there an adult or coach with you?','Chot lagi hai toh khelna band karo aur parent, coach ya doctor ko batao. Jab khelne ki permission mile, main practice plan mein madad karunga. Kya koi coach ya bada saath hai?'),
  redirect:lesson('Back to cricket','Cricket par waapas','I can help with cricket technique, tactics, mindset and practice. Let’s take it back to the nets. Would you like help with batting or bowling?','Main cricket ki technique, tactics aur practice mein madad karta hoon. Chalo, nets par waapas aate hain. Batting mein madad chahiye ya bowling mein?'),
  clarify:lesson('Name the symptom','Dikkat batao','Let’s get specific before changing anything. Tell me one moment from your last over that didn’t go to plan. Was it a batting, bowling, or fielding problem?','Badalne se pehle dikkat pakadte hain. Pichhle over ka ek moment batao jo plan ke hisaab se nahi hua. Batting, bowling ya fielding mein dikkat thi?')
};
export const packs=[
 {id:'trial',name:'Academy Starter Trial',price:9,days:3,credits:40,label:'ONE-TIME ENTRY'},
 {id:'week',name:'Weekend Match Booster',price:49,days:7,credits:120,label:'MATCH WEEK'},
 {id:'nets',name:'15-Day Nets Pass',price:99,days:15,credits:300,label:'PRACTICE BLOCK'},
 {id:'pro',name:'Pro Cricketer Monthly',price:249,days:30,credits:800,label:'FULL SEASON MODE'}
];
export const groups={
 age:[['kid','Under 14'],['youth','14–24'],['adult','25+']],
 gender:[['male','Male'],['female','Female'],['other','Other / prefer not to say']],
 ball:[['tennis','Tennis ball'],['leather','Leather ball'],['both','Both formats']],
 skill:[['beginner','Beginner'],['intermediate','Intermediate'],['advanced','Advanced']],
 lang:[['en','English'],['hi','Hinglish']]
};
const match=(text,re)=>re.test(text);
export function chooseLesson(value,profile={},mode='fix',prior='',ballOverride=''){
 const t=value.toLowerCase().normalize('NFKC'); let ball=ballOverride||profile.ball;
 if(match(t,/\b(tennis|tape.ball)\b/)) ball='tennis';
 if(match(t,/\b(leather|season.ball|red.ball)\b/)) ball='leather';
 if(match(t,/\b(injur\w*|concussion|dard|chot|swelling|hurt)\b/)) return 'injury';
 if((prior==='fitness'&&match(t,/\b(nets|match)\b/))||match(t,/\b(warm.?up|fitness|recover\w*|stretch\w*|hydration|sleep)\b/))return 'fitness';
 if(match(t,/\b(pickup|field\w*|throw\w*|catch\w*)\b/) && !match(t,/\b(field placement|field set)\b/))return 'field';
 if(match(t,/\b(protection|helmet|gloves|kit|equipment|bat size|pads)\b/))return 'gear';
 if(match(t,/\b(pressure|nervous|mindset|hesitat\w*|confidence|rush\w*|jaldi|ghabra\w*)\b/))return 'pressure';
 if(match(t,/\b(plan|practice|session|drill|nets|routine|taiyaari)\b/) && !match(t,/\b(yorker|bowling|full toss)\b/))return 'plan';
 if(match(t,/\b(match|opening|open the batting|come in later|first over|field placement|chase|turf)\b/))return 'match';
 if(match(t,/\b(yorker|bowling|bowler|bowl|googly|inswing|cutter|full toss)\b/))return 'bowler';
 if(match(t,/\b(full ball|full length|step|front foot)\b/))return 'full';
 if(match(t,/\b(short ball|bounce|pull shot|back foot)\b/))return 'short';
 if(match(t,/\b(money|crypto|stocks|coding|songs?|movie|politics|recipe|weather|homework|football|joke)\b/))return 'redirect';
 if(match(t,/\b(bat\w*|balance|power|hit|swing|drive|edge|shot|timing|tennis|leather|sixes|ball)\b/)){
  return ball==='both'?'specify':ball==='leather'?'leather':'tennis';
 }
 if(prior&&lessons[prior]&&t.trim().split(/\s+/).length<=4)return prior;
 if(mode==='plan' && prior!=='plan')return 'plan';
 if(mode==='match' && prior!=='match')return 'match';
 return 'clarify';
}
const followUpQuestions={
 en:['What happened when you tried that on the next ball?','Did it feel more controlled, or did the same problem return?','Which part still breaks down when you add pace?','What would you change for your next six balls?'],
 hi:['Agli ball par try kiya toh kya badla?','Zyada control mila, ya wahi dikkat aayi?','Pace badhaane par kaunsa hissa phir bigadta hai?','Agli chhe ball ke liye kya badloge?']
};
const noDrillFollowUps={
 opening:{en:['Tell me the exact ball or shot that felt wrong. Was it batting, bowling, or fielding?','Pick one moment from the last over. What did the ball do just before the mistake?'],hi:['Ek exact ball ya shot batao jo galat laga. Batting, bowling ya fielding?','Pichhle over ka ek moment chuno. Galti se just pehle ball ne kya kiya?']},
 returning:{en:['What changed since the last drill? Give me one ball that felt better or worse.','Let us compare the next six balls. Which one still causes trouble?'],hi:['Pichhli drill ke baad kya badla? Ek ball batao jo behtar ya kharaab lagi.','Agli chhe ball compare karo. Kaunsi abhi bhi dikkat de rahi hai?']},
 specify:{en:['Which ball are you using right now: tennis or leather? That changes the first cue.','If you use both, choose the one you will practise with today. Tennis or leather?'],hi:['Abhi kaunsi ball use kar rahe ho: tennis ya leather? Pehla cue usse badlega.','Dono khelte ho toh aaj ki practice ke liye ek chuno. Tennis ya leather?']},
 gear:{en:['For leather-ball nets, have a coach check the fit before you play. Is it your helmet, pads, gloves, or bat?','Try the item on during a gentle shadow swing. Where does it feel loose or restrictive?'],hi:['Leather-ball nets se pehle coach se fit check karao. Helmet, pads, gloves ya bat mein dikkat hai?','Halka shadow swing karke dekho. Kahan loose ya tight lagta hai?']},
 injury:{en:['Please stop practising if it still hurts and tell a parent, coach, or healthcare professional. Are you safely off the field?','Do not test the injury with another delivery. Has an adult or healthcare professional checked it?'],hi:['Dard hai toh practice roko aur parent, coach ya doctor ko batao. Kya tum abhi field se bahar ho?','Chot ko aur ball daal kar test mat karo. Kya kisi bade ya doctor ne check kiya?']},
 redirect:{en:['Let us keep this about your cricket. Is the next thing you want to improve batting or bowling?','Give me one moment from your last net session and I will help you choose a cue.'],hi:['Cricket par wapas aate hain. Agli cheez batting mein sudhaarni hai ya bowling mein?','Pichhli net session ka ek moment batao, phir ek cue chunenge.']},
 clarify:{en:['Describe the ball, your movement, and what went wrong in one sentence.','Was the problem timing, balance, line, length, or fielding? Pick the closest one.'],hi:['Ek line mein ball, apni movement, aur dikkat batao.','Dikkat timing, balance, line, length ya fielding mein thi? Ek chuno.']}
};
export function localReply(key,language='en',message='',priorKeys=[]){
 const lesson=lessons[key]||lessons.clarify,lang=language==='hi'?'hi':'en';
 const repeated=priorKeys.filter(x=>x===key).length;
 if(!repeated){
  if(key==='bowler'&&/full toss/i.test(message))return lang==='hi'?'Full toss ban raha hai toh pace thoda kam karo aur towel par release point pakdo. Agli chhe ball mein kitni target par lagi?':'If it becomes a full toss, ease the pace and aim for the towel. How many of your next six land near it?';
  if(key==='bowler'&&/too short|short pad|short land/i.test(message))return lang==='hi'?'Yorker short pad rahi hai toh run-up steady rakho aur towel ko target banao. Agli chhe mein kitni target ke paas gayi?':'If the yorker lands short, keep the run-up steady and use the towel as a target. How many of your next six get close?';
  return lesson[lang];
 }
 const steps=lesson[lang==='hi'?'hiSteps':'steps']||[];
 if(steps.length){
  const step=steps[Math.min(repeated-1,steps.length-1)];
  const lead=lang==='hi'?['Theek, ab ek chhota change try karo:','Ab isi par build karte hain:','Achha, ab match pace par check karo:','Ek baar aur simple rakhte hain:'][Math.min(repeated-1,3)]:['Let us change one thing:','Now build on that:','Try it closer to match pace:','Keep it simple for one more set:'][Math.min(repeated-1,3)];
  return `${lead} ${step.replace(/[.!?]+$/,'')}. ${followUpQuestions[lang][Math.min(repeated-1,3)]}`;
 }
 const options=noDrillFollowUps[key]?.[lang]||noDrillFollowUps.clarify[lang];
 return options[(repeated-1)%options.length];
}
export const chipsBy={
 opening:['Fix my batting','Practise yorkers'],returning:['Fix my batting','Build a practice plan'],plan:['My timing is off','I lose balance'],match:['Opening the batting','I rush under pressure'],tennis:['Full ball','Short ball'],leather:['Front foot','Back foot'],bowler:['I bowl too short','It becomes a full toss'],full:['Short ball','Build a practice plan'],short:['I rush under pressure','Make a practice plan'],specify:['Tennis ball','Leather ball'],pressure:['I rush my shot','Build a practice plan'],fitness:['Preparing for nets','Preparing for a match'],field:['Fielding pickup','My throw'],gear:['Leather-ball batting','Build a practice plan'],injury:['Make a future practice plan','Match preparation'],redirect:['Fix my batting','Practise yorkers'],clarify:['Batting timing','Bowling yorkers']
};
export const romanChips={
 opening:['Meri batting theek karo','Yorker ki practice'],returning:['Meri batting theek karo','Practice plan banaao'],plan:['Meri timing kharab hai','Balance bigadta hai'],match:['Main batting open karta hoon','Pressure mein jaldi karta hoon'],tennis:['Full ball','Short ball'],leather:['Front foot','Back foot'],bowler:['Yorker short padti hai','Full toss ban jaati hai'],full:['Short ball','Practice plan banaao'],short:['Pressure mein shot jaldi leta hoon','Practice plan banaao'],specify:['Tennis ball','Leather ball'],pressure:['Shot jaldi le leta hoon','Practice plan banaao'],fitness:['Nets ki taiyaari','Match ki taiyaari'],field:['Fielding pickup','Mera throw'],gear:['Leather ball batting','Practice plan banaao'],injury:['Future practice plan','Match ki taiyaari'],redirect:['Meri batting theek karo','Yorker ki practice'],clarify:['Batting timing','Bowling yorker']
};
// Browser dictation is best effort. Keep readable Roman Hindi if the provider returns Hindi script.
const hv=Object.fromEntries(Object.entries({'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऋ':'ri'}));
const hm={'ा':'aa','ि':'i','ी':'ee','ु':'u','ू':'oo','े':'e','ै':'ai','ो':'o','ौ':'au','ृ':'ri','्':''};
const hc={'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'ng','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'ny','ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n','प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h','क़':'q','ख़':'kh','ग़':'gh','ज़':'z','ड़':'r','ढ़':'rh','फ़':'f'};
const hints={'बल्लेबाजी':'batting','बल्लेबाज़ी':'batting','बॉलिंग':'bowling','गेंदबाजी':'bowling','यॉर्कर':'yorker','इनस्विंग':'inswing','फुल':'full','टॉस':'toss','गुगली':'googly','गूगली':'googly','क्रीज':'crease','क्रीज़':'crease','मैटिंग':'matting','टेनिस':'tennis','लेदर':'leather','बॉल':'ball','मैच':'match','दर्द':'dard','चोट':'chot','फील्डिंग':'fielding','प्रैक्टिस':'practice','प्लान':'plan','बैटिंग':'batting','दिक्कत':'dikkat','घबरा':'ghabra','तैयारी':'taiyaari'};
export function romanize(input){
 return input.replace(/[\u0900-\u0963]+/g,w=>{
  if(hints[w])return hints[w];
  const chars=[...w.normalize('NFC')];let out='';
  for(let i=0;i<chars.length;i++){
   const c=chars[i],next=chars[i+1]; if(hc[c]){
    out+=hc[c]; if(next==='़'){i++;if(c==='ज')out=out.slice(0,-1)+'z';if(c==='फ')out=out.slice(0,-2)+'f';}
    if(Object.hasOwn(hm,chars[i+1]))out+=hm[chars[++i]];else if(i<chars.length-1)out+='a';
   } else out+=hv[c]||({'ं':'n','ँ':'n','ः':'h','ॉ':'o'}[c]||'');
  }
  return out;
 }).replace(/[।॥]/g,'.').replace(/\s+/g,' ').trim();
}
export function playerCue(profile,key){
 if(profile.age==='kid'&&['tennis','leather','full','short','bowler','plan','fitness','field'].includes(key))return profile.lang==='hi'?'Soft ball se dheere shuru karo. Leather-ball nets mein kisi bade ya coach ko saath rakho.':'Start slowly with a soft ball. For leather-ball nets, ask an adult or coach to supervise.';
 if(profile.skill==='beginner'&&['tennis','leather','full','short','bowler','field'].includes(key))return profile.lang==='hi'?'Ek hi cue rakho. Pace badhane se pehle teen clean reps gino.':'Use one cue. Count three clean reps before you add pace.';
 if(profile.skill==='advanced'&&['tennis','leather','full','short','bowler','plan','match','field'].includes(key))return profile.lang==='hi'?'Chhe ball ka score lo. Phir feeds mix karke dekho, cue ab bhi kaam karta hai?':'Score the next six deliveries, then mix up the feeds to see if the cue holds.';
 return '';
}
