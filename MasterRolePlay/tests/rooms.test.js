import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoom,joinRoom,openRoom,roomAction,inviteFor} from '../src/rooms.js';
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
  const a=await createRoom('Nilo','guerreiro');const invite=inviteFor(a.room);
  assert.equal(a.data.started,false);
  assert.equal(JSON.stringify([...db.values()]).includes('Nilo'),false);
  const b=await joinRoom(invite,'Lia','mago');
  assert.equal(b.data.game.party.length,2);
  await assert.rejects(roomAction(b.room,{type:'start'}),/anfitrião/);
  await roomAction(a.room,{type:'start'});
  await assert.rejects(roomAction(b.room,{type:'quest',id:'q01',choice:0}),/turno/);
  const next=await roomAction(a.room,{type:'quest',id:'q01',choice:0});
  assert.equal(next.game.turn,1);
  const loaded=await openRoom(b.room);assert.equal(loaded.data.game.quests.q01.status,'done');
  await assert.rejects(openRoom({...b.room,secret:'0'.repeat(64)}));
 }finally{globalThis.fetch=original;}
});
