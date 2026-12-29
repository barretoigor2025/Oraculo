import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter} from '../src/engine.js';
import {recommendedBuild} from '../src/rules.js';
test('a exclusão é confirmada, libera o slot, persiste e nunca apaga a campanha',async()=>{
 const key='masterroleplay.profiles.v1',saveKey='masterroleplay.save.v1';
 const profiles=['Maguin','Lia','Brutus','Rui'].map(name=>({name,classId:'mago',appearance:'masculine',build:recommendedBuild('mago')}));
 const campaign=JSON.stringify(newGame(createCharacter('Maguin','mago','mag')));
 const data=new Map([[key,JSON.stringify(profiles)],[saveKey,campaign]]),listeners={};
 const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const interval=globalThis.setInterval;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener(){},visualViewport:{height:740,offsetTop:0,addEventListener(){}}};
 globalThis.setInterval=()=>0;
 const click=async(action,dataset={})=>listeners.click({target:{closest:()=>({dataset:{action,...dataset},disabled:false})}});
 try{
  await import('../src/app.js');
  await click('roster');assert.equal((root.innerHTML.match(/data-action="delete-slot"/g)||[]).length,4);
  await click('delete-slot',{slot:'1'});assert.match(root.innerHTML,/Deseja excluir <strong>Lia<\/strong>/);
  await click('close');assert.deepEqual(JSON.parse(data.get(key)),profiles);
  // Direct confirmation without the dialog cannot delete anything.
  await click('confirm-delete-profile');assert.deepEqual(JSON.parse(data.get(key)),profiles);
  await click('select-slot',{slot:'0'});await click('delete-slot',{slot:'0'});
  await click('confirm-delete-profile');
  assert.deepEqual(JSON.parse(data.get(key)),[null,...profiles.slice(1)]);
  assert.equal(data.get(saveKey),campaign);
  assert.match(root.innerHTML,/Novo personagem/);assert.match(root.innerHTML,/Maguin foi excluído/);
  assert.equal((root.innerHTML.match(/data-action="delete-slot"/g)||[]).length,3);
  await click('home');await click('new-profile');assert.match(root.innerHTML,/Criar personagem/);assert.match(root.innerHTML,/value=""/);
  await click('roster');await click('delete-slot',{slot:'1'});await click('confirm-delete-profile');
  await click('delete-slot',{slot:'2'});await click('confirm-delete-profile');
  await click('delete-slot',{slot:'3'});await click('confirm-delete-profile');
  assert.deepEqual(JSON.parse(data.get(key)),[null,null,null,null]);assert.match(root.innerHTML,/data-action="world"\s+disabled/);
  await click('home');assert.match(root.innerHTML,/Continuar aventura/);assert.equal(data.get(saveKey),campaign);
  // Loading the same browser data keeps all slots free.
  await import('../src/app.js?profile-reload');
  await click('roster');assert.equal((root.innerHTML.match(/Novo personagem/g)||[]).length,4);
  assert.doesNotMatch(root.innerHTML,/data-action="delete-slot"/);
 }finally{globalThis.setInterval=interval;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});
