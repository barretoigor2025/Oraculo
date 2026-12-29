import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,reduce} from '../src/engine.js';
import {prepareStagedTurn,rollNextStage,submitRoundStage,resolveCooperativeRound} from '../src/director.js';
import {createRoom,joinRoom,openRoom,roomAction,inviteFor,roomRoundAction,serviceCooperativeRound,roundEntry,allSubmitted,visibleRoundLines} from '../src/rooms.js';

const plan={mode:'test',steps:[{label:'Discrição',skill:'furtividade',dc:12,requires:[],witnesses:[],witnessesOnFailure:['maira']}]};
const automatic={mode:'automatic',witnesses:['maira'],incident:'none',steps:[]};

test('três jogadores: declarações e dados não mudam a cena; resolução única após todos confirmarem',async()=>{
 const fetch=globalThis.fetch,docs=new Map();let rev=0;
 globalThis.fetch=async(url,opts)=>{
  const u=new URL(url),id=u.pathname.split('/').at(-1),doc=docs.get(id);let status=200,result;
  if(opts.method==='GET'){result=doc||{};if(!doc)status=404;}
  else if(u.searchParams.get('currentDocument.exists')==='false'&&doc||u.searchParams.has('currentDocument.updateTime')&&u.searchParams.get('currentDocument.updateTime')!==doc?.updateTime){status=412;result={};}
  else{result={...JSON.parse(opts.body),updateTime:String(++rev)};docs.set(id,result);}
  return new Response(JSON.stringify(result),{status});
 };
 try{
  const a=await createRoom('Igor','ladrao'),b=await joinRoom(inviteFor(a.room),'Adelson','guerreiro'),c=await joinRoom(inviteFor(a.room),'Lia','mago');
  const first=await roomAction(a.room,{type:'start'}),revision=first.game.revision;
  await Promise.all([a,b,c].map(x=>roomAction(x.room,{type:'ack',revision})));
  await Promise.all([roomRoundAction(a.room,{type:'begin',revision,action:{type:'free',text:'tento me aproximar da moça sem ela perceber'}}),roomRoundAction(b.room,{type:'begin',revision,action:{type:'free',text:'Observo as caixas.'}}),roomRoundAction(c.room,{type:'pass',revision})]);
  const opts={prepareRound:(g,action)=>prepareStagedTurn('k',g,action,{defer:true,request:async()=>action.text.includes('aproximar')?plan:automatic})};
  await serviceCooperativeRound(a.room,opts);await serviceCooperativeRound(a.room,opts);
  let data=(await openRoom(b.room)).data;
  assert.equal(data.game.revision,revision);assert.equal(roundEntry(data,b.room.player).phase,'submitted');assert.equal(roundEntry(data,a.room.player).action,undefined);assert.ok(roundEntry(data,a.room.player).sealed);assert.doesNotMatch(JSON.stringify(roundEntry(data,a.room.player)),/aproximar da moça/);assert.equal(allSubmitted(data),false);
  await roomRoundAction(a.room,{type:'roll'},{rng:()=>.99});
  await assert.rejects(roomRoundAction(a.room,{type:'roll'}),/pronto/);
  data=await roomRoundAction(a.room,{type:'advance'});
  assert.equal(allSubmitted(data),true);assert.equal(data.game.revision,revision);
  assert.equal(roundEntry(data,a.room.player).results[0].roll.die,20);
  const other=(await openRoom(b.room)).data;assert.equal(roundEntry(other,a.room.player).results,undefined);
  const ordered=[b.room.player,a.room.player,c.room.player];let decisions=0;
  const resolveRound=(g,entries)=>resolveCooperativeRound('k',g,entries,{request:async(_,messages)=>{
   if(JSON.parse(messages[1].content).actions){decisions++;return {order:ordered,nextHero:b.room.player};}
   const context=JSON.parse(messages[1].content);
   return {lines:[],memory:{},desfecho:context.action.text.includes('aproximar')?'A aproximação passa despercebida.':'As caixas continuam empilhadas.'};
  }});
  const guest=await serviceCooperativeRound(b.room,{resolveRound});assert.equal(guest.game.revision,revision);assert.equal(decisions,0);
  const result=await serviceCooperativeRound(a.room,{resolveRound});
  assert.equal(decisions,1);assert.equal(result.round,undefined);
  const lines=result.frame.lines,hidden=visibleRoundLines(lines,b.room.player),own=visibleRoundLines(lines,a.room.player);
  assert.match(JSON.stringify(own),/aproximação passa despercebida/);
  assert.doesNotMatch(JSON.stringify(hidden),/aproximar da moça|aproximação passa despercebida|"die":20/);
  assert.doesNotMatch(JSON.stringify(visibleRoundLines(lines,c.room.player)),/Observo as caixas/);
  assert.equal((await openRoom(c.room)).data.game.revision,result.game.revision);
  await serviceCooperativeRound(a.room,{resolveRound});assert.equal(decisions,1);
 }finally{globalThis.fetch=fetch;}
});
test('o mestre pode dar iniciativa a NPC e escolher ordem causal de disputa pelo mesmo objeto',async()=>{
 let s=newGame(createCharacter('Igor','ladrao','i'));s=reduce(s,{type:'addHero',hero:createCharacter('Adelson','ladrao','a')});
 const entries={};
 for(const id of ['i','a']){
  const g={...s,turn:s.party.findIndex(h=>h.id===id)},action={type:'free',text:'Tento pegar o instrumento de cobre que caiu.'};
  const {sequence}=await prepareStagedTurn('k',g,action,{request:async()=>({mode:'test',steps:[{label:'Pegar',skill:'destreza',dc:10,requires:[],witnesses:['maira']}]})});
  rollNextStage(g,sequence,()=>.99);entries[id]=submitRoundStage(g,sequence).sequence;
 }
 const done=await resolveCooperativeRound('k',s,entries,{request:async(_,messages)=>{
  const ctx=JSON.parse(messages[1].content);
  if(ctx.actions)return {order:['a','i'],initiative:{npc:'olmo',to:'hero:i',reacao:'Observa o cais.',fala:'Cuidado com as tábuas.'},nextHero:'a'};
  return {lines:[],memory:{},desfecho:'O instrumento permanece onde a situação permite.'};
 }});
 assert.equal(done.sceneObjects.instrumento.holder,'a');assert.equal(done.log.filter(l=>l.roundResolved&&l.npcAction?.kind==='pickup').length,0);
 assert.equal(done.log.find(l=>l.roundResolved)?.actor?.id,'olmo');
 assert.equal(done.log.filter(l=>l.roundResolved&&l.actionEffect==='picked-up').length,1);
});
