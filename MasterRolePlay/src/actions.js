// Only the player's stated intention can become a hero action.
// The expression is kept as data; neither Groq nor an NPC can add to it.
const clean=v=>String(v??'').trim().replace(/\s+/gu,' ').replace(/[?!.]+$/u,'').trim();
export const normalized=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const inflections={pego:'pegar',aceito:'aceitar',recebo:'receber',apanho:'apanhar',recolho:'recolher',recupero:'recuperar',seguro:'segurar',levanto:'levantar',examino:'examinar',observo:'observar',investigo:'investigar',procuro:'procurar',olho:'olhar',escuto:'escutar',ouço:'ouvir',corro:'correr',salto:'saltar',pulo:'pular',avanço:'avançar',aproximo:'aproximar-me',abro:'abrir',fecho:'fechar',movo:'mover',empurro:'empurrar',arrasto:'arrastar',ataco:'atacar',golpeio:'golpear',bato:'bater',dou:'dar',solto:'soltar',lanço:'lançar',conjuro:'conjurar',disparo:'disparar',jogo:'jogar',arremesso:'arremessar',entrego:'entregar',devolvo:'devolver',ofereço:'oferecer',guardo:'guardar',mostro:'mostrar',deixo:'deixar',largo:'largar',subo:'subir',desço:'descer',entro:'entrar',saio:'sair',atravesso:'atravessar',sigo:'seguir',leio:'ler',toco:'tocar',chuto:'chutar',agrido:'agredir',furto:'furtar',roubo:'roubar',escondo:'esconder',ajudo:'ajudar',convenço:'convencer',pergunto:'perguntar',uso:'usar',bebo:'beber'};
export function playerIntent(text){
 let t=clean(text).replace(/^(?:eu\s+)?(?:gostaria\s+de\s+|queria\s+|quero\s+|consigo\s+|conseguiria\s+|posso\s+|poderia\s+|vou\s+|tentarei\s+|tento\s+|tentaria\s+|pretendo\s+|decido\s+|desejo\s+|tenho\s+como\s+|é possível\s+|dá para\s+)/iu,'').replace(/^eu\s+/iu,'').replace(/^tentar\s+/iu,'').trim();
 if(!t)return {phrase:'agir',natural:false};
 const m=t.match(/^([^\s]+)(.*)$/u);let verb=m[1].toLocaleLowerCase('pt-BR'),rest=m[2];
 if(verb==='me'){const match=rest.trim().match(/^(aproximo|afasto|escondo)\b(.*)$/iu);if(match){verb=({aproximo:'aproximar-me',afasto:'afastar-me',escondo:'esconder-me'})[match[1].toLowerCase()];rest=match[2];}}
 const converted=inflections[verb]||verb;
 if(inflections[verb]||/(?:ar|er|ir)(?:-me|-se)?$/u.test(converted))return {phrase:converted+rest,natural:true};
 return {phrase:t,natural:false};
}
export function attemptText(name,intent){
 return intent.natural?name+' tenta '+intent.phrase+'.':name+' declara a intenção de agir: '+intent.phrase+'.';
}
export function ordinaryOutcome(intent,success){
 if(intent.natural){
  const destructive=/^(?:matar|atacar|agredir|golpear|bater|dar|conjurar|lancar|disparar|roubar|furtar|aprender|criar|teleportar|destruir|incendiar)\b/.test(normalized(intent.phrase));
  if(destructive&&success)return 'O teste de '+intent.phrase+' foi bem-sucedido.';
  return success?'Consegue '+intent.phrase+'.':'Não consegue '+intent.phrase+'.';
 }
 return success?'O teste da intenção foi bem-sucedido.':'O teste da intenção falhou.';
}
export const COPPER_ITEM='Instrumento de cobre';
const copperAliases=/\b(?:instrumento|objeto|aparelho|artefato|pendente|pendante|pingente|amuleto|medidor|coisa que caiu|o que caiu|isso que caiu)\b/;

