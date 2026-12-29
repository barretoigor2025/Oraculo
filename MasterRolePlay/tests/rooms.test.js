import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,openRoom,roomAction,inviteFor,finalizeNarration,everyoneSeen,roomSequenceAction,serviceRoomSequence} from '../src/rooms.js';
import {recommendedBuild} from '../src/rules.js';
// Simula a API Firestore: não grava uma sala real nem depende de rede.
test('sala cifrada: dois participantes, lobby, turno e conflito de escrita',async()=>{
 const original=globalThis.fetch;const db=new Map();let version=0;
 globalThis.fetch=async(url,options)=>{
   const u=new URL(url),id=u.pathname.split('/').at(-1),prev=db.get(id);
   let result,status=200;
   if(options.method==='GET'){if(!prev){status=404;result={}}else result=prev;}
   else {const match=u.searchParams.get('currentDocument.updateTime');
     if((u.searchParams.get('currentDocument.exists')==='false'&&prev)||(match&&prev?.updateTime!==match)){status=412;result={}}
     else{result={...JSON.parse(options.body),updateTime:String(++version)};db.set(id,result)}}
   return new Response(JSON.stringify(result),{status,headers:{'Content-Type':'application/json'}});
 };
 try{
  const a=await createRoom('Nilo','guerreiro','masculine',null,true);const invite=inviteFor(a.room);
  assert.equal(a.data.started,false);
  assert.equal(JSON.stringify([...db.values()]).includes('Nilo'),false);
  const build=recommendedBuild('mago','elfo');build.talent='1-0';const b=await joinRoom(invite,'Lia','mago',null,'feminine',build);assert.deepEqual(b.data.game.party[1].build,build);assert.equal(b.data.game.party[1].race,'elfo');assert.deepEqual(b.data.game.party[1].talents,['1-0']);
  assert.equal(b.data.game.party.length,2);
  await assert.rejects(roomAction(b.room,{type:'start'}),/anfitrião/);
  const first=await roomAction(a.room,{type:'start'});
  assert.equal(first.frame.lines.filter(l=>l.intro).length,7);
  assert.equal(first.frame.lines.some(l=>l.actor?.kind==='hero'),false);
  assert.deepEqual(first.game.npcNames,{});
  await assert.rejects(roomAction(a.room,{type:'quest',id:'q01',choice:0}),/confirmarem/);
  await Promise.all([roomAction(a.room,{type:'ack',revision:first.game.revision}),roomAction(b.room,{type:'ack',revision:first.game.revision})]);
  await assert.rejects(roomAction(b.room,{type:'quest',id:'q01',choice:0}),/turno/);
  // This scenario needs the instrument to remain on the ground for the
  // subsequent pickup test. A failed q01 legitimately confiscates it.
  const random=Math.random;let next;
  try{Math.random=()=>.99;next=await roomAction(a.room,{type:'quest',id:'q01',choice:0},{narrator:async()=> 'Os moradores observam.'});}finally{Math.random=random;}
  assert.equal(next.game.lastRoll.success,true);
  assert.equal(next.frame.lines.filter(l=>l.source==='groq').length,1);
  assert.equal(next.game.turn,1);
  assert.ok(next.frame.lines.length>0);assert.equal(next.frame.seen.length,0);
  await assert.rejects(roomAction(b.room,{type:'quest',id:'q02',choice:0}),/confirmarem/);
  await assert.rejects(roomAction(b.room,{type:'ack',revision:first.game.revision}),/cena mudou/);
  await Promise.all([roomAction(a.room,{type:'ack',revision:next.game.revision}),roomAction(b.room,{type:'ack',revision:next.game.revision})]);
  const loaded=await openRoom(b.room);assert.equal(loaded.data.game.quests.q01.status,'done');
  const guest=await roomAction(b.room,{type:'speak',target:'npc:maira',text:'O que sabemos?'});
  assert.ok(guest.frame.narrationPending);assert.equal(everyoneSeen(guest),false);
  await assert.rejects(roomAction(b.room,{type:'ack',revision:guest.game.revision}),/narração/);
  // Only the host can finalize the shared narration, even when the guest acted.
  assert.ok((await finalizeNarration(b.room,guest.game.revision,async()=> 'Não deveria aparecer')).frame.narrationPending);
  const completed=await finalizeNarration(a.room,guest.game.revision,async()=> 'Observe a água junto ao cais.');
  assert.equal(completed.frame.narrationPending,undefined);
  assert.equal(completed.frame.lines.filter(l=>l.source==='groq').length,1);
  assert.deepEqual((await openRoom(b.room)).data.frame,completed.frame);
  await finalizeNarration(a.room,guest.game.revision,async()=> 'Não duplicar');
  assert.equal((await openRoom(a.room)).data.frame.lines.filter(l=>l.source==='groq').length,1);
  await Promise.all([roomAction(a.room,{type:'ack',revision:completed.game.revision}),roomAction(b.room,{type:'ack',revision:completed.game.revision})]);
  const free={type:'free',text:'Eu consigo pegar o instrumento que caiu?',skill:'destreza'};
  const tested=await roomAction(a.room,free,{narrator:async()=>JSON.stringify({npc:'maira',gestos:['olhar_objeto'],fala:'Posso ver o instrumento?'})});
  const attempt=tested.frame.lines.find(l=>l.kind==='acao');
  assert.equal(attempt.body,'Nilo tenta pegar o instrumento que caiu.');
  assert.equal(attempt.actor.id,a.room.player);
  assert.ok(attempt.roll);
  assert.equal(tested.frame.lines.find(l=>l.source==='groq').recipient.id,a.room.player);
  assert.equal(tested.game.turn,1);
  assert.equal(everyoneSeen(tested),false);
  const shared=(await openRoom(b.room)).data;
  assert.deepEqual(shared.game.sceneObjects,tested.game.sceneObjects);
  assert.deepEqual(shared.frame,tested.frame);
  await assert.rejects(roomAction(b.room,{type:'speak',target:'npc:maira',text:'Olá'}),/confirmarem/);
 
 
  // The live route queues the actual unresolved intent; host adjudicates once.
  await Promise.all([roomAction(a.room,{type:'ack',revision:tested.game.revision}),roomAction(b.room,{type:'ack',revision:tested.game.revision})]);
  const liveAction={type:'speak',target:'npc:maira',text:'Você se lembra de mim?'};
  const queued=await roomAction(b.room,liveAction,{liveDirector:true});
  assert.equal(queued.game.revision,tested.game.revision);
  assert.equal(queued.frame.narrationPending.live,true);
  let calls=0;
  const hostDirector=async(game,action)=>{
   calls++;assert.equal(game.revision,tested.game.revision);
   const {resolveLiveTurn}=await import('../src/director.js');
   const hero=game.party[game.turn];let n=0;
   return resolveLiveTurn('key',game,action,{request:async()=>++n===1?{mode:'automatic',skill:null,dc:null,witnesses:['maira'],incident:'none'}:{desfecho:'',lines:[{npc:'maira',to:'hero:'+hero.id,reacao:'Ajeita o mapa.',fala:'Sim, eu lembro.'}],memory:{maira:{trust:1,summary:'Conversaram no cais.'}}}});
  };
  const notHost=await finalizeNarration(b.room,queued.game.revision,null,{director:hostDirector});
  assert.ok(notHost.frame.narrationPending);assert.equal(calls,0);
  const finalized=await finalizeNarration(a.room,queued.game.revision,null,{director:hostDirector});
  assert.equal(finalized.game.revision,tested.game.revision+1);assert.equal(calls,1);
  assert.equal(finalized.frame.narrationPending,undefined);
  assert.equal(finalized.game.socialMemory.maira.relationships[b.room.player].trust,1);
  assert.equal(finalized.frame.lines.filter(l=>l.source==='groq').length,1);
  assert.deepEqual((await openRoom(b.room)).data.game.socialMemory,finalized.game.socialMemory);
  await Promise.all([roomAction(a.room,{type:'ack',revision:finalized.game.revision}),roomAction(b.room,{type:'ack',revision:finalized.game.revision})]);
  const pendingFailure=await roomAction(a.room,{type:'speak',target:'npc:maira',text:'Olá'},{liveDirector:true});
  const failure=await finalizeNarration(a.room,pendingFailure.game.revision,null,{director:async()=>{throw Error('Groq indisponível');}});
  assert.equal(failure.game.revision,finalized.game.revision);assert.deepEqual(failure.game,finalized.game);
  assert.equal(failure.frame.narrationPending,undefined);assert.equal(failure.frame.narrationError.message,'Groq indisponível');
  // A guest/host share the staged roll transaction, including a reload.
  const {prepareStagedTurn,advanceStagedTurn}=await import('../src/director.js');
  const opts={prepare:(g,a)=>prepareStagedTurn('k',g,a,{request:async()=>({mode:'test',steps:[{label:'Observar',skill:'percepcao',dc:12,requires:[],witnesses:[]}]})}),advance:(g,seq)=>advanceStagedTurn('k',g,seq,{request:async(_,messages)=>JSON.parse(messages[1].content).current?{consequence:'Os detalhes passam despercebidos.'}:{desfecho:'Nenhuma pista nova.',lines:[],memory:{}}})};
  const waiting=await roomSequenceAction(a.room,{type:'begin',revision:failure.game.revision,action:{type:'free',text:'Observo o cais.'}});
  assert.equal(waiting.sequence.phase,'planning');assert.equal(everyoneSeen(waiting),false);
  const {GroqUnavailableError}=await import('../src/ai.js');
  const retryAt=Date.now()+6000;
  const limited=await serviceRoomSequence(a.room,{prepare:async()=>{throw new GroqUnavailableError('Limite',{kind:'quota',retryAt});}});
  assert.equal(limited.sequence.phase,'planning');assert.equal(limited.sequence.retryAt,retryAt);
  let early=0;await serviceRoomSequence(a.room,{prepare:async()=>{early++;}});assert.equal(early,0);
  assert.equal((await openRoom(b.room)).data.sequence.action.text,'Observo o cais.');
  const now=Date.now;let ready;
  try{Date.now=()=>retryAt+1000;ready=await serviceRoomSequence(a.room,opts);}finally{Date.now=now;}
  assert.equal(ready.sequence.phase,'ready');
  await assert.rejects(roomSequenceAction(b.room,{type:'roll'}),/turno/);
  await assert.rejects(roomAction(a.room,{type:'rest'}),/confirmarem/);
  const rolled=await roomSequenceAction(a.room,{type:'roll'},{rng:()=>0});assert.equal(rolled.sequence.results[0].roll.die,1);
  assert.equal((await openRoom(b.room)).data.sequence.results[0].roll.die,1);
  await assert.rejects(roomSequenceAction(a.room,{type:'roll'},{rng:()=>.99}),/pronto/);
  await assert.rejects(roomSequenceAction(a.room,{type:'cancel'}),/desfeito/);
  const requestNarration=await roomSequenceAction(a.room,{type:'advance'});assert.equal(requestNarration.sequence.phase,'narrating');
  const settled=await serviceRoomSequence(a.room,opts);assert.equal(settled.sequence,undefined);assert.equal(settled.game.revision,failure.game.revision+1);assert.equal(settled.game.lastRoll.die,1);
  await assert.rejects(openRoom({...b.room,secret:'0'.repeat(64)}));
 }finally{globalThis.fetch=original;}
});


