import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,reduce} from '../src/engine.js';
import {readFileSync} from 'node:fs';
test('apresentação de combate renderiza as cartas separadas e mantém as duas direções',async()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));
 s=reduce(s,{type:'addHero',hero:createCharacter('Lia','guerreiro','g')});
 s=reduce(s,{type:'hunt',id:'docas'});s.combat.positions.b={x:4,y:1};
 s.log.push({revision:s.revision,day:s.day,kind:'combate',text:'Dois aventureiros atacam.',combatActions:[
 {actor:{kind:'hero',id:'b'},recipient:{kind:'enemy',id:'caranguejo'},body:'Machado',roll:{die:17,bonus:3,total:20,dc:13,success:true},damage:8},
 {actor:{kind:'hero',id:'g'},recipient:{kind:'enemy',id:'caranguejo'},body:'Espada',roll:{die:4,bonus:3,total:7,dc:13,success:false},damage:0}
 ]});
 const data=new Map([['masterroleplay.save.v1',JSON.stringify(s)]]),listeners={};
 const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const nativeInterval=globalThis.setInterval;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener(){},visualViewport:{height:740,offsetTop:0,addEventListener(){}},matchMedia:()=>({matches:true})};
 globalThis.setInterval=()=>0;
 const click=async(action)=>listeners.click({target:{closest:()=>({dataset:{action},disabled:false})}});
 try{
  await import('../src/app.js');await click('resume-solo');await click('next-story');
  assert.match(root.innerHTML,/--stack-count:2/);
  assert.match(root.innerHTML,/right-card monster-card enter-card impact-card/);
  assert.equal((root.innerHTML.match(/left-card hero-combat-card mirrored-card enter-card strike-card/g)||[]).length,2);
  assert.match(root.innerHTML,/barbarian-card-m.webp/);
  assert.match(root.innerHTML,/guerreiro-card-m.webp/);
  assert.match(root.innerHTML,/Ação conjunta/);
  const revision=s.revision;
  await click('attack');
  assert.match(root.innerHTML,/Rolar d20/);
  assert.equal(JSON.parse(data.get('masterroleplay.save.v1')).revision,revision);
  await click('confirm-roll');
  assert.match(root.innerHTML,/sequence-result/);
  assert.equal(JSON.parse(data.get('masterroleplay.save.v1')).revision,revision+1);
  await click('quest-result');
  assert.doesNotMatch(root.innerHTML,/id="amber-d20-final"/);
  assert.match(root.innerHTML,/left-card hero-combat-card/);
  assert.match(root.innerHTML,/right-card monster-card/);

  const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
  assert.match(css,/border:3px solid transparent/);assert.match(css,/@keyframes card-impact/);assert.match(css,/@keyframes card-strike/);
 }finally{globalThis.setInterval=nativeInterval;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});

