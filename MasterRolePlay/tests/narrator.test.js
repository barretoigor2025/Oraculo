import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,reduce} from '../src/engine.js';
import {appendNarration,narrationContext,shouldNarrate,narrate} from '../src/ai.js';
import {describeLine} from '../src/dialogue.js';
import {battlePair,paginateText,graphemes} from '../src/presentation.js';
test('prólogo em sete páginas e incidente sem revelar identidade',()=>{
 const s=newGame(createCharacter('Brutus','barbaro','b'));
 assert.equal(s.log.length,8);assert.ok(s.log.every(l=>l.revision===0));
 assert.equal(s.log.filter(l=>l.intro).length,7);assert.ok(s.log.every(l=>!l.text.includes('Maíra Vento-Sal')));
 assert.equal(s.log.some(l=>l.actor?.kind==='hero'),false);
 assert.equal(graphemes('a\u0301').length,1);assert.equal(paginateText('dois três quatro',8).join(' '),'dois três quatro');
});
test('narrador recebe somente fatos públicos e texto não altera o jogo',async()=>{
 const s=newGame(createCharacter('Brutus','barbaro','b'));
 const action={type:'speak',target:'npc:maira',text:'Por que a maré parou?'},next=reduce(s,action),lines=next.log.filter(l=>l.revision===next.revision);
 const ctx=narrationContext(next,action,lines);
 assert.equal(JSON.stringify(ctx).includes('Guardou uma cópia'),false);
 const snapshot=structuredClone(next),npc=appendNarration(next,action,lines,'A água não obedece mais aos sinos.');
 assert.equal(npc.actor.id,'maira');assert.equal(npc.recipient.id,'b');assert.equal(npc.source,'groq');
 assert.equal(next.log.filter(l=>l.revision===next.revision&&l.actor?.kind==='npc').length,1);
 assert.deepEqual({...next,log:[]},{...snapshot,log:[]});
 assert.deepEqual(next.log.filter(l=>l!==npc),snapshot.log.filter(l=>!(l.revision===next.revision&&l.actor?.kind==='npc')));
 assert.equal(shouldNarrate({type:'speak',target:'hero:b'}),false);
 const original=globalThis.fetch;let tries=0;
 globalThis.fetch=async(url,opts)=>{if(url.endsWith('/models'))return new Response(JSON.stringify({data:[{id:'llama-3.3-70b-versatile'},{id:'llama-3.1-8b-instant'}]}));assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');assert.match(opts.headers.Authorization,/Bearer sample/);assert.match(JSON.parse(opts.body).messages[0].content,/O motor resolve/);return ++tries===1?new Response('{}',{status:403}):new Response(JSON.stringify({choices:[{message:{content:'A maré permanece quieta.'}}]}));};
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
 assert.ok(s.log.find(l=>l.revision===s.revision&&l.kind==='acao').roll);
 s=reduce(s,{type:'hunt',id:'docas'});assert.equal(s.log.filter(l=>l.revision===s.revision&&l.roll).length,0);
});

import {cardMotion,mirrorCard} from '../src/presentation.js';
test('cartas de todas as classes, frente a frente, impacto somente com dano real',()=>{
 for(const id of ['guerreiro','mago','ladrao','arqueiro','novico','barbaro']){
  let s=newGame(createCharacter('Herói',id,'h'));s=reduce(s,{type:'hunt',id:'docas'});
  const idle=battlePair(s,describeLine(s,s.log.at(-1)));
  assert.equal(idle.attacker.artId,id);
  assert.equal(mirrorCard(idle.attacker,'right'),false);
  assert.equal(mirrorCard(idle.attacker,'left'),true);
  assert.equal(mirrorCard(idle.target,'left'),true);
  const hit={kind:'combate',actor:{kind:'hero',id:'h'},recipient:{kind:'enemy',id:'caranguejo'},text:'Ataque',roll:{die:20,success:true},damage:9};
  const pair=battlePair(s,describeLine(s,hit));
  assert.equal(cardMotion(pair,pair.attacker,'right'),'strike');
  assert.equal(cardMotion(pair,pair.target,'left'),'impact');
  const miss=battlePair(s,describeLine(s,{...hit,damage:0,roll:{die:1,success:false}}));
  assert.equal(cardMotion(miss,miss.attacker,'right'),'strike');
  assert.equal(cardMotion(miss,miss.target,'left'),'idle');
 }
});
test('ações conjuntas preservam duas cartas e dois resultados independentes',()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));
 s=reduce(s,{type:'addHero',hero:createCharacter('Lia','guerreiro','g')});
 s=reduce(s,{type:'hunt',id:'docas'});
 const line={kind:'combate',text:'Dois aventureiros atacam.',combatActions:[
 {actor:{kind:'hero',id:'b'},recipient:{kind:'enemy',id:'caranguejo'},text:'Machado',roll:{die:17,success:true},damage:8},
 {actor:{kind:'hero',id:'g'},recipient:{kind:'enemy',id:'caranguejo'},text:'Espada',roll:{die:4,success:false},damage:0}
 ]};
 const p=battlePair(s,describeLine(s,line));
 assert.deepEqual(p.attackers.map(a=>a.id),['b','g']);assert.deepEqual(p.targets.map(a=>a.id),['caranguejo']);
 assert.deepEqual(p.actions.map(a=>a.roll.die),[17,4]);
 assert.equal(cardMotion(p,p.target,'left'),'impact');
});


test('resposta estruturada da IA nunca muda participante, turno ou dado e preserva silêncio',()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));
 const action={type:'speak',target:'npc:maira',text:'O que houve?'};
 s=reduce(s,action);const lines=s.log.filter(l=>l.revision===s.revision),before=structuredClone(s);
 assert.equal(appendNarration(s,action,lines,'{"reacao":'),null);
 assert.deepEqual(s,before);
 const npc=appendNarration(s,action,lines,JSON.stringify({reacao:'Olha para o cais.',fala:'Vi algo.',actor:{id:'b'},damage:20}));
 assert.equal(npc.actor.id,'maira');assert.equal(npc.recipient.id,'b');assert.equal(npc.body,'Olha para o cais. “Vi algo.”');
 const displayed=describeLine(s,npc);
 assert.equal(displayed.parts[0].kind,'reaction');assert.equal(displayed.parts[1].kind,'speech');
 assert.deepEqual({...s,log:[]},{...before,log:[]});
});


test('diálogo precedente não vira confronto e a posição é fixa mesmo no contra-ataque',()=>{
 let s=newGame(createCharacter('Mag','mago','h'));s=reduce(s,{type:'hunt',id:'docas'});
 assert.equal(battlePair(s,{kind:'fala',actor:{kind:'npc',id:'maira'},recipient:{kind:'hero',id:'h'}}),null);
 s.combat.positions.h={x:4,y:1};s=reduce(s,{type:'attack'},()=>.85);
 const attack=s.log.findLast(l=>l.kind==='combate'&&l.actor?.kind==='enemy');
 const p=battlePair(s,describeLine(s,attack));
 assert.equal(p.heroes[0].id,'h');assert.equal(p.enemies[0].id,'caranguejo');
 assert.equal(cardMotion(p,p.enemies[0],'right'),'strike');assert.equal(cardMotion(p,p.heroes[0],'left'),'impact');
});
