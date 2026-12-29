import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,createCharacter,reduce,validSave} from '../src/engine.js';
import {resolveLiveTurn,directorContext,prepareStagedTurn,planningMessages} from '../src/director.js';
import {describeLine} from '../src/dialogue.js';
const game=()=>newGame(createCharacter('Mag','mago','mag'));
const speak=(text,target='maira')=>({type:'speak',target:'npc:'+target,text});
const auto=(witnesses=['maira','olmo'],attention)=>({mode:'automatic',witnesses,steps:[],incident:'none',...(attention?{attention}:{})});
const notice={object:'instrumento',npc:'maira',intent:'notify'};
const line=(npc,fala,reacao='',acao=null,to='hero:mag')=>({npc,to,reacao,fala,acao});
const reply=(lines=[],memory={},desfecho='')=>({lines,memory,desfecho});
const frame=s=>s.log.filter(l=>l.revision===s.revision);
const pick={kind:'pickup',object:'instrumento'};
const take={type:'free',text:'Pego o instrumento',skill:'destreza'};
test('aviso indireto: a dona recolhe o objeto antes da própria resposta, sem teste ou ação pelo herói',async()=>{
 const s=game(),original=structuredClone(s);
 const a=speak('Ó, isso aí caiu, acho que é seu.');
 let calls=0;
 const next=await resolveLiveTurn('key',s,a,{rng:()=>{throw Error('Não há risco ou dado.');},request:async(_,messages)=>{
  const ctx=JSON.parse(messages[1].content);
  if(++calls===1){
   assert.equal(ctx.scene.objects.instrumento.owner,'npc:maira');
   assert.equal(ctx.scene.objects.instrumento.reachableOnGround,true);
   assert.ok(ctx.scene.objects.instrumento.allowedNpcActions.maira.includes('pickup'));
   // Simula modelo que não preencheu a atenção nova: reconhecimento contextual
   // conservador ainda resolve o aviso inequívoco.
   return auto();
  }
  assert.equal(ctx.scene.objects.instrumento.holder,'npc:maira');
  assert.ok(ctx.officialEvents.some(x=>x.npcAction?.actor==='maira'&&x.npcAction.kind==='pickup'));
  return reply([line('maira','Ah, aí está! Obrigada por avisar.','Suspira de alívio.'),line('olmo','Por pouco não foi parar na água.','Balança a cabeça.',null,'npc:maira')],{maira:{summary:'Mag indicou onde caiu o instrumento. Recuperei-o.'}});
 }});
 assert.deepEqual(s,original);assert.ok(validSave(next));
 assert.equal(next.sceneObjects.instrumento.holder,'npc:maira');
 assert.equal(next.lastRoll,null);
 assert.equal(next.quests.q01,undefined);
 assert.equal(next.party[0].inventory.includes('Instrumento de cobre'),false);
 assert.equal(frame(next).filter(x=>x.actor?.kind==='hero').length,1);
 assert.equal(frame(next).filter(x=>x.npcAction?.kind==='pickup').length,1);
 assert.equal(describeLine(next,frame(next).find(x=>x.npcAction)).actor.id,'maira');
 assert.deepEqual(frame(next).filter(x=>x.source==='groq').map(x=>x.actor.id),['maira','olmo']);
 assert.equal(next.sceneHistory.porto.at(-1).npcActions[0].kind,'pickup');
 const reloaded=JSON.parse(JSON.stringify(next));
 const later=await resolveLiveTurn('key',reloaded,speak('E agora?'),{request:async(_,m)=>JSON.parse(m[1].content).officialEvents?reply([line('maira','Agora posso conferir as marcas.')]):auto()});
 assert.equal(later.sceneObjects.instrumento.holder,'npc:maira');assert.equal(frame(later).filter(x=>x.npcAction?.kind==='pickup').length,0);
});

