import test from 'node:test';
import assert from 'node:assert/strict';
test('interface inicia, cria ficha, joga e abre composição sob demanda',async()=>{
 const data=new Map([['oraculo.groqKey','sample-key']]),listeners={};const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const nativeForm=globalThis.FormData,interval=globalThis.setInterval,originalFetch=globalThis.fetch;let completions=0;
 globalThis.fetch=async(url,opt)=>{assert.equal(opt.headers.Authorization,'Bearer sample-key');if(url.endsWith('/models'))return new Response(JSON.stringify({data:[{id:'llama-3.3-70b-versatile'}]}));const messages=JSON.parse(opt.body).messages,ctx=JSON.parse(messages[1].content);const reply=(++completions===1)?{mode:'automatic',skill:null,dc:null,witnesses:['maira'],incident:'none'}:{desfecho:'',lines:[{npc:'maira',to:'hero:'+ctx.actingHero,reacao:'Ajeita as cartas junto ao peito.',fala:'O eixo se partiu. Perdi meu instrumento no cais.'}],memory:{maira:{summary:'Um aventureiro quis saber o que aconteceu.'}}};return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(reply)}}]}));};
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
  assert.equal(completions,2);
  const saved=JSON.parse(data.get('masterroleplay.save.v1'));assert.ok(saved.socialMemory.maira);assert.equal(saved.lastRoll,null);assert.equal(saved.log.at(-1).source,'groq');
  await click('open-map');assert.match(root.innerHTML,/Mapa ilustrado de Véspera/);await click('close');
  await click('open-hunts');assert.match(root.innerHTML,/Caranguejo de bronze/);
 }finally{globalThis.fetch=originalFetch;globalThis.setInterval=interval;globalThis.FormData=nativeForm;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});

