import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpeningMusic} from '../src/opening-music.js';
test('uma faixa contínua no prólogo, com pausa, opção de silêncio e reinício ao sair',()=>{
 const prefs=[];let plays=0,pauses=0;
 const audio={paused:true,currentTime:0,play(){plays++;this.paused=false;return Promise.resolve()},pause(){pauses++;this.paused=true}};
 const music=createOpeningMusic({makeAudio:()=>audio,onPreference:v=>prefs.push(v)});
 music.sync(true);assert.equal(plays,1);assert.equal(audio.loop,true);assert.equal(audio.volume,.35);
 audio.currentTime=10;music.sync(true);assert.equal(plays,1);assert.equal(audio.currentTime,10);
 music.toggle();assert.equal(pauses,1);assert.equal(music.enabled,false);
 music.toggle();assert.equal(plays,2);assert.deepEqual(prefs,[false,true]);
 music.sync(false);assert.equal(pauses,2);assert.equal(audio.currentTime,0);
});
test('restrição de autoplay não impede a abertura; um clique pode iniciar a faixa',async()=>{
 let tries=0;
 const audio={paused:true,play(){if(++tries===1)return Promise.reject(Error('autoplay'));this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
 const music=createOpeningMusic({makeAudio:()=>audio});music.sync(true);await Promise.resolve();
 assert.equal(music.playing,false);music.retry();assert.equal(music.playing,true);
});
