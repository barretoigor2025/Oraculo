import {leadKnown,revealLead,huntKey,openQuests,arrivalLeads,undiscoveredHunts} from './leads.js?v=20261229-7';
// Three responsibilities, one canon. The architect's facts are derived from
// the persistent save; the writer offers possible continuations rather than
// forcing choices; the narrator describes only the resolved scene.
import {campaign} from './campaign.js?v=20261229-7';
import {instrumentState} from './actions.js?v=20261229-7';
import {stage} from './engine.js?v=20270103-1';
import {npcPublicName} from './dialogue.js?v=20261229-7';
// The authored story the live master must understand. This is private canon:
// it guides foreshadowing and coherence, but it is NOT knowledge of the party
// or of any NPC. Disclosure happens only through evidence the party earned
// (clues, discovered leads, completed quests) and through what a present NPC
// plausibly knows. Compact on purpose: it rides along on every master call.
const VOICE={
 narrator:'Português brasileiro literário e direto, sem arcaísmo nem floreio vazio. Frases curtas quando a cena pede tensão; uma imagem sensorial precisa (sal, cobre, lodo, sino calado, água que não veio) vale mais que três metáforas.',
 sceneFormula:'fato observável → custo humano concreto → sinal do mistério maior → deixa jogável. Nem toda cena precisa dos quatro; conversa comum vive na voz do NPC, sem narração por cima.',
 motifs:['sinos que calam','âmbar','cobre','maré ausente','sal e lodo','válvulas e engrenagens','marcas de água','filas por uma jarra'],
 themes:['água como poder','conhecimento compartilhado contra monopólio','ordem contra liberdade','música e mecanismo como herança','o custo humano da escassez'],
 avoid:'Nada de metáfora em tudo, provérbio, profecia, anúncio de missão como sistema ou resumo da história para o jogador. O toque aparece em detalhe, consequência e retorno de pista antiga.'
};
const ACT_TONE=['Mistério local: algo está errado no cais e nas medidas; o custo humano aparece em filas, barcos presos e preço da jarra.','O preço da água: escolhas entre facções, provas que incomodam e gente pagando pela escassez.','A última badalada: coalizão, responsabilidade pública e o destino da rede de águas.'];
const questStatus=(s,q)=>s.quests[q.id]?.status||(q.requires.every(id=>s.quests[id]?.status==='done')?'available':'locked');
function canon(s){
 const act=stage(s);
 return {
  title:campaign.title,world:campaign.world,premise:campaign.premise,acts:campaign.acts,currentAct:campaign.acts[act-1],actTone:ACT_TONE[act-1],
  dramaticQuestion:'Quem controla a água quando os sinos calam — e a que preço para quem tem sede?',
  privateTruth:'A seca não é só natural: há drenagem clandestina ligada a selos, contratos e ao controle da cisterna. Nunca dito de uma vez; emerge por evidências na ordem da campanha (rota, contrato, afinação, testemunhos, registros). Antes da prova, só sinais: marcas que não batem, válvulas transportadas, relatórios que não fecham, medo de falar.',
  factions:Object.fromEntries(Object.entries(campaign.factions).map(([id,f])=>[id,{name:f.name,description:f.description,reputation:s.rep[id]}])),
  membership:s.membership?campaign.factions[s.membership].name:null,
  atlas:Object.fromEntries(Object.entries(campaign.locations).map(([id,l])=>[id,{name:l.name,area:l.area,routes:l.routes,visited:s.visited.includes(id),...(id===s.location||campaign.locations[s.location].routes.includes(id)?{description:l.desc}:{})}])),
  // Future beats stay skeletal: the master knows where the story goes, but
  // briefs and clues only enter once the party actually discovered them.
  questChain:campaign.quests.map(q=>{
   const status=questStatus(s,q),known=leadKnown(s,q.id)||status==='done'||status==='combat';
   return {id:q.id,act:q.act,location:q.loc,name:q.name,status,discovered:known,...(status==='done'?{}:{requires:q.requires}),
    ...(known?{brief:q.brief}:{}),
    ...(status==='done'?{clue:q.clue,choice:s.quests[q.id].choice,outcome:s.quests[q.id].outcome}:{})};
  }),
  endings:act===3||s.quests.q10?.status==='done'
   ?campaign.endings.map(e=>({id:e.id,name:e.name,description:e.desc,need:e.need}))
   :'Três desfechos possíveis dependem de reputação e coalizão; não antecipe nenhum.'
 };
}
function disclosure(s){
 const discovered=campaign.quests.filter(q=>leadKnown(s,q.id)&&s.quests[q.id]?.status!=='done').map(q=>q.id);
 return {
  knownToParty:{clues:s.clues,completedQuests:campaign.quests.filter(q=>s.quests[q.id]?.status==='done').map(q=>q.id),discoveredLeads:discovered,visited:s.visited},
  rule:'Cânone privado (verdade central, missões futuras, segredos) é só do mestre: não é conhecimento do jogador nem dos NPCs. Revele por evidência jogável e na medida do que foi descoberto; o que ainda não foi descoberto pode aparecer apenas como sinal observável no mundo, nunca como objetivo anunciado, nome revelado ou solução entregue. NPC só sabe o que o dossiê dele e o que ele testemunhou permitem.'
 };
}
export function storyArchitecture(s){
 const available=campaign.quests.filter(q=>q.loc===s.location&&q.requires.every(id=>s.quests[id]?.status==='done'));
 const open=available.filter(q=>s.quests[q.id]?.status!=='done').map(q=>({id:q.id,npc:q.npc,objective:q.brief,paths:q.choices.map(c=>c.label),discovered:leadKnown(s,q.id)}));
 const encounters=Object.entries(campaign.hunts).filter(([id,h])=>h.loc===s.location&&!s.hunts?.[id]).map(([id,h])=>({id,intro:h.intro,enemy:h.enemy,discovered:leadKnown(s,huntKey(id))}));
 return {
  canon:canon(s),voice:VOICE,disclosure:disclosure(s),
  storyState:{act:stage(s),day:s.day,location:s.location,clues:s.clues,reputation:s.rep,
   openThreads:open.filter(q=>q.discovered).map(q=>q.id),
   localCircumstances:open.filter(q=>!q.discovered).map(q=>q.id),
   localEncounters:encounters.map(e=>({id:e.id,discovered:e.discovered})),
   routes:campaign.locations[s.location].routes.map(id=>({id,name:campaign.locations[id].name,visited:s.visited.includes(id)}))},
  architect:{pillar:'Construtor / roteirista',act:campaign.acts[stage(s)-1],location:s.location,open,encounters,hookHistory:s.storyHooks||{}},
  writer:{rule:'Construa uma cadeia causal entre fato anterior, consequência atual e próximo gancho concreto, sem forçar o jogador. Faça pistas e escolhas antigas voltarem como detalhe reconhecível. Gancho não é conclusão, nem autorização de combate. Preserve missões pendentes se o jogador se afastar.',opening:s.location==='porto'&&s.quests.q01?.status!=='done'?{object:instrumentState(s).holder,thread:'Instrumento de medição → maré ausente → investigar marcas ou conversar com barqueiros. O caranguejo bloqueia o cais, motivo local para explorar; não conclui a investigação nem é obrigatório.'}:null},
  catalog:{rule:'As fichas de personagens, inimigos e locais são o cânone; não invente recursos nem poderes.'},arena:{rule:'O motor calcula testes, movimento, dano e desfecho; a narração de combate usa apenas os eventos oficiais.'},map:{rule:'A viagem muda a cena e o contexto do Narrador, sem teletransportar ou decidir o destino pelo jogador.'},narrator:{rule:'Mostre o que NPCs e mundo fazem, com fatos observáveis, continuidade de posse, testemunhas e consequências oficiais. Não narre escolhas ou pensamentos do jogador. Dê o toque da história pelo detalhe sensorial, pelo custo humano e pelo retorno de uma pista — na voz de VOICE, sem discurso.'}
 };
}
// Compact beat for mid-sequence stage narration, which must keep the story
// touch without re-sending the whole canon on every rolled stage.
export function storyBeat(s){
 const act=stage(s);
 return {act:campaign.acts[act-1],actTone:ACT_TONE[act-1],location:campaign.locations[s.location].name,
  clues:s.clues,openThreads:campaign.quests.filter(q=>leadKnown(s,q.id)&&s.quests[q.id]?.status!=='done').map(q=>q.name),
  voice:VOICE.narrator,sceneFormula:VOICE.sceneFormula,motifs:VOICE.motifs,
  disclosure:'Não revele cânone privado, nomes não apresentados nem a solução; só consequência observável e, se couber, um sinal do mistério.'};
}
// Lead discovery follows delivered, in-world facts. A greeting, vague thanks,
// or unrelated test is never interpreted as discovering a quest.
const normalize=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const meaningfulQ01=text=>{
 const t=normalize(text);
 return /mare|agua|marca|medir|medicao/.test(t)&&/barqueir|medir|marcas|mapas|medicao|conferir|nivel|nao subiu|nao bate|instrumento/.test(t);
};
const meaningfulCrab=text=>{
 const t=normalize(text);
 return /caranguejo/.test(t)&&/cais|portao|passagem|barcos|embarcac|pescador/.test(t);
};
const spokenLine=(next,actor,npc,reaction,speech)=>{
 const body=[reaction,'“'+speech+'”'].filter(Boolean).join(' ');
 return {kind:'fala',source:'engine',storyHook:true,revision:next.revision,day:next.day,location:next.location,initiator:actor.id,actor:{kind:'npc',id:npc},recipient:{kind:'hero',id:actor.id},actorName:npcPublicName(next,npc),recipientName:actor.name,dialogue:{reaction,speech},body,text:body,witnesses:[npc]};
};
function register(s,key,event){
 if(revealLead(s,key,event)){event.storyHook=event.storyHook===true?key:event.storyHook||key;return true;}
 return false;
}
export function narrativeLeads(before,next,actor,a,plan,lines,generated){
 if(next.combat||next.ending)return [];
 const extra=[],intent=normalize(a.text),direct=a.type==='speak'?(a.target||'npc:'+a.npc):a.type==='talk'?'npc:'+a.npc:null;
 if(next.location==='porto'){
  // Meaningful speech by someone who actually knows the port is valid evidence.
  for(const l of generated.filter(l=>['maira','olmo'].includes(l.actor?.id)&&l.recipient?.kind==='hero')){
   const speech=l.dialogue?.speech||'';
   if(meaningfulQ01(speech))register(next,'q01',l);
   if(meaningfulCrab(speech))register(next,huntKey('docas'),l);
  }
  const recovered=instrumentState(before).holder!=='npc:maira'&&instrumentState(next).holder==='npc:maira'&&[...lines,...generated].some(l=>l.npcAction?.object==='instrumento'||l.actionEffect==='returned');
  if(recovered&&(!leadKnown(next,'q01')||!leadKnown(next,huntKey('docas')))){
   const thank=generated.some(l=>l.actor?.id==='maira'&&/obrigad|valeu/i.test(l.dialogue?.speech||''))?'':'Obrigada. ';
   if(!leadKnown(next,'q01')){
    const l=spokenLine(next,actor,'maira','Mostra a escala do instrumento.',thank+'Olha esta marca. A maré devia ter subido até aqui. O barqueiro ali pode contar o que viu dos barcos.');
    register(next,'q01',l);extra.push(l);
   }
   if(!leadKnown(next,huntKey('docas'))){
    const l=spokenLine(next,actor,'maira','Aponta para o portão do cais.','Se for por ali, cuidado. Um caranguejo enorme bloqueou a passagem até os barcos. Os pescadores me avisaram.');
    register(next,huntKey('docas'),l);extra.push(l);
   }
  }
  // The player can learn the same information in a conversation instead of
  // returning the object. Don't turn unrelated chat into a quest marker.
  const portQuestion=/mare|agua|barcos|embarcac|cais|portao|passagem|caranguejo|o que aconteceu no porto/.test(intent);
  if(direct==='npc:olmo'&&portQuestion&&a.type==='speak'&&!next.incidents?.some(e=>e.revision===next.revision&&e.aggressive)&&!generated.some(l=>l.actor?.id==='olmo'&&/nao quero falar|nao vou falar|deixe-me|me deixe|vai embora|nao te devo/.test(normalize(l.dialogue?.speech)))){
   if(!leadKnown(next,'q01')&&/mare|agua|barcos|embarcac/.test(intent)){
    const l=spokenLine(next,actor,'olmo','Olha para os barcos parados.','A água devia ter voltado faz horas. Os barcos ficaram presos no lodo. A mulher dos mapas tá tentando entender por quê.');register(next,'q01',l);extra.push(l);
   }
   if(!leadKnown(next,huntKey('docas'))&&/cais|portao|passagem|caranguejo|barcos|embarcac/.test(intent)){
    const l=spokenLine(next,actor,'olmo','Aponta na direção do portão.','Se for pro portão, cuidado. Tem um caranguejo enorme no caminho dos barcos. Ninguém tá conseguindo passar.');register(next,huntKey('docas'),l);extra.push(l);
   }
  }
 }
 // On a successful, deliberately described exploration, reveal a local
 // encounter as information, not as an automatically started battle.
 const attempt=lines.find(l=>l.actor?.kind==='hero'&&l.kind==='acao');
 const successful=attempt&&(attempt.adjudication?.success??attempt.roll?.success??plan?.mode==='automatic');
 const exploration=a.type==='free'&&successful&&/observ|examin|explor|investig|olh|procur|vou ate|me aproxim/.test(intent)&&/cais|portao|passagem|arredor|barcos|embarcac|area|local|caminho|estufa|torre|bosque|canal|salina|dique|arquivo/.test(intent)&&!/furtiv|secret|sem.*perceb/.test(intent);
 if(exploration)for(const [id,h] of undiscoveredHunts(next)){
  const l={kind:'narrador',source:'engine',storyHook:huntKey(id),revision:next.revision,day:next.day,location:next.location,text:h.intro,body:h.intro};
  register(next,huntKey(id),l);extra.push(l);
 }
 // Old saves that already arrived before the lead system was installed can
 // discover the available local situation through conversation with its contact.
 for(const q of openQuests(next)){
  if(q.id==='q01'||leadKnown(next,q.id)||direct!=='npc:'+q.npc||!arrivalLeads[q.id])continue;
  if(a.type==='talk'||/ajud|acontec|problema|investig|agua|pista|trabalh|precisa/.test(intent)){
   const l={kind:'narrador',source:'engine',storyHook:q.id,revision:next.revision,day:next.day,location:next.location,text:arrivalLeads[q.id],body:arrivalLeads[q.id]};register(next,q.id,l);extra.push(l);
  }
 }
 return extra;
}