test('pedido direto não vira obrigação do jogador; resposta silenciosa já é uma resposta válida',async()=>{
 const s=game();let calls=0;
 const result=await prepareStagedTurn('k',s,speak('É tão difícil você mesma pegar aí no chão?'),{request:async()=>++calls===1?auto(['maira'],{...notice,intent:'request_pickup'}):reply([])});
 assert.ok(result.game);assert.equal(result.game.sceneObjects.instrumento.holder,'npc:maira');
 assert.equal(frame(result.game).filter(x=>x.npcAction?.kind==='pickup').length,1);
});

test('barqueiro pode tomar a iniciativa de recolher e entregar ao dono; as ações são sequenciais',async()=>{
 const s=game();let calls=0;
 const next=await resolveLiveTurn('k',s,speak('Você viu o instrumento?', 'olmo'),{request:async()=>++calls===1?auto():reply([
   line('olmo','Vi sim.','Limpa o lodo da borda.',pick,'hero:mag'),
   line('olmo','É seu, não é?','',{kind:'give_npc',object:'instrumento',to:'npc:maira'},'npc:maira'),
   line('maira','É mesmo. Valeu!','Sorri.')
 ])});
 assert.equal(next.sceneObjects.instrumento.holder,'npc:maira');
 assert.deepEqual(frame(next).filter(x=>x.npcAction).map(x=>x.npcAction.kind),['pickup','give_npc']);
 assert.ok(next.socialMemory.olmo);assert.ok(next.socialMemory.maira);
});

test('o aviso de perigo não obriga a tocar no objeto; uma pergunta comum não altera posse',async()=>{
 const s=game();let n=0;
 const warned=await resolveLiveTurn('k',s,speak('Isso caiu, acho que é seu, mas não pegue: pode ser uma armadilha.'),{request:async()=>++n===1?auto(['maira'],notice):reply([line('maira','Vou olhar melhor antes de tocar.','Franze a testa.')])});
 assert.equal(warned.sceneObjects.instrumento.holder,null);assert.deepEqual(warned.sceneObjects.instrumento.cautioned,['maira']);
 n=0;const next=await resolveLiveTurn('k',s,speak('Qual a história desse instrumento?'),{request:async()=>++n===1?auto(['maira']):reply([line('maira','Eu o uso para medir as marés.')])});
 assert.equal(next.sceneObjects.instrumento.holder,null);
});

test('o NPC não pode tomar o objeto do jogador, transferir para ele sem consentimento ou agir fora da cena',async()=>{
 const s=reduce(game(),take,()=>.99),original=structuredClone(s);
 for(const response of [
  reply([line('maira','Obrigada!','',pick)]),
  reply([line('maira','Obrigada!','Pega o instrumento das mãos do mago.')]),
  reply([line('maira','Aqui está.','Entrega o instrumento ao mago.')]),
  reply([line('maira','Aqui está.','',{kind:'give_npc',object:'instrumento',to:'hero:mag'})]),
  reply([line('maira','Obrigada!','O jogador entrega o instrumento.')]),
  reply([line('maira','Obrigada!','',{kind:'pickup',object:'chave_inexistente'})])
 ]){
  let n=0;await assert.rejects(resolveLiveTurn('k',s,speak('Está vendo?'),{request:async()=>++n===1?auto(['maira']):response}));
  assert.deepEqual(s,original);
 }
});

test('oferecer não entrega automaticamente; o jogador pode aceitar deliberadamente',async()=>{
 let s=game();s.sceneObjects.instrumento.holder='npc:maira';let n=0;
 const offered=await resolveLiveTurn('k',s,speak('Posso ver o instrumento?'),{request:async()=>++n===1?auto(['maira']):reply([line('maira','Claro, pode examiná-lo.','',{kind:'offer',object:'instrumento',to:'hero:mag'})])});
 assert.equal(offered.sceneObjects.instrumento.holder,'npc:maira');assert.equal(offered.sceneObjects.instrumento.offeredTo,'mag');
 assert.equal(offered.party[0].inventory.includes('Instrumento de cobre'),false);
 n=0;const accepted=await resolveLiveTurn('k',offered,{type:'free',text:'Aceito o instrumento',skill:'destreza'},{request:async()=>++n===1?auto(['maira']):reply([line('maira','Veja as marcas na borda.')])});
 assert.equal(accepted.sceneObjects.instrumento.holder,'mag');assert.equal(accepted.sceneObjects.instrumento.offeredTo,undefined);
 assert.equal(accepted.party[0].inventory.filter(x=>x==='Instrumento de cobre').length,1);
});

