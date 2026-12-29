import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpeningMusic} from '../src/opening-music.js';
test('uma faixa contínua no prólogo, com pausa, opção de silêncio e reinício ao sair',()=>{
 const prefs=[];let plays=0,pauses=0;
 const audio={paused:true,currentTime:0,play(){plays++;this.paused=false;return Promise.resolve()},pause(){pauses++;this.paused=true}};
 const music=createOpeningMusic({makeAudio:()=>audio,fadeMs:0,onPreference:v=>prefs.push(v)});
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


test('a faixa diminui gradualmente ao entrar no cais e reinicia ao voltar à capa',()=>{
 let time=0,callback;const audio={paused:true,currentTime:18,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
 const music=createOpeningMusic({makeAudio:()=>audio,fadeMs:1000,now:()=>time,schedule:fn=>{callback=fn;return 1},cancel:()=>{callback=null}});
 music.sync(true);music.sync(true);assert.equal(audio.volume,.35);
 music.sync(false);assert.equal(audio.paused,false);
 time=500;callback();assert.ok(audio.volume>0&&audio.volume<.35);
 time=1000;callback();assert.equal(audio.paused,true);assert.equal(audio.currentTime,0);
 music.sync(true);assert.equal(audio.paused,false);assert.equal(audio.volume,.35);
});
test('música permanece ativada e baixa durante voz, voltando ao volume normal depois',()=>{
 const audio={paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
 const music=createOpeningMusic({makeAudio:()=>audio,fadeMs:0});music.sync(true);
 music.duck(true);assert.equal(music.enabled,true);assert.equal(audio.volume,.08);
 music.retry();assert.equal(audio.volume,.08);music.duck(false);assert.equal(audio.volume,.35);
});
