import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacter} from '../src/engine.js';
import {culturalEquipment,culturalAbilities,culturalTalentTree,culturalEquipmentContext} from '../src/cultures.js';
import {archetypes,talentTrees,recommendedBuild} from '../src/rules.js';
test('guerreiro anão usa martelo de duas mãos e armadura de forja nos dois visuais, sem escudo inicial, sem mudar a mecânica',()=>{
 for(const appearance of ['masculine','feminine']){
  const dwarf=createCharacter('Anão','guerreiro','dwarf',appearance,recommendedBuild('guerreiro','anao'));
  const human=createCharacter('Humano','guerreiro','human',appearance,recommendedBuild('guerreiro','humano'));
  assert.ok(dwarf.inventory.includes('Martelo de guerra'));
  assert.ok(!dwarf.inventory.includes('Escudo'));
  assert.ok(dwarf.inventory.includes('Armadura de forja'));
  assert.ok(human.inventory.includes('Escudo'));
  assert.ok(!dwarf.inventory.includes('Espada'));
  assert.ok(human.inventory.includes('Espada'));
 }
 const original=archetypes.guerreiro.abilities;
 const adapted=culturalAbilities('guerreiro','anao',original);
 assert.equal(adapted[0].name,'Martelada de aço');
 assert.match(adapted[0].desc,/duas mãos/);
 assert.equal(culturalTalentTree('guerreiro','anao',talentTrees.guerreiro)[0].nodes[0].name,'Guarda de aço');
 assert.deepEqual(adapted.map(a=>[a.id,a.type]),original.map(a=>[a.id,a.type]));
 assert.deepEqual(culturalTalentTree('guerreiro','anao',talentTrees.guerreiro).flatMap(b=>b.nodes.map(n=>[n.id,n.effect])),talentTrees.guerreiro.flatMap(b=>b.nodes.map(n=>[n.id,n.effect])));
 assert.deepEqual(culturalEquipment('guerreiro','anao',['Espada','Escudo','Poção de viagem']),['Martelo de guerra','Escudo','Poção de viagem']);
 assert.deepEqual(culturalEquipment('guerreiro','anao',['Espada','Escudo','Armadura'],{starter:true}),['Martelo de guerra','Armadura de forja']);
});

test('descrições do mestre diferenciam as tradições em cada raça e classe',()=>{
 for(const race of ['elfo','anao','meioorc'])for(const id of Object.keys(archetypes))assert.ok(culturalEquipmentContext(id,race),race+' '+id);
 assert.match(culturalEquipmentContext('mago','meioorc'),/ossudo/);
 assert.match(culturalEquipmentContext('novico','meioorc'),/ervas/);
 assert.match(culturalEquipmentContext('guerreiro','anao'),/duas mãos/);
 assert.notEqual(culturalEquipmentContext('mago','anao'),culturalEquipmentContext('novico','anao'));
});
