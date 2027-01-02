import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {campaign} from '../src/campaign.js';
import {openingFrame,openingIntroPage} from '../src/opening-visuals.js';
import {newGame,createCharacter} from '../src/engine.js';

test('a mulher dos mapas abre o prólogo, com quatro quadros narrativos e nenhuma arte do jogador',()=>{
 assert.equal(campaign.opening[0].visual,'maira-narrando');
 assert.equal(campaign.opening.at(-1).visual,'maira-narrando');
 assert.equal(campaign.incidentBeats.at(-1).visual,'play');
 assert.deepEqual(campaign.incidentBeats.slice(0,-1).map(b=>b.visual),['antes-incidente','incidente','instrumento']);
 const frames=[openingFrame(campaign.opening[0].visual),...campaign.incidentBeats.slice(0,-1).map(b=>openingFrame(b.visual))];
 assert.equal(new Set(frames.map(f=>f.src)).size,4);
 for(const frame of frames){
  assert.match(frame.src,/opening-[^/]+\.webp$/);
  assert.doesNotMatch(frame.src,/sprite|hero|card/);
  assert.equal(readFileSync(new URL(frame.src)).toString('ascii',8,12),'WEBP');
 }
 assert.equal(openingFrame('play'),null);
});
test('o prólogo antigo é apresentado na nova versão sem reescrever o histórico ou a posse do instrumento',()=>{
 const state=newGame(createCharacter('Brutus','barbaro','b'));
 const page={intro:{...state.log[0].intro},text:'Texto de uma versão anterior.',parts:[{kind:'reaction',text:'Texto de uma versão anterior.'}]};
 const before=structuredClone({state,page}),next=openingIntroPage(page,campaign.opening);
 assert.equal(next.intro.visual,'maira-narrando');
 assert.equal(next.parts[0].kind,'speech');
 assert.equal(next.text,campaign.opening[0].text);
 assert.deepEqual({state,page},before);
 assert.equal(state.sceneObjects.instrumento.holder,null);
});
