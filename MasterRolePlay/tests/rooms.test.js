import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,openRoom,roomAction,inviteFor,finalizeNarration,everyoneSeen} from '../src/rooms.js';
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
  const next=await roomAction(a.room,{type:'quest',id:'q01',choice:0},{narrator:async()=> 'Os moradores observam.'});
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
 
 
  await assert.rejects(openRoom({...b.room,secret:'0'.repeat(64)}));
 }finally{globalThis.fetch=original;}
});

