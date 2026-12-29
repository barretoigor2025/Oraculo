import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,validSave} from '../src/engine.js';
import {prepareStagedTurn,rollNextStage,advanceStagedTurn} from '../src/director.js';
const game=()=>newGame(createCharacter('Maguin','mago','mag'));
const automatic={mode:'automatic',witnesses:[],steps:[],incident:'none'};
const wrongReply={lines:[{npc:'maira',to:'hero:mag',reacao:'Olha para o mago.',fala:'Olá!'}],memory:{maira:{trust:2}},desfecho:''};
const action=text=>({type:'free',text});
test('aproximação furtiva por referência natural: dado antes da reação e sucesso sem testemunha',async()=>{
 const s=game(),original=structuredClone(s);
 const {sequence}=await prepareStagedTurn('k',s,action('tento me aproximar da moça sem ela perceber'),{request:async()=>automatic});
 assert.equal(sequence.plan.steps[0].skill,'furtividade');assert.equal(sequence.plan.steps[0].dc,12);
 assert.deepEqual(sequence.plan.steps[0].witnesses,[]);assert.deepEqual(sequence.plan.steps[0].witnessesOnFailure,['maira']);
 rollNextStage(s,sequence,()=>.99);
 const {game:done}=await advanceStagedTurn('k',s,sequence,{request:async(_,m)=>JSON.parse(m[1].content).current?{consequence:'A aproximação passa despercebida.'}:wrongReply});
 assert.ok(validSave(done));assert.equal(done.revision,s.revision+1);assert.equal(done.lastRoll.success,true);
 assert.equal(done.socialMemory.maira,undefined);assert.equal(done.log.filter(l=>l.revision===done.revision&&l.actor?.kind==='npc').length,0);
 assert.match(done.sceneHistory.porto.at(-1).consequence,/despercebida/);assert.deepEqual(s,original);
});
test('falha de furtividade permite abertura de reação da NPC sem repetir o dado',async()=>{
 const s=game(),{sequence}=await prepareStagedTurn('k',s,action('tento me aproximar da mulher dos mapas sem ela perceber'),{request:async()=>automatic});
 rollNextStage(s,sequence,()=>0);
 const {game:done}=await advanceStagedTurn('k',s,sequence,{request:async(_,m)=>JSON.parse(m[1].content).current?{consequence:''}:wrongReply});
 assert.equal(done.lastRoll.success,false);assert.deepEqual(done.sceneHistory.porto.at(-1).witnesses,['maira']);
 assert.match(done.sceneHistory.porto.at(-1).consequence,/percebe a aproximação/);assert.equal(done.socialMemory.maira.relationships.mag.trust,2);
 assert.equal(done.log.filter(l=>l.revision===done.revision&&l.kind==='dado').length,1);
});
test('aproximação comum pelo nome público não exige dado nem resposta do NPC para concluir',async()=>{
 const s=game();let calls=0;
 const {game:done}=await prepareStagedTurn('k',s,action('tento me aproximar da mulher dos mapas'),{request:async()=>++calls===1?automatic:wrongReply});
 assert.ok(validSave(done));assert.equal(done.revision,s.revision+1);assert.equal(done.lastRoll,null);
 assert.match(done.sceneHistory.porto.at(-1).consequence,/Mulher dos mapas diminui/);assert.equal(done.socialMemory.maira,undefined);
});
test('aproximação comum preserva reação válida quando NPC percebe',async()=>{
 const s=game();let calls=0;
 const {game:done}=await prepareStagedTurn('k',s,action('tento me aproximar da mulher dos mapas'),{request:async()=>++calls===1?{...automatic,witnesses:['maira']}:wrongReply});
 assert.equal(done.lastRoll,null);assert.equal(done.socialMemory.maira.relationships.mag.trust,2);
 assert.ok(done.log.some(l=>l.revision===done.revision&&l.actor?.id==='maira'));
});

test('narração inválida da etapa de furtividade não exige segundo continuar nem rerrolagem',async()=>{
 const s=game(),{sequence}=await prepareStagedTurn('k',s,action('tento me aproximar da moça sem ela perceber'),{request:async()=>automatic});
 rollNextStage(s,sequence,()=>.99);
 let calls=0;
 const result=await advanceStagedTurn('k',s,sequence,{request:async(_,m)=>{
  calls++;
  return JSON.parse(m[1].content).current?{consequence:'Você se aproxima sem ser visto.'}:{desfecho:'',lines:[],memory:{}};
 }});
 assert.equal(calls,2);assert.ok(result.game);assert.equal(result.sequence,undefined);
 assert.equal(result.game.log.filter(l=>l.kind==='dado').length,1);
 assert.match(result.game.log.findLast(l=>l.kind==='acao').resultText,/despercebida.*instrumento de cobre/);
});