test('consequência da missão e posse do objeto não entram em contradição',()=>{
 let s=game();s.sceneObjects.instrumento.holder='npc:maira';
 const n=reduce(s,{type:'quest',id:'q01',choice:0},()=>0);
 assert.equal(n.sceneObjects.instrumento.holder,'world:cobrador');
 assert.match(directorContext(n,speak('Onde ele está?')).scene.objects.instrumento.state,/confiscado/);
 assert.ok(frame(n).some(l=>l.actionEffect==='confiscated'));
});


test('o gancho da cartógrafa liga o incidente à maré, é persistido e não força missão nem confronto',async()=>{
 const s=game();let n=0;
 const next=await resolveLiveTurn('k',s,speak('O objeto caiu aí.'),{request:async()=>++n===1?auto(['maira'],notice):reply([line('maira','Obrigada!')])});
 assert.equal(next.storyHooks.q01.offered,true);
 const hook=frame(next).find(l=>l.storyHook==='q01');
 assert.match(hook.dialogue.speech,/maré/);assert.match(hook.dialogue.speech,/barqueiro/);assert.equal(next.storyHooks['hunt:docas'].offered,true);assert.match(frame(next).find(l=>l.storyHook==='hunt:docas').dialogue.speech,/caranguejo/);
 assert.equal(next.quests.q01,undefined);assert.equal(next.combat,null);
 const ctx=directorContext(next,speak('Até logo.'));
 assert.equal(ctx.architecture.architect.hookHistory.q01.offered,true);
 assert.ok(ctx.architecture.architect.open.some(q=>q.id==='q01'));
 const farewell=await resolveLiveTurn('k',next,speak('Até logo.'),{request:async(_,m)=>JSON.parse(m[1].content).officialEvents?reply([line('maira','Até logo.')]):auto(['maira'])});
 assert.equal(frame(farewell).filter(l=>l.storyHook).length,0);
 assert.equal(farewell.quests.q01,undefined);
});

test('cumprimento não revela missão; pergunta pertinente ao barqueiro revela pista sem começar combate',async()=>{
 const {leadKnown,huntKey}=await import('../src/leads.js');
 const initial=game();
 assert.equal(leadKnown(initial,'q01'),false);assert.equal(leadKnown(initial,huntKey('docas')),false);
 const greet=await resolveLiveTurn('k',initial,speak('Bom dia, tudo bem?','olmo'),{request:async(_,m)=>JSON.parse(m[1].content).officialEvents?reply([line('olmo','Bom dia! Tudo certo.')]):auto(['olmo'])});
 assert.equal(leadKnown(greet,'q01'),false);assert.equal(leadKnown(greet,huntKey('docas')),false);
 const inquiry=await resolveLiveTurn('k',greet,speak('O que aconteceu com os barcos no cais?','olmo'),{request:async(_,m)=>JSON.parse(m[1].content).officialEvents?reply([line('olmo','Eles ficaram parados aí.')]):auto(['olmo'])});
 assert.equal(leadKnown(inquiry,'q01'),true);assert.equal(leadKnown(inquiry,huntKey('docas')),true);
 assert.ok(frame(inquiry).some(l=>l.storyLeads?.includes('q01')&&l.actor?.id==='olmo'));
 assert.ok(frame(inquiry).some(l=>l.storyLeads?.includes(huntKey('docas'))&&l.actor?.id==='olmo'));
 assert.equal(inquiry.combat,null);assert.equal(inquiry.quests.q01,undefined);
});
test('próximos fios não são conhecidos só por pré-requisito; chegada narra a situação antes da oportunidade',async()=>{
 const {leadKnown}=await import('../src/leads.js');
 const before=reduce(game(),{type:'quest',id:'q01',choice:0},()=>.99);
 assert.equal(leadKnown(before,'q02'),false);assert.equal(leadKnown(before,'q03'),false);
 const arrival=reduce(before,{type:'travel',to:'mercado'});
 assert.equal(leadKnown(arrival,'q02'),true);assert.equal(leadKnown(arrival,'q03'),false);
 assert.ok(frame(arrival).some(l=>l.storyLeads?.includes('q02')&&/cobradores/.test(l.text)));
});

