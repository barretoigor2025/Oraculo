import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,reduce,activeHero,validSave} from '../src/engine.js';
import {resolveLiveTurn,directorContext,planningMessages,responseMessages} from '../src/director.js';
const game=()=>newGame(createCharacter('Rui','mago','rui'));
const auto=(witnesses=['maira'])=>({mode:'automatic',skill:null,dc:null,witnesses,incident:'none'});
const tested=(skill,dc,witnesses=['maira'],incident='none')=>({mode:'test',skill,dc,witnesses,incident});
const line=(npc,fala,reacao='Se inclina para a frente.',to='hero:rui')=>({npc,to,reacao,fala});
const answer=(lines=[],memory={},desfecho='')=>({lines,memory,desfecho});
const calls=(...results)=>{let i=0;const contexts=[];const request=async(key,msg)=>{contexts.push(msg);assert.ok(i<results.length,'número de chamadas esperado');return results[i++];};return {request,contexts};};
const speak=text=>({type:'speak',target:'npc:maira',text});
const frame=s=>s.log.filter(l=>l.revision===s.revision);
test('diálogo vivo tem vozes distintas, gesto livre, memória pessoal e testemunhas reais, sem dado trivial',async()=>{
 const s=game(),mock=calls(auto(['maira','olmo']),answer([
  line('maira','Minha irmã conhece mais destas águas do que eu. Sinto falta dela.','Ajeita as cartas com cuidado.'),
  line('olmo','A maré não espera por ninguém, cartógrafa.','Passa a mão pelo queixo.','npc:maira')
 ],{maira:{summary:'Rui perguntou sobre quem ela sente falta.',goal:'Localizar a irmã',attitude:'Curiosa',trust:1,affinity:1},olmo:{summary:'Ouviu a troca.'}}));
 const next=await resolveLiveTurn('key',s,speak('Você tem família?'),{request:mock.request,rng:()=>{throw Error('Conversa trivial não rola dado.');}});
 assert.deepEqual(frame(next).filter(l=>l.source==='groq').map(l=>l.actor.id),['maira','olmo']);
 assert.equal(frame(next).filter(l=>l.actor?.kind==='hero').length,1);
 assert.equal(next.lastRoll,null);
 assert.equal(next.socialMemory.maira.relationships.rui.trust,1);
 assert.equal(next.socialMemory.maira.relationships.rui.affinity,1);
 assert.equal(next.socialMemory.olmo.relationships.rui.trust,0);
 assert.equal(s.socialMemory,undefined);
 assert.equal(next.npcNames.maira,undefined);
 const reloaded=JSON.parse(JSON.stringify(next));
 assert.ok(validSave(reloaded));
 assert.match(planningMessages(reloaded,speak('E sua irmã?'))[0].content,/Rui perguntou sobre quem ela sente falta/);
 const m2=calls(auto(),answer([line('maira','Como eu lhe disse, ela está desaparecida.')],{maira:{summary:'Rui perguntou novamente pela irmã.',trust:1}}));
 const later=await resolveLiveTurn('key',reloaded,speak('E sua irmã?'),{request:m2.request});
 assert.equal(later.socialMemory.maira.relationships.rui.trust,2);
 assert.equal(later.socialMemory.olmo.events.length,1);
 assert.equal(later.socialMemory.maira.events.length,2);
});
test('a IA seleciona perícia e ND antes do dado real; fala difícil não garante consentimento',async()=>{
 const s=game(),mock=calls(tested('influencia',17),answer([line('maira','Não posso lhe entregar as cartas ainda.')],{maira:{trust:-1}}));
 let rolled=0;
 const result=await resolveLiveTurn('key',s,speak('Confie em mim e me entregue todos os seus mapas.'),{request:mock.request,rng:()=>{assert.equal(mock.contexts.length,1);rolled++;return 0;}});
 assert.equal(rolled,1);assert.equal(result.lastRoll.dc,17);assert.equal(result.lastRoll.skill,'influencia');assert.equal(result.lastRoll.success,false);
 assert.equal(frame(result).find(l=>l.actor?.kind==='hero').roll.dc,17);
 assert.match(mock.contexts[1][1].content,/"success":false/);
 assert.equal(result.socialMemory.maira.relationships.rui.trust,-1);
 assert.equal(result.party[0].inventory.length,s.party[0].inventory.length);
});
test('ação livre usa ND contextual, preserva intenção e resolve sem inventar item',async()=>{
 let s=game();
 const action={type:'free',text:'Examino as marcas no cais',skill:'vigor',skillHint:'auto'};
 const mock=calls(tested('percepcao',9,[]),answer([],{},'As marcas mais fundas seguem para a beira do cais.'));
 s=await resolveLiveTurn('key',s,action,{request:mock.request,rng:()=>.99});
 assert.equal(s.lastRoll.skill,'percepcao');assert.equal(s.lastRoll.dc,9);
 assert.equal(frame(s).find(l=>l.kind==='acao').resultText,'As marcas mais fundas seguem para a beira do cais.');
 assert.equal(frame(s).filter(l=>l.actor?.kind==='npc').length,0);
 assert.equal(s.sceneHistory.porto[0].consequence,'As marcas mais fundas seguem para a beira do cais.');
 const impossible=calls({mode:'blocked',skill:null,dc:null,witnesses:[],incident:'none'},answer([],{},'Não há passagem para alcançar a torre a partir do cais.'));
 const next=await resolveLiveTurn('key',s,{type:'free',text:'Teleporto para a torre',skill:'investigar'},{request:impossible.request,rng:()=>{throw Error('não deve rolar');}});
 assert.equal(next.location,'porto');assert.equal(next.lastRoll,null);
 assert.equal(frame(next).find(l=>l.kind==='acao').adjudication.success,false);
});
test('posse da cena, testemunhas e agência ficam protegidas',async()=>{
 const s=game(),a={type:'free',text:'Pego o instrumento que caiu',skill:'destreza'};
 const success=calls(tested('destreza',8),answer([line('maira','Você o encontrou. Posso recuperá-lo?','Olha para o instrumento.')],{maira:{trust:1}}));
 const next=await resolveLiveTurn('key',s,a,{request:success.request,rng:()=>.99});
 assert.equal(next.sceneObjects.instrumento.holder,'rui');
 assert.equal(frame(next).filter(l=>l.actor?.kind==='npc').length,1);
 assert.match(frame(next).find(l=>l.kind==='acao').resultText,/permanece em suas mãos/);
 assert.equal(next.quests.q01,undefined);
 const snapshot=structuredClone(next);
 for(const invalid of [
  answer([line('olmo','Eu ouvi tudo.')]),
  answer([line('maira','Obrigada por devolver o instrumento!')]),
  answer([line('maira','Obrigada!','Rui entrega o instrumento.')]),
  answer([line('maira','Claro.','Você entrega o instrumento.')])
 ]){
  const bad=calls(auto(),invalid);
  await assert.rejects(resolveLiveTurn('key',next,speak('Está feliz?'),{request:bad.request}));
  assert.deepEqual(next,snapshot);
 }
 const stealth=calls(tested('agilidade',10,[]),answer([], {maira:{trust:2}},'O gesto discreto passa sem chamar atenção.'));
 const hidden=await resolveLiveTurn('key',next,{type:'free',text:'Escondo discretamente a mão no manto',skill:'agilidade'},{request:stealth.request,rng:()=>.99});
 assert.deepEqual(hidden.socialMemory,next.socialMemory);
});
test('agressão pública e magia são incidentes reais; IA não pode ignorar as consequências',async()=>{
 const s=game(),mock=calls(tested('investigar',13,['maira','olmo'],'assault'),answer([line('maira','Pare! O que foi isso?','Recua bruscamente.'),line('olmo','Guardas!','Ergue a voz.')],{maira:{fear:2,trust:-2}},'O clarão atrai a atenção do cais.'));
 const next=await resolveLiveTurn('key',s,{type:'free',text:'Lanço uma magia contra um homem no cais',skill:'investigar'},{request:mock.request,rng:()=>.99});
 assert.equal(next.combat.enemy.id,'guarda_local');assert.equal(next.incidents.length,1);
 assert.equal(next.socialMemory.maira.relationships.rui.fear,2);assert.equal(next.socialMemory.maira.relationships.rui.trust,-2);
 assert.ok(frame(next).some(l=>l.kind==='combate'));assert.ok(frame(next).some(l=>l.actor?.id==='olmo'));
});
test('não inventa jogador; conversas entre jogadores passam a vez e podem ter NPC testemunha',async()=>{
 let s=reduce(game(),{type:'addHero',hero:createCharacter('Lia','guerreiro','lia')});
 const mock=calls(auto(['olmo']),answer([line('olmo','Ouvi algo sobre as travessias.','Inclina a cabeça.')]));
 const next=await resolveLiveTurn('key',s,{type:'speak',target:'hero:lia',text:'Lia, precisamos de um barco.'},{request:mock.request});
 assert.equal(activeHero(next).id,'lia');assert.equal(frame(next).filter(l=>l.actor?.kind==='hero').length,1);assert.equal(frame(next).find(l=>l.source==='groq').recipient.id,'rui');
 assert.ok(!next.socialMemory.maira);assert.ok(next.socialMemory.olmo);
});
test('erro da IA não grava tentativa nem consome recurso/turno',async()=>{
 const s=game(),snapshot=structuredClone(s);
 await assert.rejects(resolveLiveTurn('key',s,speak('Oi'),{request:async()=>{throw Error('Groq indisponível');}}),/indisponível/);
 assert.deepEqual(s,snapshot);
 const malformed=calls(tested('carisma',999),answer([]));
 await assert.rejects(resolveLiveTurn('key',s,speak('Oi'),{request:malformed.request}),/teste inválido/);
 assert.deepEqual(s,snapshot);
});

