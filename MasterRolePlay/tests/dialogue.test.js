import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacter,newGame,reduce,activeHero,validSave} from '../src/engine.js';
import {describeLine,speechTargets} from '../src/dialogue.js';

test('fala e resposta NPC conservam emissor/destinatário mesmo depois da passagem de vez',()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));
 s=reduce(s,{type:'addHero',hero:createCharacter('Lia','mago','l','feminine')});
 s=reduce(s,{type:'speak',target:'npc:maira',text:'O que ocorreu?'},()=>{throw Error('Fala não rola dados')});
 const [x,y]=s.log.slice(-2).map(l=>describeLine(s,l));
 assert.deepEqual([x.actor.name,x.recipient.name],['Brutus','Mulher dos mapas']);
 assert.deepEqual([y.actor.name,y.recipient.name],['Mulher dos mapas','Brutus']);
 assert.equal(activeHero(s).id,'l');assert.ok(validSave(s));
});
test('dirigir-se a outro jogador passa a vez sem resposta fabricada; NPC ausente e alvo próprio recusados',()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));
 s=reduce(s,{type:'addHero',hero:createCharacter('Lia','mago','l')});
 assert.ok(speechTargets(s,'b').some(t=>t.value==='hero:l'));
 assert.throws(()=>reduce(s,{type:'speak',target:'hero:b',text:'Olá'}),/Destinatário/);
 assert.throws(()=>reduce(s,{type:'speak',target:'npc:corven',text:'Olá'}),/Destinatário/);
 const count=s.log.length;
 s=reduce(s,{type:'speak',target:'hero:l',text:'Qual caminho?'});
 assert.equal(s.log.length,count+1);assert.equal(activeHero(s).id,'l');
 const x=describeLine(s,s.log.at(-1));assert.equal(x.actor.name,'Brutus');assert.equal(x.recipient.name,'Lia');
 s=reduce(s,{type:'pass'});assert.equal(activeHero(s).id,'b');
 s=reduce(s,{type:'free',text:'examino o barco',skill:'investigar'},()=>.9);
 const a=s.log.findLast(l=>l.kind==='acao');assert.equal(describeLine(s,a).actor.name,'Brutus');assert.equal(activeHero(s).id,'l');
});


import {npcReply,replyBody,storyParts} from '../src/dialogue.js';
import {paginateParts} from '../src/presentation.js';
test('reação e fala têm cores semânticas separadas, aspas e nome sem duplicação',()=>{
 const reply=npcReply('{"reacao":"Maíra Vento-Sal cruza os braços.","fala":"Ainda não sei o que houve."}','Maíra Vento-Sal');
 assert.deepEqual(reply,{reaction:'Cruza os braços.',speech:'Ainda não sei o que houve.'});
 const parts=storyParts(replyBody(reply),'fala',{kind:'npc'},reply);
 assert.deepEqual(parts,[{kind:'reaction',text:'Cruza os braços. '},{kind:'speech',text:'“Ainda não sei o que houve.”'}]);
 const pages=paginateParts(parts,22);
 assert.equal(pages.map(p=>p.text).join(' '),replyBody(reply));
 assert.ok(pages.at(-1).parts.every(p=>p.kind==='speech'));
 assert.deepEqual(storyParts('“Olá, amigo.”','fala',{kind:'hero'}),[{kind:'speech',text:'“Olá, amigo.”'}]);
 const silence=npcReply('{"reacao":"Recua em silêncio.","fala":""}','Maíra Vento-Sal');
 assert.deepEqual(storyParts(replyBody(silence),'fala',{kind:'npc'},silence),[{kind:'reaction',text:'Recua em silêncio.'}]);
 assert.equal(npcReply('{"reacao":42,"fala":"Oi"}','Maíra'),null);
 assert.deepEqual(npcReply('Cruza os braços. “Não sei.”','Maíra'),{reaction:'Cruza os braços.',speech:'Não sei.'});
 assert.equal(storyParts('Não sei.','fala',{kind:'npc'})[0].kind,'speech');
});

import {npcPublicName,maskNpcNames,learnNpcName,isNameQuestion} from '../src/dialogue.js';
import {appendNarration} from '../src/ai.js';
test('nomes só são revelados quando o NPC os pronuncia numa apresentação',()=>{
 let s=newGame(createCharacter('Lyle','mago','l'));
 assert.equal(npcPublicName(s,'maira'),'Mulher dos mapas');assert.equal(speechTargets(s,'l')[0].name,'Mulher dos mapas');
 assert.equal(maskNpcNames(s,'Maíra Vento-Sal e Olmo'),'Mulher dos mapas e Barqueiro');
 s=reduce(s,{type:'speak',target:'npc:maira',text:'Oi!'});assert.equal(npcPublicName(s,'maira'),'Mulher dos mapas');
 assert.ok(isNameQuestion('Como você se chama?'));
 const action={type:'speak',target:'npc:maira',text:'Qual é seu nome?'};
 s=reduce(s,action);assert.equal(npcPublicName(s,'maira'),'Maíra Vento-Sal');
 const lines=s.log.filter(l=>l.revision===s.revision);
 assert.equal(describeLine(s,lines[0]).recipient.name,'Mulher dos mapas');
 assert.equal(describeLine(s,lines[1]).actor.name,'Mulher dos mapas');
 assert.equal(lines[1].nameRevealed,'Maíra Vento-Sal');
 const refused=appendNarration(s,action,lines,'{"reacao":"Olha desconfiada.","fala":"Prefiro não dizer."}');
 assert.equal(npcPublicName(s,'maira'),'Mulher dos mapas');assert.equal(refused.nameRevealed,undefined);
 s=reduce(s,action);const next=s.log.filter(l=>l.revision===s.revision);
 const reply=appendNarration(s,action,next,'{"reacao":"Assente.","fala":"Me chamo Maíra."}');
 assert.equal(npcPublicName(s,'maira'),'Maíra');assert.equal(reply.nameRevealed,'Maíra');assert.ok(!reply.body.includes('Vento-Sal'));
 assert.equal(maskNpcNames(s,'Maíra Vento-Sal encontrou Olmo.'),'Maíra encontrou Barqueiro.');
 const cloned=JSON.parse(JSON.stringify(s));assert.equal(npcPublicName(cloned,'maira'),'Maíra');
 assert.equal(learnNpcName(s,'olmo','Conheço Olmo de vista.',s.revision),null);
});
