import test from 'node:test';
import assert from 'node:assert/strict';
test('interface inicia, cria ficha, joga e abre composição sob demanda',async()=>{
 const data=new Map(),listeners={};const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const nativeForm=globalThis.FormData,interval=globalThis.setInterval;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener(){},visualViewport:{height:740,offsetTop:0,addEventListener(){}}};
 globalThis.setInterval=()=>0;
 globalThis.FormData=class {constructor(f){this.fields=f.fields||{}}get(k){return this.fields[k]??null}};
 const click=async(action,dataset={})=>listeners.click({target:{closest:()=>({dataset:{action,...dataset},disabled:false})}});
 const submit=async(id,fields)=>listeners.submit({preventDefault(){},target:{id,fields}});
 try{
  await import('../src/app.js');
  assert.match(root.innerHTML,/Criar personagem/);
  await click('new-profile');assert.match(root.innerHTML,/Força/);assert.match(root.innerHTML,/Habilidades e árvore/);
  await click('class',{id:'barbaro'});assert.match(root.innerHTML,/2,05 m/);await click('preview-action-card');assert.match(root.innerHTML,/action-card-preview/);assert.match(root.innerHTML,/barbarian-card-m.webp/);await click('close');
  await listeners.change({target:{name:'race',value:'elfo'}});await click('appearance',{id:'feminine'});await click('preview-action-card');assert.match(root.innerHTML,/elfo-barbaro-f-card.webp/);await click('close');await listeners.change({target:{name:'race',value:'humano'}});await click('appearance',{id:'masculine'});
  await click('attribute',{id:'0',delta:'-1'});assert.match(root.innerHTML,/1 pontos livres/);await click('attribute',{id:'2',delta:'1'});assert.match(root.innerHTML,/0 pontos livres/);await click('train-skills');assert.match(root.innerHTML,/Escolha duas perícias/);await click('toggle-training',{id:'forca'});await click('toggle-training',{id:'percepcao'});await click('close');await click('class-powers');assert.match(root.innerHTML,/Fúria da montanha/);assert.match(root.innerHTML,/Espírito indomável/);await click('choose-talent',{id:'1-0'}); 
  await click('close');await submit('profile',{name:'Brutus'});assert.match(root.innerHTML,/Brutus/);
  await click('world');await click('start-solo');
  assert.match(root.innerHTML,/campaign-opening/);assert.match(root.innerHTML,/1\/7/);assert.match(root.innerHTML,/opening-continue[^>]*>Continuar/);
  assert.doesNotMatch(root.innerHTML,/stage-cast|Maíra Vento-Sal|<textarea/);
  for(let i=0;i<7;i++)await click('next-story');
  assert.match(root.innerHTML,/immersive-scene/);assert.match(root.innerHTML,/Porto de Brumal/);assert.doesNotMatch(root.innerHTML,/Maíra Vento-Sal/);
  assert.match(root.innerHTML,/cast-side player-side enter-from-left/);assert.match(root.innerHTML,/cast-side npc-side enter-from-right/);
  for(let i=0;i<8&&/class="advance-story" data-action="next-story"/.test(root.innerHTML);i++)await click('next-story');
  assert.match(root.innerHTML,/Observe a confusão no cais/);
  await click('mode',{mode:'speech'});assert.match(root.innerHTML,/O que você diz/);
  await submit('composer',{intent:'O que houve?',target:'maira'});assert.doesNotMatch(root.innerHTML,/<textarea/);assert.match(root.innerHTML,/Continuar/);
  assert.match(root.innerHTML,/player-side[^]*?Brutus[^]*?npc-side[^]*?Mulher dos mapas/);
  assert.match(root.innerHTML,/story-identity speaker[^]*?mini-speaker[^]*?Brutus[^]*?dialogue-listeners[^]*?Mulher dos mapas/);
  assert.match(root.innerHTML,/class="story-speech"[^>]*>“O que houve\?”/);
  await click('next-story');assert.match(root.innerHTML,/story-identity speaker[^]*?Mulher dos mapas[^]*?dialogue-listeners[^]*?Brutus/);assert.match(root.innerHTML,/player-side[^]*?Brutus[^]*?npc-side[^]*?Mulher dos mapas/);
  await click('open-map');assert.match(root.innerHTML,/Mapa ilustrado de Véspera/);await click('close');
  await click('open-hunts');assert.match(root.innerHTML,/Caranguejo de bronze/);
 }finally{globalThis.setInterval=interval;globalThis.FormData=nativeForm;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});