test('testemunhas dependem do resultado real de furtividade, não só da intenção',async()=>{
 const s=game(),a={type:'free',text:'Tento examinar discretamente o cais sem chamar atenção',skill:'agilidade'};
 const plan={...tested('agilidade',14,[]),witnessesOnFailure:['olmo']};
 const yes=calls(plan,answer([],{},'As tábuas revelam marcas sem chamar atenção.'));
 const success=await resolveLiveTurn('key',s,a,{request:yes.request,rng:()=>.99});
 assert.deepEqual(success.sceneHistory.porto[0].witnesses,[]);
 assert.equal(success.socialMemory.olmo,undefined);
 const no=calls(plan,answer([line('olmo','O que procura aí?','Ergue uma sobrancelha.')],{olmo:{respect:-1}},'Uma tábua range alto; o barqueiro percebe o ruído.'));
 const failure=await resolveLiveTurn('key',s,a,{request:no.request,rng:()=>0});
 assert.equal(failure.lastRoll.success,false);assert.deepEqual(failure.sceneHistory.porto[0].witnesses,['olmo']);
 assert.equal(failure.socialMemory.olmo.events.length,1);assert.equal(failure.socialMemory.maira,undefined);
 assert.equal(failure.npcMemory.olmo.events.length,1);
});
