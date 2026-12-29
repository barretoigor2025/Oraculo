// One player persists across prologue pages; browsers may require a click.
export function createOpeningMusic({makeAudio=()=>typeof Audio==='function'?new Audio(new URL('../assets/audio/beneath_the_northern_crown.mp3',import.meta.url).href):null,enabled=true,onPreference=()=>{}}={}){
 let active=false,audio=null,wanted=enabled;
 function play(){
  if(!active||!wanted)return;
  try{
   if(!audio){audio=makeAudio();if(!audio)return;audio.volume=.35;audio.loop=true;audio.preload='metadata';}
   if(audio.paused){const result=audio.play();result?.catch?.(()=>{});}
  }catch{/* Playback restrictions never block the campaign. */}
 }
 function stop(reset=false){
  if(!audio)return;
  try{audio.pause();if(reset)audio.currentTime=0;}catch{}
 }
 return {
  get enabled(){return wanted;},
  get playing(){return !!audio&&!audio.paused;},
  sync(isOpening){
   if(isOpening===active)return;
   active=isOpening;
   if(active)play();else stop(true);
  },
  retry(){play();},
  toggle(){
   if(!active)return;
   if(this.playing){wanted=false;stop();}
   else{wanted=true;play();}
   onPreference(wanted);
  },
 };
}
