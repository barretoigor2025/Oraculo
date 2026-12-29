// The same audio instance spans cover, character creation and the prologue.
// A browser may require a user gesture before it permits audible playback.
export function createOpeningMusic({makeAudio=()=>typeof Audio==='function'?new Audio(new URL('../assets/audio/beneath_the_northern_crown.mp3',import.meta.url).href):null,enabled=true,onPreference=()=>{},fadeMs=1400,schedule=(fn,ms)=>setTimeout(fn,ms),cancel=id=>clearTimeout(id),now=()=>Date.now()}={}){
 let active=false,audio=null,wanted=enabled,timer=null,generation=0,ducked=false;
 const volume=.35;
 function clearFade(){generation++;if(timer!==null)cancel(timer);timer=null;}
 function play(){
  if(!active||!wanted)return;
  clearFade();
  try{
   if(!audio){audio=makeAudio();if(!audio)return;audio.loop=true;audio.preload='metadata';}
   audio.volume=ducked?.08:volume;
   if(audio.paused){const result=audio.play();result?.catch?.(()=>{});}
  }catch{/* Playback restrictions never block the campaign. */}
 }
 function stop(reset=false){
  clearFade();if(!audio)return;
  try{audio.pause();if(reset)audio.currentTime=0;audio.volume=volume;}catch{}
 }
 function fade(){
  if(!audio||audio.paused||fadeMs<=0){stop(true);return;}
  clearFade();const token=generation,start=now(),from=audio.volume;
  function tick(){if(token!==generation||active)return;try{
   const progress=Math.min(1,(now()-start)/fadeMs);
   audio.volume=Math.max(0,from*(1-progress));
   if(progress>=1)stop(true);else timer=schedule(tick,40);
  }catch{stop(true);}}
  tick();
 }
 return {
  get enabled(){return wanted;},
  get playing(){return !!audio&&!audio.paused;},
  sync(isOpening){
   if(isOpening===active)return;
   active=isOpening;
   if(active)play();else fade();
  },
  retry(){play();},
  duck(value){ducked=!!value;if(active&&audio)try{audio.volume=ducked?.08:volume;}catch{}},
  toggle(){
   if(!active)return;
   wanted=!wanted;if(wanted)play();else stop();
   onPreference(wanted);
  },
 };
}
