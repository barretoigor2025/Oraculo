import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneEntrance,SCENE_ENTRANCE_MS} from '../src/presentation.js';
const hero={kind:'hero',id:'brutus',artId:'barbaro',appearance:'masculine',race:'humano'};
const npc={kind:'npc',id:'maira',artId:'maira'};
const other={kind:'npc',id:'garrick',artId:'garrick'};
const cast={left:hero,right:npc};
test('entrada original: inicia pelos lados e continua sem reiniciar em outros renders',()=>{
 let state=sceneEntrance(null,'solo:porto',cast,{key:'0:0'},1000);
 assert.equal(SCENE_ENTRANCE_MS,620);
 assert.ok(state.left.animate&&state.right.animate);
 state=sceneEntrance(state,'solo:porto',cast,{key:'0:0'},1220);
 assert.equal(state.left.elapsed,220);assert.equal(state.right.elapsed,220);
 state=sceneEntrance(state,'solo:porto',cast,{key:'0:0'},1620);
 assert.equal(state.left.animate,false);assert.equal(state.right.animate,false);
});
test('entrada do emissor real a cada fala, sem reanimar o destinatário ou a continuação',()=>{
 let state=sceneEntrance(null,'solo:porto',cast,{key:'0:0'},1000);
 state=sceneEntrance(state,'solo:porto',cast,{key:'1:0',actor:hero},2000);
 assert.ok(state.left.animate);assert.equal(state.right.animate,false);
 state=sceneEntrance(state,'solo:porto',cast,{key:'1:0',actor:hero},2800);
 assert.equal(state.left.animate,false);
 state=sceneEntrance(state,'solo:porto',cast,{key:'1:1',actor:npc},3000);
 assert.ok(state.right.animate);assert.equal(state.left.animate,false);
 state=sceneEntrance(state,'solo:porto',cast,{key:'1:1',actor:npc},3100);
 assert.equal(state.right.elapsed,100);
});
test('novo NPC, viagem e retorno do combate animam apenas a entrada pertinente',()=>{
 let state=sceneEntrance(null,'solo:porto',cast,{key:'0:0'},1000);
 state=sceneEntrance(state,'solo:porto',{left:hero,right:other},{key:'1:0'},2000);
 assert.equal(state.left.animate,false);assert.ok(state.right.animate);
 state=sceneEntrance(state,'solo:estrada',{left:hero,right:null},{key:'2:0'},3000);
 assert.ok(state.left.animate);assert.equal(state.right.animate,false);
 state=sceneEntrance(null,'solo:estrada',cast,{key:'3:0',actor:npc},4000);
 assert.ok(state.left.animate&&state.right.animate);
});
