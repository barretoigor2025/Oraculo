import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter} from '../src/engine.js';
import {resolveLiveTurn} from '../src/director.js';

test('HUD e diário esperam que a pista seja narrada; cores separam fala, ação e narrador',async()=>{
 const initial=newGame(createCharacter('Gong','mago','g'));
 const action={type:'speak',target:'npc:maira',text:'O seu objeto caiu ali.'};
 const s=await resolveLiveTurn('k',initial,action,{request:async(_,m)=>{
  const ctx=JSON.parse(m[1].content);
  if(!ctx.officialEvents)return {mode:'automatic',witnesses:['maira'],incident:'none',steps:[],attention:{object:'instrumento',npc:'maira',intent:'notify'}};
  return {lines:[{npc:'maira',to:'hero:g',reacao:'',fala:'Obrigada por avisar!'}],memory:{},desfecho:''};
 }});
 assert.ok(s.storyHooks.q01);assert.ok(s.storyHooks['hunt:docas']);
 const data=new Map([['masterroleplay.save.v1',JSON.stringify(s)]]),listeners={};
 const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const interval=globalThis.setInterval;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener(){},visualViewport:{height:740,offsetTop:0,addEventListener(){}},matchMedia:()=>({matches:true})};
 globalThis.setInterval=()=>0;
 const click=async(action)=>listeners.click({target:{closest:()=>({dataset:{action},disabled:false})}});
 try{
  await import('../src/app.js');await click('resume-solo');
  assert.match(root.innerHTML,/bubble-dialogue/);assert.doesNotMatch(root.innerHTML,/PISTA DESCOBERTA|A maré que não veio|8\/10|0\/10/);
  await click('open-diary');assert.doesNotMatch(root.innerHTML,/A maré que não veio|Água a peso de ouro|Missão não descoberta/);await click('close');
  await click('open-hunts');assert.doesNotMatch(root.innerHTML,/Caranguejo de bronze/);await click('close');
  await click('next-story');assert.match(root.innerHTML,/bubble-action/);
  for(let i=0;i<10&&/data-action="next-story"/.test(root.innerHTML);i++)await click('next-story');
  assert.match(root.innerHTML,/PISTA DESCOBERTA/);assert.match(root.innerHTML,/A maré que não veio/);
  await click('open-hunts');assert.match(root.innerHTML,/Caranguejo de bronze/);assert.match(root.innerHTML,/Enfrentar criatura/);await click('close');
  await click('open-diary');assert.match(root.innerHTML,/A maré que não veio/);assert.doesNotMatch(root.innerHTML,/Água a peso de ouro|Missão não descoberta/);
 }finally{globalThis.setInterval=interval;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});