export function instrumentAction(s,text){
 let t=normalized(playerIntent(text).phrase);
 // Natural names for the visible item, including the pendant in the artwork.
 t=t.replace(/^(?:me abaixo|abaixo-me|me agacho|agacho-me|abaixar-me|agachar-me)\s+(?:e|para)\s+/,'');
 t=normalized(playerIntent(t).phrase);
 if(s.location!==instrumentStateLocation(s)||!copperAliases.test(t))return null;

 // A compound command does not grant a second action automatically.
 if(/\b(?:e|depois|em seguida)\s+(?:entregar|entrego|devolver|devolvo|usar|uso|guardar|guardo|jogar|jogo|atacar|ataco|dar|dou|abrir|abro)\b/.test(t))return 'compound';
 if(/^(pegar|apanhar|recolher|recuperar|segurar|aceitar|receber|levantar|retirar)\b/.test(t))return 'pickup';
 if(s.location==='porto'&&(/^(devolver)\b/.test(t)&&!/(?:ao|para o|pra o)\s+(?:barqueiro|outro|companheiro)/.test(t)||/^(entregar|dar)\b/.test(t)&&/mulher|moca|dona|cartografa|maira|a ela|para ela|pra ela/.test(t)))return 'return';
 if(/^(soltar|deixar|largar)\b/.test(t))return 'drop';
 return null;
}
const instrumentStateLocation=s=>s.party?.some(h=>h.id===s.sceneObjects?.instrumento?.holder)?s.location:s.sceneObjects?.instrumento?.location||'porto';
export function instrumentState(s){
 if(s.sceneObjects?.instrumento){
  const item=s.sceneObjects.instrumento;
  if(s.party?.some(h=>h.id===item.holder))return {...item,location:s.location};
  return item;
 }
 // Legacy saves: reconstruct only explicitly attempted, successful actions;
 // never infer ownership from a previous AI-generated description.
 const item={holder:null,location:'porto'};
 const all=new Map();
 for(const mem of Object.values(s.npcMemory||{}))for(const e of mem.events||[])all.set(e.revision,e);
 for(const e of [...all.values()].sort((a,b)=>a.revision-b.revision)){
  if(!e.success)continue;
  const kind=instrumentAction({location:e.location},e.text);
  if(kind==='pickup'&&item.holder===null)item.holder=e.hero;
  else if(kind==='return'&&item.holder===e.hero)item.holder='npc:maira';
  else if(kind==='drop'&&item.holder===e.hero)item.holder=null;
 }
 return item;
}
export function restoreSceneObjects(s){
 const item=instrumentState(s);s.sceneObjects??={};s.sceneObjects.instrumento=item;
 // A tracked object has exactly one custodian; inventory is a projection.
 for(const h of s.party){
  h.inventory=h.inventory.filter(v=>v!==COPPER_ITEM);
  if(h.id===item.holder)h.inventory.push(COPPER_ITEM);
 }
}
export function applyInstrumentAction(s,h,kind,success){
 if(!kind)return null;
 const item=instrumentState(s);s.sceneObjects??={};s.sceneObjects.instrumento=item;
 if(kind==='pickup'){
  if(!canHeroPickInstrument(s,h))return {effect:'blocked',text:item.holder===h.id?'O instrumento já está nas mãos de '+h.name+'.':'O instrumento não está mais no chão.'};
  if(!success)return {effect:'failed',text:item.holder===null?'O instrumento permanece entre as tábuas.':'O instrumento continua nas mãos de quem o ofereceu.'};
  const offered=item.holder!==null;item.holder=h.id;delete item.offeredTo;if(!h.inventory.includes(COPPER_ITEM))h.inventory.push(COPPER_ITEM);
  return {effect:'picked-up',text:h.name+(offered?' aceita o instrumento de cobre oferecido.':' recolhe o instrumento de cobre.')+' Ele permanece em suas mãos.'};
 }
 if(item.holder!==h.id)return {effect:'blocked',text:h.name+' não está com o instrumento.'};
 if(!success)return {effect:'failed',text:'O instrumento permanece com '+h.name+'.'};
 h.inventory=h.inventory.filter(v=>v!==COPPER_ITEM);delete item.offeredTo;
 if(kind==='return'){item.holder='npc:maira';return {effect:'returned',text:'O instrumento é entregue à mulher dos mapas.'};}
 item.holder=null;item.location=s.location;return {effect:'dropped',text:'O instrumento fica no chão, neste local.'};
}

