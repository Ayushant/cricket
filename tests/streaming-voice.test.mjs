import assert from 'node:assert/strict';
import {test} from 'node:test';
import {receiveSpeech} from '../public/streaming-voice.js';

test('MP3 playback starts before the HTTP response finishes and retains complete replay bytes',async t=>{
 const old={window:globalThis.window,Audio:globalThis.Audio,url:URL.createObjectURL,revoke:URL.revokeObjectURL};
 t.after(()=>{for(const k of ['window','Audio']){if(old[k]===undefined)delete globalThis[k];else globalThis[k]=old[k];}URL.createObjectURL=old.url;URL.revokeObjectURL=old.revoke;});
 class BufferMock extends EventTarget{appendBuffer(){queueMicrotask(()=>this.dispatchEvent(new Event('updateend')));}}
 class SourceMock extends EventTarget{static isTypeSupported(){return true;}constructor(){super();this.readyState='open';queueMicrotask(()=>this.dispatchEvent(new Event('sourceopen')));}addSourceBuffer(){return new BufferMock();}endOfStream(){this.readyState='ended';}}
 globalThis.window={MediaSource:SourceMock};globalThis.Audio=class extends EventTarget{pause(){}async play(){this.dispatchEvent(new Event('playing'));}};URL.createObjectURL=()=> 'blob:test';URL.revokeObjectURL=()=>{};
 let finish,playing=false;
 const response=new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([255,251,1]));finish=()=>{c.enqueue(new Uint8Array([2,3]));c.close();};}}),{headers:{'content-type':'audio/mpeg'}});
 const pending=receiveSpeech(response,{onPlaying:()=>{playing=true;}});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(playing,true);finish();
 const result=await pending;assert.equal(result.played,true);assert.deepEqual([...new Uint8Array(await result.blob.arrayBuffer())],[255,251,1,2,3]);
});

test('a pending play promise does not block reading the next MP3 chunk',async t=>{
 const old={window:globalThis.window,Audio:globalThis.Audio,url:URL.createObjectURL,revoke:URL.revokeObjectURL};
 t.after(()=>{for(const k of ['window','Audio']){if(old[k]===undefined)delete globalThis[k];else globalThis[k]=old[k];}URL.createObjectURL=old.url;URL.revokeObjectURL=old.revoke;});
 let resolvePlay,appended=0;
 class BufferMock extends EventTarget{appendBuffer(){appended++;queueMicrotask(()=>{this.dispatchEvent(new Event('updateend'));if(appended===2)resolvePlay?.();});}}
 class SourceMock extends EventTarget{static isTypeSupported(){return true;}constructor(){super();this.readyState='open';queueMicrotask(()=>this.dispatchEvent(new Event('sourceopen')));}addSourceBuffer(){return new BufferMock();}endOfStream(){}}
 globalThis.window={MediaSource:SourceMock};globalThis.Audio=class extends EventTarget{pause(){}play(){return new Promise(resolve=>{resolvePlay=resolve;});}};URL.createObjectURL=()=> 'blob:test';URL.revokeObjectURL=()=>{};
 const response=new Response(new ReadableStream({start(c){c.enqueue(new Uint8Array([255,251]));c.enqueue(new Uint8Array([1,2]));c.close();}}),{headers:{'content-type':'audio/mpeg'}});
 const result=await receiveSpeech(response);assert.equal(appended,2);assert.equal(result.played,true);
});
