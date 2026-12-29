import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoiceRecorder,createVoicePlayback} from '../src/voice.js';
import {readRoomVoice,sendRoomVoice,newVoiceMessages,voiceAddress,VOICE_MAX_CLIPS,VOICE_MAX_MS,VOICE_MAX_BYTES} from '../src/rooms.js';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const sample={mime:'audio/webm;codecs=opus',duration:800,data:btoa('sample audio')};
const room={id:'a'.repeat(24),secret:'b'.repeat(64),player:'first'};
test('fila de áudio separada, cifrada, com ordem CAS, sem duplicação ou retorno do próprio áudio',async()=>{
 const original=globalThis.fetch,db=new Map();let version=0;
 globalThis.fetch=async(url,opt)=>{
  const u=new URL(url),id=u.pathname.split('/').at(-1),old=db.get(id);let result,status=200;
  if(opt.method==='GET'){if(!old){status=404;result={}}else result=old;}
  else if((u.searchParams.get('currentDocument.exists')==='false'&&old)||(u.searchParams.has('currentDocument.updateTime')&&u.searchParams.get('currentDocument.updateTime')!==old?.updateTime)){status=412;result={}}
  else{result={...JSON.parse(opt.body),updateTime:String(++version)};db.set(id,result)}
  return new Response(JSON.stringify(result),{status});
 };
 try{
  assert.equal((await readRoomVoice(room)).data.next,1);
  const other={...room,player:'second'};
  const one='1'.repeat(32),two='2'.repeat(32);
  const clips=await Promise.all([sendRoomVoice(room,sample,{id:one}),sendRoomVoice(other,sample,{id:two})]);
  assert.deepEqual(clips.map(c=>c.seq).sort(),[1,2]);assert.equal(db.size,1);
  assert.ok(voiceAddress(room).includes('masterroleplay_voice_'));
  assert.doesNotMatch(JSON.stringify([...db.values()]),/sample audio|audio\/webm|second/);
  const data=(await readRoomVoice(room)).data;
  assert.deepEqual(data.clips.map(c=>c.seq),[1,2]);
  assert.equal(newVoiceMessages(data,0,room.player,['first','second']).length,1);
  assert.equal(newVoiceMessages(data,0,other.player,['first','second'])[0].author,'first');
  assert.equal(newVoiceMessages(data,2,other.player,['first','second']).length,0);
  assert.equal(newVoiceMessages(data,0,'unknown',['first']).length,1);
  const again=await sendRoomVoice(room,sample,{id:one});assert.equal(again.seq,clips[0].seq);
  for(let i=0;i<VOICE_MAX_CLIPS+2;i++)await sendRoomVoice(room,sample);
  const capped=(await readRoomVoice(room)).data;assert.equal(capped.clips.length,VOICE_MAX_CLIPS);assert.equal(capped.clips.at(-1).seq,capped.next-1);
  await assert.rejects(sendRoomVoice(room,{...sample,duration:9000}),/5 segundos/);
  await assert.rejects(sendRoomVoice(room,{...sample,data:btoa('x'.repeat(VOICE_MAX_BYTES+1))}),/inválido/);
  await assert.rejects(readRoomVoice({...room,secret:'c'.repeat(64)}),/Chave inválida/);
 }finally{globalThis.fetch=original;}
});
test('grava somente enquanto segurado; soltar envia, limite automático e permissão tardia não enviam áudio fantasma',async()=>{
 let time=0,timer=null,stops=0;const clips=[],states=[],errors=[];
 const getStream=async()=>({getTracks:()=>[{stop(){stops++}}]});
 class Recorder {
  static isTypeSupported(m){return m.includes('webm')}
  constructor(stream,opt={}){this.mimeType=opt.mimeType||'audio/webm';this.state='inactive'}
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['voice'],{type:this.mimeType})});void this.onstop()}
 }
 const recorder=createVoiceRecorder({getStream,Recorder,now:()=>time,schedule:fn=>{timer=fn;return 1},cancelTimer:()=>{timer=null},onState:s=>states.push(s),onClip:c=>clips.push(c),onError:e=>errors.push(e)});
 assert.equal(await recorder.press(),true);assert.equal(recorder.phase,'recording');assert.equal(clips.length,0);
 time=800;recorder.release();await tick();assert.equal(clips.length,1);assert.equal(clips[0].duration,800);assert.equal(recorder.phase,'idle');assert.equal(stops,1);
 time=1000;await recorder.press();time+=VOICE_MAX_MS;timer();await tick();assert.equal(clips.length,2);assert.equal(clips[1].duration,VOICE_MAX_MS);
 time+=300;await recorder.press();time+=500;recorder.cancel();await tick();assert.equal(clips.length,2);
 let allow;const delayed=createVoiceRecorder({Recorder,getStream:()=>new Promise(r=>allow=r),onClip:c=>clips.push(c),onError:e=>errors.push(e)});
 const started=delayed.press();delayed.release();allow(await getStream());assert.equal(await started,false);assert.equal(clips.length,2);assert.equal(delayed.phase,'idle');
 assert.ok(states.includes('permission')&&states.includes('recording')&&states.includes('finishing'));assert.deepEqual(errors,[]);
});
test('reprodução FIFO não sobrepõe mensagens; bloqueio de autoplay aguarda toque e microfone pausa a fila',async()=>{
 const played=[],revoked=[];let attempts=0;
 const audio={src:'',play(){attempts++;if(attempts===1){const e=Error('click first');e.name='NotAllowedError';return Promise.reject(e)}played.push(this.src);return Promise.resolve()},pause(){},onended:null,onerror:null};
 const playback=createVoicePlayback({makeAudio:()=>audio,makeUrl:c=>c.id,revokeUrl:url=>revoked.push(url)});
 playback.enqueue([{id:'one'},{id:'two'},{id:'three'}]);await tick();
 assert.equal(playback.state.blocked,true);assert.equal(playback.state.current.id,'one');assert.equal(playback.state.waiting,2);
 playback.resume();await tick();assert.deepEqual(played,['one']);assert.equal(playback.state.current.id,'one');
 audio.onended();await tick();assert.deepEqual(played,['one','two']);assert.equal(playback.state.current.id,'two');
 playback.suspend(true);assert.equal(playback.state.playing,false);assert.equal(playback.state.paused,true);
 playback.suspend(false);await tick();assert.deepEqual(played,['one','two','two']);
 audio.onended();await tick();assert.deepEqual(played,['one','two','two','three']);audio.onended();assert.equal(playback.state.current,null);
 assert.deepEqual(revoked,['one','two','three']);playback.reset();
});