// World objects are distinct from hero inventory and from narrative prose.
// A model may propose a physical interaction, but only these grounded effects
// can change a tracked object's location/possession. The registry is extensible.
const SCENE_OBJECTS={
 instrumento:{label:'instrumento de cobre',location:'porto',owner:'maira',
  description:'Pequeno instrumento de cobre, usado para medir as marés, distinto das cartas náuticas. Caiu quando o eixo da carroça se partiu.',
  ownerGoal:'Recuperar o instrumento que perdeu e proteger seu conteúdo.',reachable:true}
};
export function sceneObjectContext(s,npcs=[]){
 return Object.fromEntries(Object.entries(SCENE_OBJECTS).filter(()=>instrumentStateLocation(s)===s.location).map(([id,def])=>{
  const item=instrumentState(s),holder=item.holder,ground=holder===null&&item.location===s.location,available=def.reachable&&!s.combat&&ground;
  const allowed=Object.fromEntries(npcs.map(n=>{
   const owns=holder==='npc:'+n;
   return [n,[...(available?['pickup','inspect']:[]),...(owns&&!s.combat?['inspect','drop','give_npc','offer']:[])]];
  }));
  const holderName=holder===null?'ninguém':s.party.find(h=>h.id===holder)?.name||(holder?.startsWith('npc:')?'NPC '+holder.slice(4):'cobrador');
  const custody=ground?'Está no chão, não nas mãos de ninguém.':holder?'Está exclusivamente em posse de '+holderName+'. Não está no chão. Nenhuma outra pessoa o segura, aperta, manuseia, guarda ou entrega.':'Está fora de alcance.';
  return [id,{...item,custody,holderName,label:def.label,description:def.description,owner:'npc:'+def.owner,ownerGoal:holder==='npc:'+def.owner?'Objeto recuperado; não precisa procurar/delegar a busca.':holder?'Objeto em posse alheia: se perceber quem está com ele, negociar ou pedir a devolução, sem presumir entrega.':def.ownerGoal,
   state:ground?'no chão':holder==='world:cobrador'?'confiscado por um cobrador, fora do alcance':holder?'em posse':'fora de alcance',reachableOnGround:available,allowedNpcActions:allowed,
   ...(available?{situacao:'O caminho no cais está livre; não há barreira física estabelecida para se abaixar e recolher o objeto.'}:{})}];
 }));
}
function cautionText(text){
 const t=normalized(text);
 return /\b(?:nao|nem)\s+(?:ainda\s+)?(?:pegue|pega|recolha|apanhe|toque|tente pegar|va pegar|mexa)|\b(?:armadilha|amaldicoad[oa]|perigoso|perigosa|veneno|enfeiticad[oa])\b/.test(t);
}
export function clearOwnerNotice(s,action,witnesses){
 if(action.type!=='speak'||s.location!=='porto'||s.combat)return null;
 const object=SCENE_OBJECTS.instrumento,item=instrumentState(s),npc=object.owner;
 if((action.target||'npc:'+action.npc)!=='npc:'+npc||!witnesses.includes(npc)||item.holder!==null||item.location!==s.location)return null;
 const t=normalized(action.text);
 const reference=/\b(?:isso|isto|aquilo|esse|este|aquele|objeto|instrumento|aparelho|coisa)\b/.test(t);
 const loss=/\b(?:caiu|perdeu|derrubou|deixou cair|no chao|entre as tabuas)\b/.test(t);
 const ownership=/\b(?:seu|sua|teu|tua|pertence a voce|da senhora|lhe pertence)\b/.test(t);
 const pickup=/\b(?:pegue|recolha|apanhe|pegar|recolher|apanhar)\b/.test(t);
 const directed=/\b(?:voce|senhora|mesm[oa]|pode|consegue|conseguiria|poderia|por que|porque)\b/.test(t);
 if(cautionText(t))return reference||pickup?{object:'instrumento',npc,intent:'warning'}:null;
 // Avoid a hypothetical inquiry or player volunteering to do the work.
 if(/\b(?:eu (?:vou|posso|devo|quero|tento)|se (?:eu|voce)|sera que voce perdeu|quem (?:perdeu|derrubou))\b/.test(t))return null;
 if(reference&&loss&&ownership)return {object:'instrumento',npc,intent:'notify'};
 if(pickup&&(reference||loss||item.noticedBy?.includes(npc))&&directed)return {object:'instrumento',npc,intent:'request_pickup'};
 return null;
}
export function validSceneAttention(s,action,attention,witnesses=[]){
 if(!attention||!['notify','request_pickup','warning'].includes(attention.intent))return null;
 const def=SCENE_OBJECTS[attention.object];
 if(!def||def.location!==s.location||typeof attention.npc!=='string'||!witnesses.includes(attention.npc))return null;
 const target=action.type==='speak'?(action.target||'npc:'+action.npc):null;
 if(target&&target!=='npc:'+attention.npc)return null;
 return {object:attention.object,npc:attention.npc,intent:cautionText(action.text)?'warning':attention.intent};
}
function noteObjectNotice(item,npc){item.noticedBy=[...new Set([...(item.noticedBy||[]),npc])];}
export function noteSceneAttention(s,attention){
 if(!attention||!SCENE_OBJECTS[attention.object]||s.location!==SCENE_OBJECTS[attention.object].location)return;
 const item=instrumentState(s);s.sceneObjects??={};s.sceneObjects[attention.object]=item;
 noteObjectNotice(item,attention.npc);
 if(attention.intent==='warning')item.cautioned=[...new Set([...(item.cautioned||[]),attention.npc])];
}
// A direct, grounded notification lets an NPC pursue their own current goal.
// This is not a quest assignment or dialogue template; the planner identifies
// the communicated information and the world checks the owner's opportunity.
export function automaticNpcObjectIntent(s,attention){
 if(!attention||attention.intent==='warning')return null;
 const def=SCENE_OBJECTS[attention.object],item=instrumentState(s);
 if(!def||attention.npc!==def.owner||item.cautioned?.includes(def.owner)&&attention.intent!=='request_pickup'||def.location!==s.location||item.location!==s.location||
    item.holder!==null||s.combat||!def.reachable||!def.ownerGoal)return null;
 return {kind:'pickup',object:attention.object};
}
export function canHeroPickInstrument(s,h){
 const item=instrumentState(s);
 return item.location===s.location&&(item.holder===null||typeof item.holder==='string'&&item.holder.startsWith('npc:')&&item.offeredTo===h.id);
}
export function npcObjectAction(s,npc,proposal,{present=[],recipient=null}={}){
 if(!proposal||typeof proposal!=='object'||Array.isArray(proposal))throw Error('Ação física do NPC inválida.');
 const {kind,object}=proposal,def=SCENE_OBJECTS[object];
 if(!def||!present.includes(npc)||s.combat||!def.reachable)throw Error('O NPC não pode interagir com esse objeto nesta situação.');
 const item=instrumentState(s),holder='npc:'+npc,previous=item.holder;
 if(item.location!==s.location)throw Error('O objeto não está ao alcance do NPC.');
 let text;
 switch(kind){
 case 'pickup':
  if(item.holder!==null)throw Error('O NPC não pode recolher um objeto que já está com alguém.');
  item.holder=holder;delete item.offeredTo;text='Recolhe o '+def.label+' do chão.';break;
 case 'inspect':
  if(item.holder!==null&&item.holder!==holder)throw Error('O NPC não pode manusear um objeto que está em posse alheia.');
  text='Examina o '+def.label+'.';break;
 case 'drop':
  if(item.holder!==holder)throw Error('O NPC não possui o objeto que tentou deixar.');
  item.holder=null;delete item.offeredTo;text='Deixa o '+def.label+' no chão.';break;
 case 'give_npc':{
  const to=proposal.to;
  if(item.holder!==holder||typeof to!=='string'||!to.startsWith('npc:')||to===holder||!present.includes(to.slice(4))||recipient?.kind!=='npc'||recipient.id!==to.slice(4))throw Error('O NPC não pode entregar o objeto a esse destinatário.');
  item.holder=to;delete item.offeredTo;noteObjectNotice(item,to.slice(4));text='Entrega o '+def.label+' ao interlocutor.';break;
 }
 case 'offer':{
  const to=proposal.to;
  if(item.holder!==holder||typeof to!=='string'||!to.startsWith('hero:')||!s.party.some(h=>h.id===to.slice(5)&&h.hp>0)||recipient?.kind!=='hero'||recipient.id!==to.slice(5))throw Error('O NPC não pode oferecer esse objeto ao destinatário.');
  item.offeredTo=to.slice(5);text='Estende o '+def.label+', oferecendo-o sem soltá-lo.';break;
 }
 default:throw Error('Ação física de NPC não reconhecida.');
 }
 noteObjectNotice(item,npc);s.sceneObjects??={};s.sceneObjects[object]=item;
 return {kind,object,actor:npc,from:previous,to:item.holder,offeredTo:item.offeredTo??null,text};
}

