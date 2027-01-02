import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter} from '../src/engine.js';
import {storyArchitecture,storyBeat} from '../src/story-architecture.js';
import {resolveLiveTurn,directorContext,planningMessages,responseMessages} from '../src/director.js';

const game=()=>newGame(createCharacter('Rui','mago','rui'));
const speak=text=>({type:'speak',target:'npc:maira',text});
const frame=s=>s.log.filter(l=>l.revision===s.revision);

test('mestre recebe o cânone programado sem transformar futuro em conhecimento do grupo',()=>{
 const s=game(),arch=storyArchitecture(s);
 assert.match(arch.canon.dramaticQuestion,/Quem controla a água/);
 assert.match(arch.canon.privateTruth,/drenagem clandestina/);
 assert.equal(arch.canon.currentAct,'I · A maré sem retorno');
 assert.equal(arch.canon.factions.vigilia.name,'Vigília do Cobre');
 assert.equal(arch.canon.atlas.cisterna.name,'Cisterna do Primeiro Sino');
 // Future beats are skeletal until discovered: no brief, no clue, no solution.
 const q01=arch.canon.questChain.find(q=>q.id==='q01'),q10=arch.canon.questChain.find(q=>q.id==='q10');
 assert.equal(q01.brief,undefined);assert.equal(q10.brief,undefined);assert.equal(q10.clue,undefined);
 assert.equal(q10.status,'locked');
 assert.deepEqual(arch.disclosure.knownToParty.clues,[]);
 assert.match(arch.disclosure.rule,/Cânone privado/);
 assert.ok(arch.voice.motifs.includes('sinos que calam'));
 assert.match(arch.voice.sceneFormula,/custo humano/);
 // Once a lead is actually discovered, its brief may enter the context.
 s.storyHooks={q01:{revision:1,location:'porto',npc:'maira',offered:true}};
 const discovered=storyArchitecture(s);
 assert.match(discovered.canon.questChain.find(q=>q.id==='q01').brief,/marés/);
 assert.deepEqual(discovered.storyState.openThreads,['q01']);
 // Completed quests carry clue, choice and outcome for callbacks.
 s.quests.q01={status:'done',choice:'Examinar as marcas do instrumento',outcome:'success',day:1};
 s.clues.push('Rota clandestina de drenagem');
 const after=storyArchitecture(s),done=after.canon.questChain.find(q=>q.id==='q01');
 assert.equal(done.clue,'Rota clandestina de drenagem');
 assert.equal(done.choice,'Examinar as marcas do instrumento');
 assert.deepEqual(after.disclosure.knownToParty.clues,['Rota clandestina de drenagem']);
 // The next quest is mechanically available but still undiscovered.
 assert.equal(after.canon.questChain.find(q=>q.id==='q02').brief,undefined);
 const beat=storyBeat(s);
 assert.equal(beat.act,'I · A maré sem retorno');
 assert.deepEqual(beat.clues,['Rota clandestina de drenagem']);
 assert.match(beat.disclosure,/Não revele cânone privado/);
});

test('prompts do mestre carregam cânone, divulgação e voz do narrador',()=>{
 const s=game();
 const ctx=directorContext(s,speak('O que houve com a maré?'));
 assert.ok(ctx.architecture.canon.privateTruth);
 assert.ok(ctx.architecture.voice.narrator);
 assert.match(planningMessages(s,speak('O que houve?'))[0].content,/architecture\.canon/);
 assert.match(planningMessages(s,speak('O que houve?'))[0].content,/cânone privado não é conhecimento/);
 const response=responseMessages(s,s,speak('O que houve?'),{mode:'automatic',witnesses:['maira']},[]);
 assert.match(response[0].content,/TOQUE DA HISTÓRIA/);
 assert.match(response[0].content,/"narracao":""/);
 assert.match(response[0].content,/Em conversa comum, "narracao" vazia/);
});

test('narração de cena do mestre entra como narrador, antes da fala do NPC, sem mudar o estado',async()=>{
 const s=game();let calls=0;
 const request=async()=>++calls===1
  ?{mode:'automatic',skill:null,dc:null,witnesses:['maira'],incident:'none'}
  :{narracao:'No cais, a fila da jarra avança em silêncio e os barcos seguem presos no lodo.',desfecho:'',deixa:'',
    lines:[{npc:'maira',to:'hero:rui',reacao:'Ajeita as cartas.',fala:'A maré devia ter subido faz horas.'}],memory:{}};
 const next=await resolveLiveTurn('key',s,speak('O que houve com a maré?'),{request});
 const lines=frame(next),narration=lines.find(l=>l.kind==='narrador'&&l.source==='groq');
 assert.ok(narration);assert.match(narration.text,/fila da jarra/);
 assert.ok(lines.indexOf(narration)<lines.findIndex(l=>l.kind==='fala'&&l.actor?.id==='maira'));
 assert.equal(next.sceneHistory.porto.at(-1).narration,narration.text);
 assert.deepEqual(next.quests,s.quests);assert.deepEqual(next.clues,s.clues);
});

test('viagem também recebe o toque da história, não só ação livre',async()=>{
 const s=game();
 s.quests.q01={status:'done',choice:'Conversar com os barqueiros',outcome:'success',day:1};
 s.clues.push('Rota clandestina de drenagem');
 const request=async()=>({narracao:'Sob as pontes, os canais secos guardam o cheiro de sal e barris vazios esperam a distribuição.',
  desfecho:'',deixa:'',lines:[],memory:{}});
 const next=await resolveLiveTurn('key',s,{type:'travel',to:'mercado'},{request});
 assert.equal(next.location,'mercado');
 assert.ok(frame(next).some(l=>l.kind==='narrador'&&l.source==='groq'&&/canais secos/.test(l.text)));
});

test('narração inválida é descartada sem perder a fala válida nem rerrolar',async()=>{
 const s=game();let calls=0;
 const request=async()=>++calls===1
  ?{mode:'automatic',skill:null,dc:null,witnesses:['maira'],incident:'none'}
  :{narracao:'Rui entrega o instrumento e decide confiar nela.',desfecho:'',deixa:'',
    lines:[{npc:'maira',to:'hero:rui',reacao:'Assente.',fala:'Obrigada por perguntar.'}],memory:{}};
 const next=await resolveLiveTurn('key',s,speak('Posso ajudar?'),{request});
 assert.equal(calls,2);
 assert.equal(frame(next).some(l=>l.kind==='narrador'&&l.source==='groq'),false);
 assert.ok(frame(next).some(l=>l.kind==='fala'&&l.actor?.id==='maira'));
});
