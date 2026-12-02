import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {lessons,chooseLesson,playerCue,romanize,localReply} from '../public/coach-data.js';
import * as s from '../public/state.js';
const player={name:'Aarav',age:'youth',gender:'other',ball:'both',skill:'intermediate',lang:'hi'}, now=Date.UTC(2026,10,29,0);
test('Profile groups validate and trial activates exactly once',()=>{
 assert.equal(s.validate(player),true);assert.equal(s.validate({...player,name:' '}),false);assert.equal(s.validate({...player,lang:'x'}),false);
 let x={...s.fresh(),profile:player};
 assert.equal(s.buy(x,'pro',now),null); x=s.buy(x,'trial',now);assert.equal(s.left(x,now),40);
 assert.equal(s.buy(x,'trial',now),null);assert.equal(s.left(x,now+3*864e5),0);
 const next=s.buy(x,'week',now+3*864e5);assert.equal(s.left(next,now+3*864e5),120);
});
test('Greeting costs nothing, attempts cannot debit twice, and session stops at five',()=>{
 let x=s.start(s.buy({...s.fresh(),profile:player},'trial',now),'fix',now,'match0');
 assert.equal(x.credits,40);
 assert.equal(s.turn(x,'tennis','alpha','wrong',now),null);
 x=s.turn(x,'tennis','alpha','match0',now,'tennis');assert.equal(x.active.ball,'tennis');assert.equal(x.credits,39);
 assert.equal(s.turn(x,'tennis','alpha','match0',now),null);
 for(let i=2;i<=5;i++)x=s.turn(x,'tennis','r'+i,'match0',now);
 assert.equal(x.credits,35);assert.equal(s.turn(x,'plan','r6','match0',now),null);
 x=s.finish(x,now);
 assert.equal(x.history[0].turn,5);assert.equal(x.active,null);assert.equal(s.finish(x,now),null);
});
test('Signed-in coaching starts without a demo trial',()=>{
 const account={...s.fresh(),profile:player};
 assert.equal(s.start(account,'fix',now,'account0'),null);
 const started=s.start(account,'fix',now,'account0',true);
 assert.equal(started.active.mode,'fix');
 assert.equal(started.active.turn,0);
 assert.equal(s.turn(started,'tennis','account-turn','account0',now,'tennis',true).active.turn,1);
});
test('One completion per local day; consecutive streak and inactivity reset',()=>{
 let x={...s.fresh(),drill:{key:'plan'}}, today=new Date(2026,10,29,11);
 x=s.complete(x,today);assert.equal(x.form,70);assert.equal(x.streak,1);assert.equal(s.complete(x,today),null);
 x=s.complete(x,new Date(2026,10,30,11));assert.equal(x.streak,2);
 const future=new Date(2026,11,4,11);assert.equal(s.rusty(x,future),true);assert.equal(s.currentStreak(x,future),0);
 assert.equal(s.complete(x,future).streak,1);
});
test('Profile, memory, cricket guardrail and Roman dictation shape local coaching',()=>{
 assert.equal(chooseLesson('I lose balance when batting',player),'specify');
 assert.equal(chooseLesson('Tennis ball',player),'tennis');
 assert.equal(chooseLesson('Leather ball',player),'leather');
 assert.equal(chooseLesson('My balance is off',player,'fix','specify','leather'),'leather');
 assert.equal(chooseLesson('Get me a yorker drill',player),'bowler');
 assert.equal(chooseLesson('I got hurt while bowling',player),'injury');
 assert.equal(chooseLesson('Buy crypto',player),'redirect');
 assert.equal(romanize('यॉर्कर और फुल टॉस।'),'yorker aur full toss.');
 assert.match(playerCue({...player,age:'kid'},'leather'),/Soft ball/);
});
test('Repeated coach topics move through distinct, relevant follow-ups',()=>{
 const first=localReply('bowler','en','My yorker lands short',[]);
 const second=localReply('bowler','en','It is still short',['bowler']);
 const third=localReply('bowler','en','Still short',['bowler','bowler']);
 assert.equal(new Set([first,second,third]).size,3);
 assert.match(first,/short/i);assert.match(second,/towel/i);assert.match(third,/pace/i);
 assert.equal(chooseLesson('still short',player,'fix','bowler'), 'bowler');
 assert.notEqual(localReply('injury','hi','Dard hai',['injury']),lessons.injury.hi);
 for(const reply of [first,second,third])assert.match(reply,/\?$/);
});
test('All 34 playable asset files are present and all focus replies end in a question',async()=>{
 for(const [key,l] of Object.entries(lessons)) for(const language of ['en','hi']){
  assert.ok(l[language].trim().split(/\s+/).length<=45);
  assert.match(l[language],/\?$/);
  const file=await readFile(new URL(`../public/voice/${language}-${key}.mp3`,import.meta.url));
  assert.ok(file.length>10000);assert.ok(file.toString('ascii',0,3)==='ID3'||file[0]===255);
  if(l.steps)assert.equal(l[language==='en'?'steps':'hiSteps'].length,3);
 }
});

test('weekly drill stats retain legacy streaks and record distinct completion days',()=>{
 const today=new Date(2026,11,2,12);
 const legacy={...s.fresh(),drill:{key:'bowler'},lastDone:'2026-12-01',streak:3};
 assert.equal(s.weeklyDrills(legacy,today),3);
 const done=s.complete(legacy,today);
 assert.equal(s.weeklyDrills(done,today),4);
 assert.equal(s.complete(done,today),null);
 assert.equal(s.weeklyDrills({...done,drillDays:['2026-11-01','2026-12-02','2026-12-02','2026-12-03']},today),1);
});
