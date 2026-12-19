import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacter,newGame,reduce,activeHero,validSave} from '../src/engine.js';
import {describeLine,speechTargets} from '../src/dialogue.js';

test('fala e resposta NPC conservam emissor/destinatário mesmo depois da passagem de vez',()=>{
 let s=newGame(createCharacter('Brutus','barbaro','b'));
 s=reduce(s,{type:'addHero',hero:createCharacter('Lia','mago','l','feminine')});
 s=reduce(s,{type:'speak',target:'npc:maira',text:'O que ocorreu?'},()=>{throw Error('Fala não rola dados')});
 const [x,y]=s.log.slice(-2).map(l=>describeLine(s,l));
 assert.deepEqual([x.actor.name,x.recipient.name],['Brutus','Maíra Vento-Sal']);
 assert.deepEqual([y.actor.name,y.recipient.name],['Maíra Vento-Sal','Brutus']);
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
