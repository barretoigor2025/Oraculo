import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {campaign} from '../src/campaign.js';
import {createCharacter,newGame} from '../src/engine.js';
test('prólogo começa e termina com a narradora e não modifica a posse inicial do instrumento',()=>{
 assert.equal(campaign.opening.length,7);
 assert.equal(campaign.opening[0].visual,'maira-narrando');
 assert.equal(campaign.opening.at(-1).visual,'maira-narrando');
 assert.deepEqual(campaign.incidentBeats.map(b=>b.visual),['antes-incidente','incidente','instrumento','play']);
 assert.match(campaign.incidentBeats[1].text,/inclina ali mesmo/);
 assert.match(campaign.incidentBeats[1].text,/rola pelo chão/);
 assert.match(campaign.incidentBeats[1].text,/percebe que a presilha/);
 assert.match(campaign.openingIncident,/percebe que seu pequeno instrumento/);
 assert.doesNotMatch(campaign.openingIncident,/sem perceber|derruba uma banca/);
 const state=newGame(createCharacter('Aventureiro','guerreiro','h'));
 assert.deepEqual(state.sceneObjects.instrumento,{holder:null,location:'porto'});
 assert.deepEqual(state.npcNames,{});
 assert.ok(state.log.every(l=>!l.actor&&l.revision===0));
});
test('as quatro imagens são arquivos WebP individuais',()=>{
 for(const name of ['maira','antes','incidente','instrumento']){
  const data=readFileSync(new URL('../assets/opening-'+name+'.webp',import.meta.url));
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WEBP');
 }
});

test('uma campanha já salva na abertura ganha a nova apresentação sem reescrever o progresso',async()=>{
 const state=newGame(createCharacter('Aventureiro','guerreiro','h'));
 state.log[0].text='Texto da abertura anterior.';
 const snapshot=JSON.stringify(state),data=new Map([['masterroleplay.save.v1',snapshot],['masterroleplay.openingMusic.v2','false']]),listeners={};
 const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const originalInterval=globalThis.setInterval;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener(){},visualViewport:{height:740,offsetTop:0,addEventListener(){}}};
 globalThis.setInterval=()=>0;
 try{
  await import('../src/app.js');
  await listeners.click({target:{closest:()=>({dataset:{action:'resume-solo'},disabled:false})}});
  assert.match(root.innerHTML,/opening-maira\.webp/);
  assert.match(root.innerHTML,/Já ouviu falar de Véspera/);
  assert.doesNotMatch(root.innerHTML,/Texto da abertura anterior|stage-cast|party-strip/);
  assert.equal(data.get('masterroleplay.save.v1'),snapshot);
 }finally{
  globalThis.setInterval=originalInterval;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;
 }
});

