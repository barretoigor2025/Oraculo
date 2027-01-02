import test from 'node:test';
import assert from 'node:assert/strict';
test('interface inicia, cria ficha e mantém composição compacta sempre visível',async()=>{
 const data=new Map([['oraculo.groqKey','sample-key'],['masterroleplay.openingMusic','false']]),listeners={};const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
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
  assert.match(root.innerHTML,/Criar personagem/);assert.doesNotMatch(root.innerHTML,/home-cast|home-hero/);assert.match(root.innerHTML,/aria-label="Desligar música"/);await click('opening-music');assert.match(root.innerHTML,/aria-label="Ligar música"/);await click('opening-music');
  await click('new-profile');assert.match(root.innerHTML,/Força/);assert.match(root.innerHTML,/Habilidades e árvore/);
  await click('class',{id:'barbaro'});assert.match(root.innerHTML,/2,05 m/);await click('preview-action-card');assert.match(root.innerHTML,/action-card-preview/);assert.match(root.innerHTML,/barbarian-card-m.webp/);await click('close');
  await listeners.change({target:{name:'race',value:'elfo'}});await click('appearance',{id:'feminine'});await click('preview-action-card');assert.match(root.innerHTML,/elfo-barbaro-f-card.webp/);await click('close');await listeners.change({target:{name:'race',value:'humano'}});await click('appearance',{id:'masculine'});
  await click('attribute',{id:'0',delta:'-1'});assert.match(root.innerHTML,/1 pontos livres/);await click('attribute',{id:'2',delta:'1'});assert.match(root.innerHTML,/0 pontos livres/);await click('train-skills');assert.match(root.innerHTML,/Escolha duas perícias/);await click('toggle-training',{id:'forca'});await click('toggle-training',{id:'percepcao'});await click('close');await click('class-powers');assert.match(root.innerHTML,/Fúria da montanha/);assert.match(root.innerHTML,/Espírito indomável/);await click('choose-talent',{id:'1-0'}); 
  await click('close');await submit('profile',{name:'Brutus'});assert.match(root.innerHTML,/Brutus/);
  await click('world');await click('start-solo');
  const cinematicOnly=()=>{
   assert.match(root.innerHTML,/campaign-opening/);
   assert.doesNotMatch(root.innerHTML,/stage-cast|hero-barbaro|party-strip|npc-strip|Maíra Vento-Sal|Brutus|<textarea/);
  };
  cinematicOnly();assert.match(root.innerHTML,/1\/7/);assert.match(root.innerHTML,/opening-continue[^>]*>Continuar/);
  assert.match(root.innerHTML,/opening-maira.webp/);assert.match(root.innerHTML,/Mulher dos mapas/);assert.match(root.innerHTML,/Já ouviu falar de Véspera/);
  for(let i=1;i<7;i++){
   await click('next-story');cinematicOnly();assert.match(root.innerHTML,/Mulher dos mapas/);
  }
  assert.match(root.innerHTML,/opening-maira.webp/);
  await click('next-story');cinematicOnly();assert.match(root.innerHTML,/opening-antes.webp/);
  await click('next-story');cinematicOnly();assert.match(root.innerHTML,/opening-incidente.webp/);assert.match(root.innerHTML,/inclina ali mesmo/);
  await click('next-story');cinematicOnly();assert.match(root.innerHTML,/opening-instrumento.webp/);
  // The object detail remains its own non-playable frame; back and forward work.
  await click('prev-story');cinematicOnly();assert.match(root.innerHTML,/opening-incidente.webp/);
  await click('next-story');cinematicOnly();assert.match(root.innerHTML,/opening-instrumento.webp/);
  await click('next-story');
  assert.match(root.innerHTML,/immersive-scene/);assert.match(root.innerHTML,/bubble-narrator/);assert.doesNotMatch(root.innerHTML,/8\/10|0\/10|PISTA DESCOBERTA/);assert.match(root.innerHTML,/Porto de Brumal/);assert.doesNotMatch(root.innerHTML,/Maíra Vento-Sal/);
  assert.match(root.innerHTML,/cast-side player-side enter-from-left/);assert.match(root.innerHTML,/cast-side npc-side enter-from-right/);
  for(let i=0;i<8&&/class="advance-story" data-action="next-story"/.test(root.innerHTML);i++)await click('next-story');
  assert.doesNotMatch(root.innerHTML,/PISTA DESCOBERTA|Investigue o instrumento|A maré que não veio/);assert.match(root.innerHTML,/id="composer"/);assert.match(root.innerHTML,/O que seu personagem faz/);assert.doesNotMatch(root.innerHTML,/hide-composer|✦ Ação|▱ Fala/);
  await click('mode',{mode:'speech'});assert.match(root.innerHTML,/O que você diz/);
  await submit('composer',{intent:'O que houve?',target:'maira'});assert.match(root.innerHTML,/<textarea[^>]*disabled/);assert.match(root.innerHTML,/Continuar/);
  assert.match(root.innerHTML,/player-side[^]*?Brutus[^]*?npc-side[^]*?Mulher dos mapas/);
  assert.match(root.innerHTML,/story-identity speaker[^]*?mini-speaker[^]*?Brutus[^]*?dialogue-listeners[^]*?Mulher dos mapas/);
  assert.match(root.innerHTML,/class="story-speech"[^>]*>“O que houve\?”/);
  await click('next-story');assert.match(root.innerHTML,/story-identity speaker[^]*?Mulher dos mapas[^]*?dialogue-listeners[^]*?Brutus/);assert.match(root.innerHTML,/player-side[^]*?Brutus[^]*?npc-side[^]*?Mulher dos mapas/);
  assert.equal(completions,2);
  const saved=JSON.parse(data.get('masterroleplay.save.v1'));assert.ok(saved.socialMemory.maira);assert.equal(saved.lastRoll,null);assert.equal(saved.log.at(-1).source,'groq');
  await click('open-map');assert.match(root.innerHTML,/Mapa ilustrado de Véspera/);await click('close');
  await click('open-hunts');assert.doesNotMatch(root.innerHTML,/Caranguejo de bronze/);assert.match(root.innerHTML,/Descrever ação livre/);
  await click('close');
  await click('next-story');await click('next-story');
  // Inject a live plan, then check the real compositor/confirmation sequence.
  let stageCalls=0;
  globalThis.fetch=async(url,opt)=>{
   if(url.endsWith('/models'))return new Response(JSON.stringify({data:[{id:'llama-3.3-70b-versatile'}]}));
   const messages=JSON.parse(opt.body).messages,ctx=JSON.parse(messages[1].content);
   const reply=++stageCalls===1?{mode:'test',steps:[{label:'Correr',skill:'atletismo',dc:10,reason:'Piso irregular.',requires:[],witnesses:[]},{label:'Pousar silenciosamente',skill:'furtividade',dc:12,reason:'Cascalho.',requires:[],witnesses:[]}]}:ctx.current?{consequence:'O chão irregular marca o resultado.'}:{desfecho:'O terreno revela a consequência.',lines:[],memory:{}};
   return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(reply)}}]}));
  };
  await click('mode',{mode:'action'});assert.doesNotMatch(root.innerHTML,/name="skill"|Perícia automática/);
  await submit('composer',{intent:'Corro e tento pousar em silêncio.'});
  assert.equal(stageCalls,1);assert.match(root.innerHTML,/Rolar d20/);assert.match(root.innerHTML,/Piso irregular/);
  const plan=JSON.parse(data.get('masterroleplay.sequence.v1'));assert.equal(plan.results.length,0);
  await click('sequence-roll');assert.equal(stageCalls,1);
  const rolled=JSON.parse(data.get('masterroleplay.sequence.v1'));assert.equal(rolled.phase,'rolled');assert.match(root.innerHTML,/ruby-d20/);assert.match(root.innerHTML,/Continuar · narrar resultado/);
  await click('sequence-advance');assert.equal(stageCalls,2);assert.match(root.innerHTML,/O chão irregular marca o resultado/);assert.match(root.innerHTML,/Pousar silenciosamente/);
  await click('sequence-roll');await click('sequence-advance');assert.equal(stageCalls,4);
  assert.equal(JSON.parse(data.get('masterroleplay.sequence.v1')),null);
  const end=JSON.parse(data.get('masterroleplay.save.v1'));assert.equal(end.log.filter(l=>l.kind==='dado').length,2);
  // Reproduce the screenshot: quota exhausted at the start of the next action.
  for(let i=0;i<12;i++)await click('next-story');
  let limitedCalls=0;
  globalThis.fetch=async(url,opt)=>{if(url.endsWith('/models'))return new Response(JSON.stringify({data:[{id:'llama-3.3-70b-versatile'}]}));limitedCalls++;return new Response(JSON.stringify({error:{message:'Rate limit reached'}}),{status:429,headers:{'retry-after':'120'}});};
  await click('mode',{mode:'action'});await submit('composer',{intent:'Observo o movimento no porto.'});
  const queued=JSON.parse(data.get('masterroleplay.sequence.v1'));assert.equal(queued.phase,'planning');assert.equal(queued.action.text,'Observo o movimento no porto.');assert.equal(queued.retryKind,'quota');
  assert.match(root.innerHTML,/Aguardando cota da Groq/);assert.match(root.innerHTML,/Sua tentativa/);assert.equal(limitedCalls,1);
  await click('sequence-retry');assert.equal(limitedCalls,1);
  const originalNow=Date.now;
  try{
   Date.now=()=>queued.retryAt+1000;
   let resumedCalls=0;
   globalThis.fetch=async(url,opt)=>{if(url.endsWith('/models'))return new Response(JSON.stringify({data:[{id:'llama-3.3-70b-versatile'}]}));const r=++resumedCalls===1?{mode:'automatic',steps:[],witnesses:[],incident:'none'}:{desfecho:'O movimento do porto torna-se visível.',lines:[],memory:{}};return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(r)}}]}));};
   await click('sequence-retry');assert.equal(resumedCalls,2);assert.equal(JSON.parse(data.get('masterroleplay.sequence.v1')),null);
   assert.equal(JSON.parse(data.get('masterroleplay.save.v1')).revision,end.revision+1);
  }finally{Date.now=originalNow;}


 }finally{globalThis.fetch=originalFetch;globalThis.setInterval=interval;globalThis.FormData=nativeForm;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});


