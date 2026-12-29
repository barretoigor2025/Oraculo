import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,inviteFor,readRoomVoice,sendRoomVoice,openRoom} from '../src/rooms.js';
const tick=()=>new Promise(r=>setImmediate(r));
const waitFor=async(fn)=>{for(let i=0;i<100;i++){if(await fn())return;await new Promise(r=>setTimeout(r,10));}throw Error('timeout waiting for voice interface')};
test('interface de sala: botão pressionado grava e envia, áudio recebido toca, estado do RPG não muda',async()=>{
 const original={fetch:globalThis.fetch,interval:globalThis.setInterval,Recorder:globalThis.MediaRecorder,Audio:globalThis.Audio};
 const oldMedia=Object.getOwnPropertyDescriptor(globalThis.navigator,'mediaDevices'),db=new Map();let version=0,stops=0;
 globalThis.fetch=async(url,opt)=>{
  const u=new URL(url),id=u.pathname.split('/').at(-1),old=db.get(id);let result,status=200;
  if(opt.method==='GET'){if(!old){status=404;result={}}else result=old;}
  else if((u.searchParams.get('currentDocument.exists')==='false'&&old)||(u.searchParams.has('currentDocument.updateTime')&&u.searchParams.get('currentDocument.updateTime')!==old?.updateTime)){status=412;result={}}
  else{result={...JSON.parse(opt.body),updateTime:String(++version)};db.set(id,result)}
  return new Response(JSON.stringify(result),{status});
 };
 const a=await createRoom('Igor','mago'),b=await joinRoom(inviteFor(a.room),'Adelson','guerreiro'),startRevision=b.data.game.revision;
 const data=new Map([['masterroleplay.room.v1',JSON.stringify(a.room)]]),listeners={},windowListeners={},intervals=[],audioPlays=[];
 const root={innerHTML:'',querySelector:()=>null,addEventListener:(k,fn)=>listeners[k]=fn};
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener:(k,fn)=>windowListeners[k]=fn,visualViewport:{height:740,offsetTop:0,addEventListener(){}}};
 globalThis.setInterval=fn=>{intervals.push(fn);return intervals.length};
 Object.defineProperty(globalThis.navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>({getTracks:()=>[{stop(){stops++}}]})}});
 globalThis.MediaRecorder=class{
  static isTypeSupported(m){return m.includes('webm')}
  constructor(_,opt){this.mimeType=opt.mimeType;this.state='inactive'}
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['voice data'],{type:this.mimeType})});void this.onstop()}
 };
 globalThis.Audio=class{
  constructor(src=''){this.src=src;this.paused=true;this.currentTime=0;this.volume=1;}
  play(){this.paused=false;if(this.src.startsWith('blob:'))audioPlays.push(this.src);return Promise.resolve()}
  pause(){this.paused=true}
  removeAttribute(){this.src=''}
 };
 const click=async(action)=>listeners.click({target:{closest:()=>({dataset:{action},disabled:false})}});
 try{
  await import('../src/app.js');
  assert.doesNotMatch(root.innerHTML,/data-action="voice-hold"/);
  await click('resume-room');assert.match(root.innerHTML,/Sala de espera/);assert.match(root.innerHTML,/data-action="voice-hold"/);
  await tick();await tick();
  // The initial voice poll is the first registered interval. No game tick needed.
  await intervals[1]?.(); // safe no-op when game not yet started
  listeners.pointerdown({target:{closest:()=>({disabled:false})},button:0,pointerId:7,preventDefault(){}});
  await tick();await new Promise(r=>setTimeout(r,150));windowListeners.pointerup({pointerId:7});
  await waitFor(async()=> (await readRoomVoice(a.room)).data.clips.length===1);
  assert.equal((await readRoomVoice(a.room)).data.clips[0].author,a.room.player);assert.ok(stops>=1);
  await sendRoomVoice(b.room,{mime:'audio/webm;codecs=opus',duration:250,data:btoa('response')});
  // Poll by invoking each registered interval; the voice loop uses its own cursor.
  await waitFor(async()=>{for(const f of intervals)await f();return audioPlays.length===1});
  assert.equal((await openRoom(a.room)).data.game.revision,startRevision);
  await click('leave');assert.doesNotMatch(root.innerHTML,/data-action="voice-hold"/);
 }finally{
  globalThis.fetch=original.fetch;globalThis.setInterval=original.interval;
  if(original.Recorder===undefined)delete globalThis.MediaRecorder;else globalThis.MediaRecorder=original.Recorder;
  if(original.Audio===undefined)delete globalThis.Audio;else globalThis.Audio=original.Audio;
  if(oldMedia)Object.defineProperty(globalThis.navigator,'mediaDevices',oldMedia);else delete globalThis.navigator.mediaDevices;
  delete globalThis.localStorage;delete globalThis.document;delete globalThis.window;
 }
});
