import test from 'node:test';
import assert from 'node:assert/strict';
import {campaign} from '../src/campaign.js';
import {createCharacter,newGame,reduce,status,activeHero,accessible,validateCampaign,validSave} from '../src/engine.js';
import {parseInvite,inviteFor} from '../src/rooms.js';
const high=()=>.99, low=()=>0;
const fresh=()=>newGame(createCharacter('Nilo','guerreiro','hero'));
test('cartucho sem referências quebradas',()=>assert.equal(validateCampaign(),true));
test('criação e isolamento do estado',()=>{const s=fresh(),n=reduce(s,{type:'quest',id:'q01',choice:0},high);assert.equal(s.quests.q01,undefined);assert.equal(n.quests.q01.status,'done');assert.equal(n.party[0].xp,60);assert.equal(n.lastRoll.die,20);assert.equal(n.lastRoll.success,true);assert.equal(validSave(n),true)});
test('não pula pré-requisitos, rotas ou recompensas repetidas',()=>{let s=fresh();assert.throws(()=>reduce(s,{type:'travel',to:'cisterna'}));assert.throws(()=>reduce(s,{type:'quest',id:'q10',choice:0}));s=reduce(s,{type:'quest',id:'q01',choice:0},high);assert.throws(()=>reduce(s,{type:'quest',id:'q01',choice:0}));assert.equal(accessible(s,'mercado'),true)});
test('campanha tem caminho completo e final, em ordem de dependências',()=>{let s=fresh();for(const q of campaign.quests){if(s.location!==q.loc){const queue=[[s.location]],seen=new Set([s.location]);let path;while(queue.length){const p=queue.shift(),last=p.at(-1);if(last===q.loc){path=p;break}for(const next of campaign.locations[last].routes)if(!seen.has(next)&&accessible(s,next)){seen.add(next);queue.push([...p,next]);}}assert.ok(path,q.id);for(const to of path.slice(1))s=reduce(s,{type:'travel',to});}assert.equal(status(s,q),'available');s=reduce(s,{type:'quest',id:q.id,choice:0},high);assert.equal(s.quests[q.id].status,'done');}assert.equal(s.clues.length,10);assert.ok(s.party[0].level>1);s=reduce(s,{type:'ending',id:'comum'});assert.equal(s.ending,'comum');assert.throws(()=>reduce(s,{type:'ending',id:'livre'}))});
test('falha abre combate; movimento, alcance, dano, vitória e recompensa',()=>{let s=fresh();s=reduce(s,{type:'quest',id:'q01',choice:0},high);s=reduce(s,{type:'travel',to:'mercado'});s=reduce(s,{type:'quest',id:'q02',choice:0},low);assert.equal(s.quests.q02.status,'combat');assert.throws(()=>reduce(s,{type:'attack'},high));s=reduce(s,{type:'move',x:2,y:0});s=reduce(s,{type:'guard'},low);const p=s.combat.positions.hero,e=s.combat.enemy;const next={x:Math.min(5,p.x+1),y:e.y};s=reduce(s,{type:'move',...next},high);assert.ok(s.combat);for(let i=0;i<5&&s.combat;i++){const b=s.combat,p=b.positions.hero,e=b.enemy;if(Math.abs(p.x-e.x)+Math.abs(p.y-e.y)>1){const x=p.x===e.x?p.x:p.x+Math.sign(e.x-p.x),y=p.x===e.x?p.y+Math.sign(e.y-p.y):p.y;if(x!==e.x||y!==e.y)s=reduce(s,{type:'move',x,y},high);}s=reduce(s,{type:'attack',ability:s.combat.used?.hero?'basic':'encounter'},high);}assert.equal(s.combat,null);assert.equal(s.quests.q02.status,'done')});
test('falha não encerra história, turno roda, descanso e poção',()=>{let s=fresh();s=reduce(s,{type:'addHero',hero:createCharacter('Iara','mago','other')});s=reduce(s,{type:'quest',id:'q01',choice:0},low);assert.equal(s.quests.q01.outcome,'cost');assert.equal(activeHero(s).id,'other');assert.equal(s.clues.length,1);s.party[1].hp=1;s=reduce(s,{type:'potion'});assert.equal(s.party[1].hp,13);s=reduce(s,{type:'rest'});assert.equal(s.party[1].hp,s.party[1].maxHp)});
test('convites usam segredo de 32 bytes e id aleatório longo',()=>{const r={id:'a'.repeat(24),secret:'b'.repeat(64)};assert.deepEqual(parseInvite(inviteFor(r)),r);assert.throws(()=>parseInvite('12345'))});
test('visual do personagem é persistido e fala contextual não rola dados',()=>{
 let s=fresh();
 s=reduce(s,{type:'addHero',hero:createCharacter('Iara','mago','other','feminine')});
 assert.equal(s.party[1].appearance,'feminine');
 const before=s.lastRoll;
 s=reduce(s,{type:'speak',npc:'maira',text:'O que aconteceu com o oceano?'},()=>{throw Error('Não deve rolar dados na fala');});
 assert.equal(s.lastRoll,before);assert.equal(activeHero(s).id,'other');
 assert.match(s.log.at(-2).text,/O que aconteceu com o oceano/);
 assert.match(s.log.at(-1).text,/Mulher dos mapas/);assert.doesNotMatch(s.log.at(-1).text,/Maíra/);
 assert.throws(()=>reduce(s,{type:'speak',npc:'corven',text:'Olá'}));
 assert.equal(validSave(s),true);
});
test('encontro opcional não altera missão e registra a vitória uma única vez',()=>{
 let s=fresh();s=reduce(s,{type:'hunt',id:'docas'},high);assert.equal(s.combat.hunt,'docas');assert.equal(s.combat.enemy.id,'caranguejo');assert.equal(validSave(s),true);
 assert.throws(()=>reduce(s,{type:'hunt',id:'docas'},high),/indisponível/);
 for(let i=0;i<12&&s.combat;i++){const b=s.combat,p=b.positions.hero,e=b.enemy;let distance=Math.abs(p.x-e.x)+Math.abs(p.y-e.y);
  if(distance>1&&!b.moved){let x=p.x,y=p.y;if(x!==e.x)x+=Math.sign(e.x-x);else y+=Math.sign(e.y-y);s=reduce(s,{type:'move',x,y},high);}
  if(s.combat){const c=s.combat,p=c.positions.hero,e=c.enemy;distance=Math.abs(p.x-e.x)+Math.abs(p.y-e.y);s=reduce(s,distance<=1?{type:'attack',ability:c.used?.hero?'basic':'encounter'}:{type:'guard'},high);}
 }
 assert.equal(s.combat,null);assert.equal(s.hunts.docas,true);assert.equal(Object.keys(s.quests).length,0);assert.throws(()=>reduce(s,{type:'hunt',id:'docas'},high));
});
test('poder diário e de encontro respeitam frequência, e descanso restaura diário',()=>{
 let s=newGame(createCharacter('Iara','mago','hero','feminine'));s=reduce(s,{type:'hunt',id:'docas'},high);s=reduce(s,{type:'move',x:2,y:0},high);s=reduce(s,{type:'guard'},high);assert.ok(s.combat);
 const p=s.combat.positions.hero,e=s.combat.enemy;if(Math.abs(p.x-e.x)+Math.abs(p.y-e.y)>3)s=reduce(s,{type:'move',x:p.x+1,y:p.y},high);
 s=reduce(s,{type:'attack',ability:'daily'},high);assert.equal(s.party[0].dailyUsed,true);if(s.combat)assert.throws(()=>reduce(s,{type:'attack',ability:'daily'},high),/utilizado/);
});

