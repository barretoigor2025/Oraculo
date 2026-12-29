import test from 'node:test';
import assert from 'node:assert/strict';
import {classes,characterStats,createCharacter,newGame,reduce,validSave} from '../src/engine.js';
import {races,classIdsForRace,classAllowedForRace,compatibleClassForRace,pointsLeft,recommendedBuild,validBuild,finalAttributes,talentTrees,talentPoints,canLearn,talentEffects} from '../src/rules.js';
import {heightFor,displayMetrics} from '../src/sprites.js';
const high=()=>.99;
test('todas as combinações de classe e raça têm orçamento justo e bônus raciais',()=>{
 for(const id of Object.keys(classes))for(const race of Object.keys(races)){
  const build=recommendedBuild(id,race);assert.equal(pointsLeft(build.base),0);assert.ok(validBuild(id,build));assert.equal(talentTrees[id].length,2);
  const h=createCharacter('Teste',id,'hero','feminine',build);assert.deepEqual(h.attributes,finalAttributes(build));assert.equal(h.race,race);assert.ok(validSave(newGame(h)));
  assert.ok(h.hp>0&&h.energy>0);assert.equal(talentPoints(h),0);
 }
});
test('rejeita pontos, treinamento, raça e talento inicial inválidos',()=>{
 const b=recommendedBuild('guerreiro');for(const bad of [{...b,base:b.base.map(v=>v+1)},{...b,base:[17,13,12,8,12,10]},{...b,trained:['vigor','vigor']},{...b,trained:['vigor','desconhecida']},{...b,race:'dragao'},{...b,talent:'1-2'}])assert.throws(()=>createCharacter('Teste','guerreiro','h','masculine',bad),/Distribua/);
});
test('perícia treinada e pontos comprados influenciam a jogada e os recursos',()=>{
 const a=recommendedBuild('guerreiro','anao'),b={...a,base:[14,16,12,8,12,10],trained:['percepcao','influencia']};
 const h=createCharacter('A','guerreiro','h','masculine',a),j=createCharacter('B','guerreiro','j','masculine',b);
 assert.equal(j.maxHp,h.maxHp+2);assert.equal(h.modifiers.vigor,Math.max(Math.floor((h.attributes[0]-10)/2),Math.floor((h.attributes[1]-10)/2))+2);
 const result=reduce(newGame(h),{type:'free',text:'Empurro a porta',skill:'vigor'},()=>.5);assert.equal(result.lastRoll.bonus,h.modifiers.vigor);assert.equal(result.lastRoll.total,11+h.modifiers.vigor);
 assert.equal(displayMetrics('hero','barbaro','masculine','anao').height<displayMetrics('hero','barbaro','masculine','humano').height,true);assert.ok(heightFor('hero','barbaro','meioorc')>heightFor('hero','barbaro'));
});
test('árvore bloqueia pré-requisitos e aplica evolução de forma persistente',()=>{
 const build=recommendedBuild('guerreiro'),hero=createCharacter('Nilo','guerreiro','h','masculine',build);let s=newGame(hero);
 assert.equal(canLearn(hero,'1-0'),false);assert.throws(()=>reduce(s,{type:'learnTalent',id:'0-1'}));
 s.party[0].level=3;assert.equal(canLearn(s.party[0],'0-1'),true);assert.equal(canLearn(s.party[0],'1-1'),false);
 const prev=s.party[0].maxHp;s=reduce(s,{type:'learnTalent',id:'0-1'});assert.equal(s.party[0].maxHp,prev+5);assert.equal(talentPoints(s.party[0]),1);
 s=reduce(s,{type:'learnTalent',id:'1-0'});assert.equal(talentEffects('guerreiro',s.party[0].talents).damage,1);assert.equal(talentPoints(s.party[0]),0);assert.ok(validSave(JSON.parse(JSON.stringify(s))));assert.throws(()=>reduce(s,{type:'learnTalent',id:'1-0'}));
});
test('talento ofensivo aumenta dano de ataque real',()=>{
 const build=recommendedBuild('mago');const base=createCharacter('M','mago','h','masculine',{...build,talent:'1-0'}),hit=createCharacter('M','mago','h','masculine',build);
 function combat(h){let s=reduce(newGame(h),{type:'hunt',id:'docas'},high);s.combat.positions.h={x:3,y:1};return reduce(s,{type:'attack'},high)}
 const before=combat(base),after=combat(hit);assert.equal(before.combat.enemy.hp-after.combat.enemy.hp,1);
});
test('fichas de campanhas anteriores continuam válidas',()=>{let h=createCharacter('Antigo','barbaro','h');delete h.talents;delete h.race;assert.ok(validSave(newGame(h)));assert.equal(characterStats('barbaro',null).hp,34)});

test('elegibilidade vem das regras e não da disponibilidade de imagens',()=>{
 for(const race of Object.keys(races)){
  assert.deepEqual(classIdsForRace(race),Object.keys(classes));
  for(const classId of Object.keys(classes)){
   assert.ok(classAllowedForRace(classId,race));
   assert.equal(compatibleClassForRace(race,classId),classId);
   for(const appearance of ['masculine','feminine']){
    const h=createCharacter('Teste',classId,'hero',appearance,recommendedBuild(classId,race));
    assert.equal(h.race,race);assert.equal(h.appearance,appearance);assert.ok(validSave(newGame(h)));
   }
  }
 }
 assert.deepEqual(classIdsForRace('dragao'),[]);
 assert.equal(compatibleClassForRace('dragao','mago'),null);
 assert.equal(classAllowedForRace('mago','dragao'),false);
 assert.equal(classAllowedForRace('desconhecida','humano'),false);
 assert.throws(()=>recommendedBuild('mago','dragao'),/incompatível/);
});