// Only the already-authored quest consequence can confiscate this object.
// This is an engine outcome of a player's quest test, not a free AI invention.
export function applyQuestObjectOutcome(s,questId,choice,success){
 if(questId!=='q01'||choice!==0||success)return null;
 const item=instrumentState(s);
 const previous=item.holder;
 const priorHero=s.party.find(h=>h.id===previous);
 if(priorHero)priorHero.inventory=priorHero.inventory.filter(v=>v!==COPPER_ITEM);
 item.holder='world:cobrador';delete item.offeredTo;s.sceneObjects??={};s.sceneObjects.instrumento=item;
 return 'confiscated';
}


// The following checks apply to displayed prose, not just JSON actions.
// The current registry is authoritative even if previous dialogue was wrong.
export function assertObjectContinuity(s,npc,text,{speech=false,environment=false}={}){
 if(!text||instrumentStateLocation(s)!==s.location)return;
 const t=normalized(text),item=instrumentState(s);
 const referenced=copperAliases.test(t)||/\b(?:o|lhe)\s+(?:segura|aperta|agarra|recolhe|pega|guarda|entrega|manuseia)\b|\b(?:segura|aperta|agarra|pega|recolhe|guarda|entrega|manuseia)-[oa]\b/.test(t);
 const hasPhysical=/\b(?:segur\w*|agarr\w*|apert\w*|empunh\w*|manuse\w*|recolh\w*|apanh\w*|peg\w*|recuper\w*|ergu\w*|levant\w*|guard\w*|entreg\w*|devolv\w*|passa|larga|solta|retira|toma|exibe|mostra|estende|examina|vira|gira|acaricia|envolve|puxa|fecha|prende|deposit\w*)\b/.test(t);
 const holdingPhrase=/\b(?:na propria mao|nas proprias maos|na sua mao|nas suas maos|nas maos dela|na mao dela|na palma|entre os dedos|contra o peito|em seu poder|em sua posse|em minha posse|comigo)\b/.test(t);
 const transfer=/\b(?:recolhe|apanha|pega|recupera|entrega|devolve|passa|larga|solta|retira|toma|deixa|guarda|deposita)\b/.test(t);
 const hypothetical=/\b(?:tenta|tentando|quer|pretende|vai|pode|poderia|nao|sem|precisa|preciso|posso)\s+(?:de\s+)?(?:segurar|agarrar|apertar|empunhar|manusear|recolher|apanhar|pegar|recuperar|erguer|levantar|guardar|entregar|devolver|largar|soltar|retirar|tomar|examinar|segura|agarra|aperta|pega|recolhe)\b/.test(t);
 const owns=item.holder==='npc:'+npc;
 if(speech){
  // Dialogue can request a transfer or describe another person's custody.
  const selfClaim=/\b(?:ja\s+)?(?:estou|fiquei|estava|continuo) com (?:o|meu|esse|este)\s+(?:instrumento|objeto|aparelho|artefato|pendente|pendante|pingente|amuleto|medidor)\b|\b(?:tenho|seguro|agarro|aperto|guardo|carrego|peguei|recuperei|recolhi|apanhei)\s+(?:o|meu|esse|este|ele)\b|\b(?:esta|ficou|continua) comigo\b|\b(?:nas? minhas maos?|na minha mao)\b/.test(t);
  if(!owns&&selfClaim&&(referenced||holdingPhrase||/\b(?:na minha mao|nas minhas maos)\b/.test(t)))throw Error('A fala contradiz a posse atual do objeto.');
  return;
 }
 // A narrator outcome cannot grant new physical possession by prose. NPCs
 // may look at an object but may only physically handle it if they own it.
 if(environment&&referenced&&hasPhysical)throw Error('O desfecho precisa respeitar a posse oficial do objeto.');
 if(!owns&&referenced&&(hasPhysical||holdingPhrase)&&!hypothetical)throw Error('O NPC descreveu posse ou manuseio de um objeto que não está com ele.');
 if(referenced&&transfer&&!hypothetical)throw Error('A mudança de posse exige uma ação física validada pelo motor.');
}
