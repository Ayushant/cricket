import {packs,groups} from './coach-data.js';
export const fresh=()=>({v:1,entered:false,profile:null,credits:0,purchased:0,expires:0,trial:false,form:68,lastDone:null,streak:0,drill:null,history:[],active:null,applied:[],packs:[],muted:false,installHidden:false});
export const label=(group,id)=>groups[group]?.find(x=>x[0]===id)?.[1]||'';
export const validate=(p)=>!!p&&typeof p.name==='string'&&p.name.trim().length>=2&&p.name.trim().length<=24&&Object.keys(groups).every(k=>groups[k].some(a=>a[0]===p[k]));
export const left=(s,now=Date.now())=>now<s.expires?Math.max(0,s.credits):0;
export function buy(s,id,now=Date.now()){
 const p=packs.find(x=>x.id===id); if(!p||id==='trial'&&s.trial||id!=='trial'&&!s.trial) return null;
 const prior=left(s,now);
 return {...s,credits:prior+p.credits,purchased:(prior?s.purchased:0)+p.credits,expires:Math.max(now,s.expires)+p.days*864e5,trial:true,packs:[{id,at:now},...s.packs]};
}
export function start(s,mode,now=Date.now(),id=cryptoId(),serverQuota=false){
 if(!['fix','plan','match'].includes(mode)||!s.profile||(!serverQuota&&!s.trial))return null;
 return {...s,active:{id,mode,at:now,turn:0,key:'opening',ball:'',appliedDrill:false,completedSteps:[]}};
}
export const cryptoId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export function turn(s,key,requestId,expected,now=Date.now(),ball='',serverQuota=false){
 if(!requestId||s.applied.includes(requestId)||!s.active||s.active.id!==expected||s.active.turn>=5||(!serverQuota&&left(s,now)<1))return null;
 const sameFocus=key===s.active.key;
 return {...s,credits:serverQuota?s.credits:s.credits-1,active:{...s.active,key,turn:s.active.turn+1,ball:ball||s.active.ball,appliedDrill:sameFocus&&s.active.appliedDrill,completedSteps:sameFocus?(s.active.completedSteps||[]):[]},applied:[...s.applied.slice(-199),requestId]};
}
export function finish(s,now=Date.now()){
 if(!s.active?.turn||s.history.some(h=>h.id===s.active.id))return null;
 const note={...s.active,at:now,form:s.form,drill:s.drill?.key||null};
 return {...s,history:[note,...s.history].slice(0,50),active:null};
}
export function day(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function dayAgo(date,num){const copy=new Date(date);copy.setDate(copy.getDate()-num);return day(copy);}
export function complete(s,date=new Date()){
 if(!s.drill||s.lastDone===day(date))return null;
 return {...s,form:Math.min(99,s.form+2),streak:s.lastDone===dayAgo(date,1)?s.streak+1:1,lastDone:day(date)};
}
export const currentStreak=(s,date=new Date())=>[day(date),dayAgo(date,1)].includes(s.lastDone)?s.streak:0;
export const rusty=(s,date=new Date())=>Boolean(s.lastDone)&&s.lastDone<dayAgo(date,2);
export function restore(storage){
 try{const v=JSON.parse(storage.getItem('cricbuddy.v1'));return v?.v===1&&(!v.profile||validate(v.profile))?{...fresh(),...v}:fresh();}catch{return fresh();}
}
