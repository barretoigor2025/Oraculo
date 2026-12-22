import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacter,newGame,activeHero,validSave,reduce} from '../src/engine.js';
import {prepareStagedTurn,rollNextStage,advanceStagedTurn} from '../src/director.js';
import {skillModifier,skillBonus} from '../src/adjudication.js';
const action={type:'free',text:'Corro, salto o muro e tento pousar sem ruído.'};
const step=(label,skill,dc,requires=[],witnessesOnFailure=[])=>({label,skill,dc,requires,witnesses:[],witnessesOnFailure,reason:'Risco físico no cais.'});
const plan={mode:'test',incident:'none',steps:[step('Correr','atletismo',12),step('Saltar','acrobacia',12,[0]),step('Pousar sem ruído','furtividade',14,[1],['maira'])]};
const state=()=>newGame(createCharacter('Ivo','ladrao','i'));
test('planejamento não rola; três riscos independentes, duas vitórias e uma falha persistem no mesmo turno',async()=>{
 const s=state(),h=activeHero(s),original=structuredClone(s);
 let calls=0;
 let {sequence}=await prepareStagedTurn('k',s,action,{request:async()=>{calls++;return plan;}});
 assert.equal(calls,1);assert.equal(sequence.results.length,0);assert.equal(sequence.phase,'ready');assert.deepEqual(s,original);
 const narratives=['A passagem fica ao alcance.','O outro lado do muro fica acessível.','O cascalho estala no pouso.'];
 for(let i=0;i<3;i++){
  rollNextStage(s,sequence,()=>i===2?0:.95);
  assert.equal(sequence.phase,'rolled');assert.equal(sequence.results[i].roll.bonus,skillBonus(h,plan.steps[i].skill));
  assert.throws(()=>rollNextStage(s,sequence,()=>.95),/pronto/);
  const input=structuredClone(sequence);
  const out=await advanceStagedTurn('k',s,sequence,{request:async(_,messages)=>{
   const ctx=JSON.parse(messages[1].content);
   if(ctx.current){assert.equal(ctx.current.roll.die,i===2?1:20);assert.equal(ctx.previous.length,i);return {consequence:narratives[i]};}
   assert.equal(ctx.adjudication.verdict,'partial');assert.deepEqual(ctx.adjudication.results.map(x=>x.roll.success),[true,true,false]);
   return {desfecho:'O salto funciona, mas o barulho atrai a atenção.',lines:[{npc:'maira',to:'hero:i',reacao:'Vira a cabeça para o som.',fala:'Que barulho foi esse?'}],memory:{}};
  }});
  assert.deepEqual(sequence,input);
  if(i<2){sequence=out.sequence;assert.equal(sequence.phase,'ready');assert.equal(sequence.results[i].consequence,narratives[i]);}
  else {
   assert.equal(out.game.revision,s.revision+1);
   const a=out.game.log.findLast(l=>l.kind==='acao');
   assert.equal(a.adjudication.verdict,'partial');assert.equal(a.adjudication.results.length,3);
   assert.deepEqual(out.game.log.filter(l=>l.kind==='dado').map(l=>l.roll.die),[20,20,1]);
   assert.ok(out.game.socialMemory.maira);assert.equal(out.game.sceneHistory.porto.at(-1).stages.length,3);
  }
 }
 assert.deepEqual(s,original);
});
test('dependência falha impede testes impossíveis; tentativa não pode rerrolar após erro de narração',async()=>{
 const s=state();let {sequence}=await prepareStagedTurn('k',s,action,{request:async()=>plan});
 rollNextStage(s,sequence,()=>0);const stored=JSON.parse(JSON.stringify(sequence));
 await assert.rejects(advanceStagedTurn('k',s,sequence,{request:async()=>{throw Error('Groq caiu');}}),/Groq caiu/);
 assert.deepEqual(sequence,stored);assert.throws(()=>rollNextStage(s,sequence),/pronto/);
 const out=await advanceStagedTurn('k',s,sequence,{request:async(_,messages)=>JSON.parse(messages[1].content).current?{consequence:'O terreno impede alcançar o muro.'}:{desfecho:'O muro não foi alcançado.',lines:[],memory:{}}});
 assert.equal(out.game.log.filter(l=>l.kind==='dado').length,1);
 assert.deepEqual(out.game.log.findLast(l=>l.kind==='acao').adjudication.results.map(r=>!!r.skipped),[false,true,true]);
});
test('ficha antiga continua válida e especializações herdam bônus sem soma duplicada',()=>{
 const s=state(),h=activeHero(s);
 for(const k of ['atletismo','acrobacia','furtividade'])delete h.modifiers[k];
 assert.equal(validSave(s),true);assert.equal(skillModifier(h,'furtividade'),h.modifiers.agilidade);
});
test('dado forjado é rejeitado sem substituir a rolagem oficial',async()=>{
 const s=state();const {sequence}=await prepareStagedTurn('k',s,action,{request:async()=>({mode:'test',steps:[plan.steps[0]]})});
 rollNextStage(s,sequence,()=>0);sequence.results[0].roll.total=100;sequence.phase='complete';
 assert.throws(()=>reduce(s,{...action,skill:'investigar',live:true,directorSequence:sequence}),/alterado/);
});
