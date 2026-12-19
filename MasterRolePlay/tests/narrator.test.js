import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,reduce} from '../src/engine.js';
import {appendNarration,narrationContext,shouldNarrate,narrate} from '../src/ai.js';
import {describeLine} from '../src/dialogue.js';
import {battlePair,paginateText,graphemes} from '../src/presentation.js';
test('prólogo em cinco páginas, sem perder palavras ou dividir acentos',()=>{
 const s=newGame(createCharacter('Brutus','barbaro','b'));
 assert.equal(s.log.length,5);assert.ok(s.log.every(l=>l.revision===0));
 assert.ok(s.log.every(l=>paginateText(l.text).length===1));
 assert.equal(graphemes('a\u0301').length,1);assert.equal(paginateText('dois três quatro',8).join(' '),'dois três quatro');
});
test('narrador recebe somente fatos públicos e texto não altera o jogo',async()=>{
 const s=newGame(createCharacter('Brutus','barbaro','b'));
 const action={type:'speak',target:'npc:maira',text:'Por que a maré parou?'},next=reduce(s,action),lines=next.log.filter(l=>l.revision===next.revision);
 const ctx=narrationContext(next,action,lines);
 assert.equal(JSON.stringify(ctx).includes('Guardou uma cópia'),false);
 const snapshot=structuredClone(next),npc=appendNarration(next,action,lines,'A água não obedece mais aos sinos.');
 assert.equal(npc.actor.id,'maira');assert.equal(npc.recipient.id,'b');assert.equal(npc.source,'groq');
 next.log.pop();assert.deepEqual(next,snapshot);
 assert.equal(shouldNarrate({type:'speak',target:'hero:b'}),false);
 const original=globalThis.fetch;let tries=0;
 globalThis.fetch=async(url,opts)=>{assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');assert.match(opts.headers.Authorization,/Bearer sample/);assert.match(JSON.parse(opts.body).messages[0].content,/O motor resolve/);return ++tries===1?new Response('{}',{status:403}):new Response(JSON.stringify({choices:[{message:{content:'A maré permanece quieta.'}}]}));};
 try{assert.equal(await narrate('sample',next,action,lines),'A maré permanece quieta.');assert.equal(tries,2);}finally{globalThis.fetch=original;}
});
test('combate alterna cartas pelo ator real, preserva os dois dados e último golpe',()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));
 s=reduce(s,{type:'hunt',id:'docas'});s.combat.positions.b={x:4,y:1};
 let next=reduce(s,{type:'attack'},()=>.85);
 const events=next.log.filter(l=>l.revision===next.revision&&l.kind==='combate'&&l.roll);
 assert.equal(events.length,2);
 const first=battlePair(next,describeLine(next,events[0])),second=battlePair(next,describeLine(next,events[1]));
 assert.equal(first.attacker.id,'b');assert.equal(first.target.id,'caranguejo');assert.equal(second.attacker.id,'caranguejo');assert.equal(second.target.id,'b');assert.equal(events[0].roll.die,18);assert.equal(events[1].roll.success,true);
 next.combat.enemy.hp=1;next=reduce(next,{type:'attack'},()=>.99);
 assert.equal(next.combat,null);const kill=next.log.findLast(l=>l.kind==='combate'&&l.roll);
 assert.equal(battlePair(next,describeLine(next,kill)).attacker.id,'b');
 
});

test('rolagem anterior não pertence a uma cena sem teste',()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));s=reduce(s,{type:'free',text:'Observar',skill:'percepcao'},()=>.5);
 assert.ok(s.log.find(l=>l.revision===s.revision&&l.kind==='narrador').roll);
 s=reduce(s,{type:'hunt',id:'docas'});assert.equal(s.log.filter(l=>l.revision===s.revision&&l.roll).length,0);
});
