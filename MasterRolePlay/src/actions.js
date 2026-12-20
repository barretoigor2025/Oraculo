// Only the player's stated intention can become a hero action.
// The expression is kept as data; neither Groq nor an NPC can add to it.
const clean=v=>String(v??'').trim().replace(/\s+/gu,' ').replace(/[?!.]+$/u,'').trim();
export const normalized=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const inflections={pego:'pegar',apanho:'apanhar',recolho:'recolher',recupero:'recuperar',seguro:'segurar',levanto:'levantar',examino:'examinar',observo:'observar',investigo:'investigar',procuro:'procurar',olho:'olhar',escuto:'escutar',ouço:'ouvir',corro:'correr',salto:'saltar',pulo:'pular',avanço:'avançar',aproximo:'aproximar-me',abro:'abrir',fecho:'fechar',movo:'mover',empurro:'empurrar',arrasto:'arrastar',ataco:'atacar',golpeio:'golpear',bato:'bater',dou:'dar',solto:'soltar',lanço:'lançar',conjuro:'conjurar',disparo:'disparar',jogo:'jogar',arremesso:'arremessar',entrego:'entregar',devolvo:'devolver',ofereço:'oferecer',guardo:'guardar',mostro:'mostrar',deixo:'deixar',largo:'largar',subo:'subir',desço:'descer',entro:'entrar',saio:'sair',atravesso:'atravessar',sigo:'seguir',leio:'ler',toco:'tocar',chuto:'chutar',agrido:'agredir',furto:'furtar',roubo:'roubar',escondo:'esconder',ajudo:'ajudar',convenço:'convencer',pergunto:'perguntar',uso:'usar',bebo:'beber'};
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
export function instrumentAction(s,text){
 const t=normalized(playerIntent(text).phrase);
 if(s.location!=='porto'||!/(?:instrumento|objeto|aparelho|artefato|coisa que caiu|o que caiu|isso que caiu)/.test(t))return null;
 // A compound command does not grant a second action automatically.
 if(/\b(?:e|depois|em seguida)\s+(?:entregar|entrego|devolver|devolvo|usar|uso|guardar|guardo|jogar|jogo|atacar|ataco|dar|dou|abrir|abro)\b/.test(t))return 'compound';
 if(/^(pegar|apanhar|recolher|recuperar|segurar)\b/.test(t))return 'pickup';
 if(/^(entregar|devolver|dar|oferecer)\b/.test(t)&&/mulher|dona|cartografa|maira|a ela|para ela|pra ela/.test(t))return 'return';
 if(/^(soltar|deixar|largar)\b/.test(t))return 'drop';
 return null;
}
export function instrumentState(s){
 if(s.sceneObjects?.instrumento)return s.sceneObjects.instrumento;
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
 if(s.sceneObjects?.instrumento)return;
 const item=instrumentState(s);s.sceneObjects??={};s.sceneObjects.instrumento=item;
 const h=s.party.find(p=>p.id===item.holder);
 if(h&&!h.inventory.includes(COPPER_ITEM))h.inventory.push(COPPER_ITEM);
}
export function applyInstrumentAction(s,h,kind,success){
 if(!kind)return null;
 const item=instrumentState(s);s.sceneObjects??={};s.sceneObjects.instrumento=item;
 if(kind==='pickup'){
  if(item.holder!==null)return {effect:'blocked',text:item.holder===h.id?'O instrumento já está nas mãos de '+h.name+'.':'O instrumento não está mais no chão.'};
  if(!success)return {effect:'failed',text:'O instrumento permanece entre as tábuas.'};
  item.holder=h.id;if(!h.inventory.includes(COPPER_ITEM))h.inventory.push(COPPER_ITEM);
  return {effect:'picked-up',text:h.name+' recolhe o instrumento de cobre. Ele permanece em suas mãos.'};
 }
 if(item.holder!==h.id)return {effect:'blocked',text:h.name+' não está com o instrumento.'};
 if(!success)return {effect:'failed',text:'O instrumento permanece com '+h.name+'.'};
 h.inventory=h.inventory.filter(v=>v!==COPPER_ITEM);
 if(kind==='return'){item.holder='npc:maira';return {effect:'returned',text:'O instrumento é entregue à mulher dos mapas.'};}
 item.holder=null;return {effect:'dropped',text:'O instrumento fica no cais.'};
}
