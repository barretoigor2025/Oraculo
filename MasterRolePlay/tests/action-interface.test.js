import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,reduce} from '../src/engine.js';
test('interface mostra tentativa, dado real e consequência no mesmo balão; NPC em seguida sem JSON',async()=>{
 let s=reduce(newGame(createCharacter('Jão','barbaro','j')),{type:'free',text:'Eu consigo pegar o instrumento que caiu?',skill:'destreza'},()=>.99);
 const data=new Map([['masterroleplay.save.v1',JSON.stringify(s)]]),listeners={};
 const typingNode={querySelectorAll:()=>[],scrollHeight:0,clientHeight:0};
 const root={innerHTML:'',querySelector(selector){return selector==='[data-typewriter]'&&this.innerHTML.includes('data-typewriter')?typingNode:null},addEventListener:(event,fn)=>listeners[event]=fn};
 const nativeInterval=globalThis.setInterval;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener(){},visualViewport:{height:740,offsetTop:0,addEventListener(){}},matchMedia:()=>({matches:true})};
 globalThis.setInterval=()=>0;
 const click=async(action)=>listeners.click({target:{closest:()=>({dataset:{action},disabled:false})}});
 const settle=()=>new Promise(r=>setTimeout(r,8));
 try{
  await import('../src/app.js');await click('resume-solo');await settle();
  const html=root.innerHTML;
  assert.match(html,/Jão tenta pegar o instrumento que caiu\./);
  assert.match(html,/kage-die-face[^>]*>20</);
  assert.match(html,/ND 12 · <strong>SUCESSO/);
  assert.match(html,/action-consequence[^>]*>Jão recolhe o instrumento/);
  assert.doesNotMatch(html,/roll-pill|O grupo pode aproveitar|>Grupo<|Eu consigo pegar|reaction&quot;/);
  assert.doesNotMatch(html,/1\/2/);assert.match(html,/bubble-action/);
  await click('next-story');await settle();
  assert.match(root.innerHTML,/Mulher dos mapas/);assert.match(root.innerHTML,/bubble-dialogue/);
  assert.match(root.innerHTML,/class="story-speech"[^>]*> *“Você encontrou!/);
  assert.doesNotMatch(root.innerHTML,/kage-die-face/);
 }finally{await settle();globalThis.setInterval=nativeInterval;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});

