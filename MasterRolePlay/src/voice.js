// Voice is an out-of-character push-to-talk channel, independent of the RPG.
import {VOICE_MAX_BYTES,VOICE_MAX_MS} from './rooms.js?v=20270103-1';
const choices=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm','audio/ogg'];
export const microphoneAvailable=()=>typeof globalThis.MediaRecorder==='function'&&typeof globalThis.navigator?.mediaDevices?.getUserMedia==='function';
const stopTracks=stream=>stream?.getTracks?.().forEach(t=>{try{t.stop()}catch{}});
const encode=bytes=>{let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);};
const decode=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0));

export function createVoiceRecorder({
 getStream=()=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}),
 Recorder=globalThis.MediaRecorder,now=()=>Date.now(),schedule=(f,ms)=>setTimeout(f,ms),cancelTimer=id=>clearTimeout(id),onState=()=>{},onClip=()=>{},onError=()=>{}
}={}){
 let job=null;
 const status=phase=>onState(phase);
 function clear(j){if(j.timer!==null){cancelTimer(j.timer);j.timer=null;}}
 function finish(j){
  clear(j);stopTracks(j.stream);if(job===j){job=null;status('idle');}
 }
 function release(discard=false){
  const j=job;if(!j)return;
  j.discard||=discard;
  if(j.phase==='permission'){
   j.discard=true;job=null;status('idle');return;
  }
  if(j.phase!=='recording')return;
  j.phase='finishing';j.duration=Math.min(VOICE_MAX_MS,Math.max(0,now()-j.started));clear(j);status('finishing');
  try{if(j.recorder.state!=='inactive')j.recorder.stop();else finish(j);}catch{finish(j);onError('Não foi possível finalizar o áudio.');}
 }
 async function press(){
  if(job)return false;
  if(typeof Recorder!=='function'){onError('Este navegador não suporta gravação de áudio.');return false;}
  const j={phase:'permission',stream:null,recorder:null,timer:null,chunks:[],discard:false,started:0,duration:0};job=j;status('permission');
  try{
   j.stream=await getStream();
   if(job!==j||j.discard){stopTracks(j.stream);return false;}
   const mime=choices.find(m=>Recorder.isTypeSupported?.(m));
   const options={audioBitsPerSecond:32000,...(mime?{mimeType:mime}:{})};
   try{j.recorder=new Recorder(j.stream,options);}catch{j.recorder=new Recorder(j.stream);}
   j.recorder.ondataavailable=e=>{if(e.data?.size)j.chunks.push(e.data);};
   j.recorder.onerror=()=>{j.discard=true;finish(j);onError('Falha na gravação. Tente novamente.');};
   j.recorder.onstop=async()=>{
    stopTracks(j.stream);j.stream=null;
    const type=j.recorder.mimeType||j.chunks[0]?.type||mime||'audio/webm';
    const blob=new Blob(j.chunks,{type});
    if(!j.discard&&j.duration>=100){
     try{
      if(!blob.size||blob.size>VOICE_MAX_BYTES)throw Error('Áudio muito grande ou vazio. Tente uma mensagem mais curta.');
      const bytes=new Uint8Array(await blob.arrayBuffer());
      if(!j.discard)await onClip({mime:type,duration:j.duration,data:encode(bytes)});
     }catch(e){if(!j.discard)onError(e.message||'Não foi possível enviar o áudio.');}
    }
    finish(j);
   };
   j.phase='recording';j.started=now();j.recorder.start();status('recording');
   j.timer=schedule(()=>{if(job===j)release();},VOICE_MAX_MS);
   return true;
  }catch(e){
   if(job===j){finish(j);onError(e?.name==='NotAllowedError'?'Permita o acesso ao microfone para enviar mensagens.':'Não foi possível abrir o microfone.');}
   else stopTracks(j.stream);
   return false;
  }
 }
 return {press,release,cancel:()=>release(true),get phase(){return job?.phase||'idle';}};
}

// All incoming clips share one player and a FIFO queue. A denied autoplay
// remains at the head until a user gesture allows playback, never tries the
// next clip out of order. Pauses for outgoing mic recording.
export function createVoicePlayback({
 makeAudio=()=>new Audio(),makeUrl=clip=>URL.createObjectURL(new Blob([decode(clip.data)],{type:clip.mime})),revokeUrl=url=>URL.revokeObjectURL(url),
 onState=()=>{},onError=()=>{}
}={}){
 let audio=null,current=null,url=null,queue=[],blocked=false,paused=false,playing=false,attempt=0;
 const state=()=>({current,waiting:queue.length,blocked,paused,playing});
 const emit=()=>onState(state());
 function clearCurrent(){
  attempt++;if(audio){audio.onended=null;audio.onerror=null;try{audio.pause();}catch{}}
  if(url){revokeUrl(url);url=null;}if(audio)try{audio.removeAttribute?.('src');}catch{}current=null;playing=false;blocked=false;
 }
 function next(){clearCurrent();pump();}
 function pump(){
  if(paused||blocked||playing){emit();return;}
  if(!current){
   current=queue.shift()||null;
   if(!current){emit();return;}
   try{audio??=makeAudio();url=makeUrl(current);audio.src=url;audio.onended=next;audio.onerror=()=>{onError('Não foi possível reproduzir um áudio da sala.');next()};}
   catch{onError('Áudio incompatível com este navegador.');next();return;}
  }
  const token=++attempt;
  try{
   playing=true;emit();const result=audio.play();
   Promise.resolve(result).catch(e=>{
    if(token!==attempt)return;playing=false;
    if(e?.name==='NotAllowedError'||e?.name==='AbortError'){blocked=true;emit();}
    else{onError('Não foi possível reproduzir um áudio da sala.');next();}
   });
  }catch(e){playing=false;if(e?.name==='NotAllowedError'){blocked=true;emit();}else{onError('Não foi possível reproduzir um áudio da sala.');next();}}
 }
 return {
  enqueue(clips){queue.push(...clips);pump();},
  resume(){blocked=false;pump();},
  suspend(value){
   if(paused===value)return;paused=value;
   if(value){attempt++;if(audio&&current)try{audio.pause()}catch{};playing=false;emit();}
   else pump();
  },
  reset(){queue=[];paused=false;clearCurrent();emit();},
  get state(){return state();}
 };
}
