// Three responsibilities, one canon. The architect's facts are derived from
// the persistent save; the writer offers possible continuations rather than
// forcing choices; the narrator describes only the resolved scene.
import {campaign} from './campaign.js?v=20261229-5';
import {instrumentState} from './actions.js?v=20261222-5';
import {stage} from './engine.js?v=20261229-5';
import {npcPublicName} from './dialogue.js?v=20261229-5';
export function storyArchitecture(s){
 const available=campaign.quests.filter(q=>q.loc===s.location&&q.requires.every(id=>s.quests[id]?.status==='done'));
 return {
  architect:{pillar:'Construtor / roteirista',premise:campaign.premise,act:campaign.acts[stage(s)-1],location:s.location,clues:s.clues,completed:campaign.quests.filter(q=>s.quests[q.id]?.status==='done').map(q=>({id:q.id,clue:q.clue,outcome:s.quests[q.id].outcome})),open:available.filter(q=>s.quests[q.id]?.status!=='done').map(q=>({id:q.id,npc:q.npc,objective:q.brief,paths:q.choices.map(c=>c.label)})),routes:campaign.locations[s.location].routes.map(id=>({id,name:campaign.locations[id].name,visited:s.visited.includes(id)})),encounters:Object.entries(campaign.hunts).filter(([id,h])=>h.loc===s.location&&!s.hunts?.[id]).map(([id,h])=>({id,intro:h.intro,enemy:h.enemy})),hookHistory:s.storyHooks||{}},
  writer:{rule:'Construa uma cadeia causal entre fato anterior, consequência atual e próximo gancho concreto, sem forçar o jogador. Gancho não é conclusão, nem autorização de combate. Preserve missões pendentes se o jogador se afastar.',opening:s.location==='porto'&&s.quests.q01?.status!=='done'?{object:instrumentState(s).holder,thread:'Instrumento de medição → maré ausente → investigar marcas ou conversar com barqueiros. O caranguejo bloqueia o cais, motivo local para explorar; não conclui a investigação nem é obrigatório.'}:null},
  catalog:{rule:'As fichas de personagens, inimigos e locais são o cânone; não invente recursos nem poderes.'},arena:{rule:'O motor calcula testes, movimento, dano e desfecho; a narração de combate usa apenas os eventos oficiais.'},map:{rule:'A viagem muda a cena e o contexto do Narrador, sem teletransportar ou decidir o destino pelo jogador.'},narrator:{rule:'Mostre o que NPCs e mundo fazem, com fatos observáveis, continuidade de posse, testemunhas e consequências oficiais. Não narre escolhas ou pensamentos do jogador.'}
 };
}
// Critical opening opportunity cannot vanish on a generic thank-you. It is
// offered once, only once the cartographer actually has recovered the item.
export function openingStoryHook(before,next,actor,lines,generated){
 if(next.location!=='porto'||next.quests.q01?.status==='done'||next.storyHooks?.q01||instrumentState(next).holder!=='npc:maira')return null;
 const recovered=instrumentState(before).holder!=='npc:maira'&&[...lines,...generated].some(l=>l.npcAction?.object==='instrumento'||l.actionEffect==='returned');
 if(!recovered)return null;
 const speech=generated.filter(l=>l.actor?.id==='maira').map(l=>l.dialogue?.speech||'').join(' ');
 const meaningful=/(?:mar[ée]|[áa]gua|marca|medir|drenagem)/iu.test(speech)&&/(?:examinar|investigar|olhar|ver|barqueir|medir|descobrir|ajudar|conferir)/iu.test(speech);
 next.storyHooks??={};next.storyHooks.q01={revision:next.revision,location:'porto',npc:'maira',offered:true};
 if(meaningful)return null;
 const reaction='Confere a escala do instrumento, depois olha para os barcos encalhados.';
 const spoken='Obrigada. Este aparelho mede a maré, mas os números não batem com o mapa. Preciso conferir as marcas ou falar com os barqueiros. Se quiser, pode me ajudar a descobrir o que aconteceu.';
 const body=reaction+' “'+spoken+'”';
 return {kind:'fala',source:'engine',storyHook:'q01',revision:next.revision,day:next.day,location:next.location,initiator:actor.id,actor:{kind:'npc',id:'maira'},recipient:{kind:'hero',id:actor.id},actorName:npcPublicName(next,'maira'),recipientName:actor.name,dialogue:{reaction,speech:spoken},body,text:body,witnesses:['maira']};
}