test('regressão do print: nenhuma cartógrafa segura ou aperta o objeto que Gong recolheu',async()=>{
 const s=reduce(newGame(createCharacter('Gong','mago','gong')),{type:'free',text:'Me abaixo e pego o pendante',skill:'destreza'},()=>.99);
 assert.equal(s.sceneObjects.instrumento.holder,'gong');
 const a=speak('O que é esse objeto?');
 const context=directorContext(s,a);
 assert.equal(context.scene.objects.instrumento.holderName,'Gong');
 assert.match(context.scene.objects.instrumento.custody,/exclusivamente em posse de Gong/);
 for(const reaction of [
  'Ombros tensos, ela segura o objeto com mais força na própria mão, os olhos fixos no herói, sem ceder.',
  'Agarra o pendente entre os dedos.',
  'Aperta o instrumento de cobre contra o peito.',
  'Segura-o firmemente.',
  'Ergue o medidor para mostrar as marcas.'
 ]){
  await assert.rejects(resolveLiveTurn('k',s,a,{request:async(_,m)=>JSON.parse(m[1].content).officialEvents?reply([line('maira','É um instrumento de medida das marés.',reaction,null,'hero:gong')]):auto(['maira'])}),/posse|manuseio|mudança/);
 }
 const next=await resolveLiveTurn('k',s,a,{request:async(_,m)=>JSON.parse(m[1].content).officialEvents?reply([line('maira','É um instrumento de medida das marés. Posso recuperá-lo?','Olha atentamente para o instrumento.',null,'hero:gong')]):auto(['maira'])});
 assert.equal(next.sceneObjects.instrumento.holder,'gong');
 assert.equal(next.party[0].inventory.filter(i=>i==='Instrumento de cobre').length,1);
 const returned=await resolveLiveTurn('k',next,{type:'free',text:'Devolvo o pendante para a moça',skill:'destreza'},{request:async(_,m)=>JSON.parse(m[1].content).officialEvents?reply([line('maira','Obrigada!','Segura o objeto na mão.',null,'hero:gong')]):auto(['maira'])});
 assert.equal(returned.sceneObjects.instrumento.holder,'npc:maira');
 assert.ok(!returned.party[0].inventory.includes('Instrumento de cobre'));
});
test('posse persistente segue o herói para outro local e impede uma segunda cópia',()=>{
 let s=reduce(game(),take,()=>.99);
 s=reduce(s,{type:'quest',id:'q01',choice:0},()=>.99);
 s=reduce(s,{type:'travel',to:'mercado'});
 const object=directorContext(s,{type:'free',text:'Examino o objeto'}).scene.objects.instrumento;
 assert.equal(object.holder,'mag');assert.equal(object.location,'mercado');
 s=reduce(s,{type:'free',text:'Largo o instrumento',skill:'destreza'},()=>.99);
 assert.equal(s.sceneObjects.instrumento.holder,null);assert.equal(s.sceneObjects.instrumento.location,'mercado');
 assert.ok(!s.party[0].inventory.includes('Instrumento de cobre'));
});
