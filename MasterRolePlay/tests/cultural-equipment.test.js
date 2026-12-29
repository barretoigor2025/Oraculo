import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacter} from '../src/engine.js';
import {culturalEquipment,culturalAbilities,culturalTalentTree} from '../src/cultures.js';
import {archetypes,talentTrees,recommendedBuild} from '../src/rules.js';
test('guerreiro anão usa martelo de guerra e escudo nos dois visuais, sem mudar a mecânica',()=>{
 for(const appearance of ['masculine','feminine']){
  const dwarf=createCharacter('Anão','guerreiro','dwarf',appearance,recommendedBuild('guerreiro','anao'));
  const human=createCharacter('Humano','guerreiro','human',appearance,recommendedBuild('guerreiro','humano'));
  assert.ok(dwarf.inventory.includes('Martelo de guerra'));
  assert.ok(dwarf.inventory.includes('Escudo'));
  assert.ok(!dwarf.inventory.includes('Espada'));
  assert.ok(human.inventory.includes('Espada'));
 }
 const original=archetypes.guerreiro.abilities;
 const adapted=culturalAbilities('guerreiro','anao',original);
 assert.equal(adapted[0].name,'Martelada de aço');
 assert.match(adapted[0].desc,/Martelo/);
 assert.deepEqual(adapted.map(a=>[a.id,a.type]),original.map(a=>[a.id,a.type]));
 assert.deepEqual(culturalTalentTree('guerreiro','anao',talentTrees.guerreiro).flatMap(b=>b.nodes.map(n=>[n.id,n.effect])),talentTrees.guerreiro.flatMap(b=>b.nodes.map(n=>[n.id,n.effect])));
 assert.deepEqual(culturalEquipment('guerreiro','anao',['Espada','Escudo','Poção de viagem']),['Martelo de guerra','Escudo','Poção de viagem']);
});
