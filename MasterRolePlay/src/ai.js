import {culturalClassContext,culturalEquipment,culturalEquipmentContext,culturalAbilities} from './cultures.js?v=20261230-6';
import {campaign} from './campaign.js?v=20261229-7';
import {archetypes} from './rules.js?v=20261229-8';
import {npcReply,replyBody,npcPublicName,learnNpcName,maskNpcNames,parseReplyObject,legacyUntrustedNarration} from './dialogue.js?v=20261229-7';
import {instrumentState} from './actions.js?v=20261229-7';
export const RULES_CONTRACT='Regras próprias de Véspera, inspiradas em RPG tático d20: seis atributos, modificadores, perícias treinadas, papéis táticos, poderes básicos à vontade, encontro uma vez por confronto e diário uma vez por descanso. O motor resolve d20 + modificador + metade inteira do nível + bônus registrados contra defesa ou dificuldade (em ataques, 1 natural erra e 20 natural acerta), alcance, dano, cura, custos, turno, XP, pistas e vitória. O resultado registrado é definitivo. Não role dados, recalcule, invente valores, conceda recompensas, mude estado, fale pelo jogador ou reverta um resultado.';
export function shouldNarrate(action){
 return ['free','quest','travel','talk','hunt','attack','guard','potion','rest','ending'].includes(action.type)||(action.type==='speak'&&(action.target?.startsWith('npc:')||!!action.npc));
}
export function narrationContext(state,action,lines){
 const loc=campaign.locations[state.location];
 const recent=state.log.filter(l=>l.revision!==state.revision&&!legacyUntrustedNarration(l));
 return {sceneObjects:{instrumento:instrumentState(state)},recordedIncidents:state.incidents||[],sceneContinuity:recent.filter(l=>!l.location||l.location===state.location).filter(l=>['acao','combate','fala','narrador','dado'].includes(l.kind)).slice(-100).map(({kind,text,body,roll,actor,recipient,revision,day,source,location})=>({kind,text,body,roll,actor,recipient,revision,day,source,location})),universe:campaign.premise,local:loc.name,description:loc.desc,day:state.day,clues:state.clues,visited:state.visited.map(id=>campaign.locations[id].name),questProgress:campaign.quests.filter(q=>state.quests[q.id]||q.loc===state.location&&q.requires.every(id=>state.quests[id]?.status==='done')).map(q=>({name:q.name,status:state.quests[q.id]?.status||'available',brief:q.brief,choice:state.quests[q.id]?.choice})),reputation:state.rep,knownNPCs:loc.npcs.map(id=>{const {name,role,voice,line,motivation}=campaign.npcs[id];return {id,name,publicName:lines.find(l=>l.actor?.id===id&&l.nameRevealed)?.actorName||npcPublicName(state,id),role,voice,line,motivation,memory:state.npcMemory?.[id]||null};}),party:state.party.map(h=>({id:h.id,name:h.name,class:h.classId,race:h.race,spiritualTradition:culturalClassContext(h.classId,h.race),equipmentTradition:culturalEquipmentContext(h.classId,h.race),inventory:culturalEquipment(h.classId,h.race,h.inventory),level:h.level,attributes:h.attributes,trained:h.build?.trained,modifiers:h.modifiers,pv:h.hp,maxPv:h.maxHp,resource:h.energy,powers:culturalAbilities(h.classId,h.race,archetypes[h.classId].abilities).map(p=>p.name)})),combat:state.combat?{enemy:campaign.enemies[state.combat.enemy.id].name,hp:state.combat.enemy.hp,round:state.combat.round}:null,
  action:{type:action.type,text:action.text,target:action.target,npc:action.npc,hero:lines.find(l=>l.initiator)?.initiator||null},
  events:lines.filter(l=>!(l.kind==='fala'&&l.actor?.kind==='npc'&&l.source!=='groq')&&!legacyUntrustedNarration(l)).map(({kind,text,intent,resultText,actionEffect,roll,actor,recipient})=>({kind,text,intent,resultText,actionEffect,roll,actor,recipient})),
  history:recent.filter(l=>!(l.kind==='fala'&&l.actor?.kind==='npc'&&l.source!=='groq'&&state.log.some(x=>x.revision===l.revision&&x.source==='groq'&&x.kind==='fala'))).slice(-100).map(({kind,text,actor,recipient,roll,revision,day,source,location})=>({kind,text,actor,recipient,roll,revision,day,source,location}))};
}
// Model availability and quotas belong to the connected Groq organization.
// Only known text/chat models are selected; never route roleplay to a classifier,
// audio model, or tool-enabled compound system. No credentials are persisted here.
const MODELS=['openai/gpt-oss-120b','openai/gpt-oss-20b','qwen/qwen3.8-27b','llama-3.3-70b-versatile','llama-3.1-8b-instant','meta-models/muse-spark-open','minimaxai/minimax-m2.7','moonshotai/kimi-k2-instruct-0905','qwen/qwen3-32b'];
const ROUTES={
 narrative:['llama-3.3-70b-versatile','openai/gpt-oss-120b','qwen/qwen3.8-27b','meta-models/muse-spark-open','moonshotai/kimi-k2-instruct-0905','minimaxai/minimax-m2.7','openai/gpt-oss-20b','qwen/qwen3-32b','llama-3.1-8b-instant'],
 planning:['openai/gpt-oss-20b','qwen/qwen3.8-27b','llama-3.3-70b-versatile','openai/gpt-oss-120b','meta-models/muse-spark-open','moonshotai/kimi-k2-instruct-0905','minimaxai/minimax-m2.7','qwen/qwen3-32b','llama-3.1-8b-instant'],
 stage:['qwen/qwen3.8-27b','openai/gpt-oss-20b','llama-3.3-70b-versatile','openai/gpt-oss-120b','meta-models/muse-spark-open','moonshotai/kimi-k2-instruct-0905','minimaxai/minimax-m2.7','qwen/qwen3-32b','llama-3.1-8b-instant']
};
const catalogTTL=5*60*1000, states=new Map();
function orgState(key){if(!states.has(key))states.set(key,{catalog:null,until:0,blocked:new Map(),usage:new Map()});return states.get(key);}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const parseDuration=value=>{
 if(!value)return 0;
 const t=String(value).trim(),n=Number(t);
 if(Number.isFinite(n)&&n>=0)return Math.ceil(n*1000);
 const units={d:86400000,h:3600000,m:60000,s:1000,ms:1};
 const parts=[...t.matchAll(/(\d+(?:\.\d+)?)\s*(ms|d|h|m|s)(?=\s|\d|$|[.,;])/gi)];
 return parts.reduce((sum,m)=>sum+Number(m[1])*units[m[2].toLowerCase()],0);
};
function quotaDelay(response,detail,now){
 const retry=response.headers?.get('retry-after'),explicit=parseDuration(retry)||Math.max(0,Date.parse(retry||'')-now)||0;
 if(explicit||retry==='0')return Math.max(1000,explicit+500);
 // Safari/Chrome may not expose custom headers through CORS. The error body
 // often gives an exact time-to-reset; otherwise defer instead of hammering.
 const body=detail.match(/(?:try again in|retry after|try in)\s+((?:\d+(?:\.\d+)?\s*(?:ms|d|h|m|s)\s*)+)/i)?.[1];
 if(body&&parseDuration(body))return Math.max(1000,parseDuration(body)+500);
 const token=response.headers?.get('x-ratelimit-remaining-tokens'),requests=response.headers?.get('x-ratelimit-remaining-requests');
 const reset= Math.max(token==='0'?parseDuration(response.headers?.get('x-ratelimit-reset-tokens')):0,requests==='0'?parseDuration(response.headers?.get('x-ratelimit-reset-requests')):0);
 return Math.max(1000,reset||(/tokens per day|requests per day|\bTPD\b|\bRPD\b/i.test(detail)?60*60*1000:60000));
}
export class GroqUnavailableError extends Error{
 constructor(message,{retryAt=0,kind='temporary'}={}){super(message);this.name='GroqUnavailableError';this.retryable=true;this.retryAt=retryAt;this.kind=kind;}
}
export const isGroqUnavailable=e=>e?.retryable===true&&Number.isFinite(e.retryAt);
export function groqRetryMessage(error){return error?.kind==='quota'?'A Groq está aguardando a renovação da cota. Sua tentativa foi preservada.':'O mestre está temporariamente indisponível. Sua tentativa foi preservada.';}
async function discover(base,headers,s,fetcher,now){
 if(s.catalog&&now()<s.until)return s.catalog;
 try{
  const r=await fetcher(base+'/models',{headers,signal:AbortSignal.timeout(8000)});
  if(r.status===401)throw Error('Chave Groq inválida.');
  if(r.ok){
   const json=await r.json(),active=new Set((json.data||[]).filter(m=>m.active!==false).map(m=>m.id));
   const selected=MODELS.filter(id=>active.has(id));
   if(selected.length){s.catalog=selected;s.until=now()+catalogTTL;return selected;}
   // A successful discovery with no supported chat model is not a quota error.
   throw Error('A chave Groq não possui um modelo de conversa compatível.');
  }
 }catch(e){if(['Chave Groq inválida.','A chave Groq não possui um modelo de conversa compatível.'].includes(e.message))throw e;}
 return s.catalog||MODELS.slice(0,5);
}
function outputBudget(model,maxTokens){
 // GPT-OSS counts reasoning in the completion budget. Reserve a small
 // allowance proportional to the actual job, not 2048 tokens for every step.
 if(model.startsWith('openai/gpt-oss-'))return Math.min(2500,Math.max(256,Math.ceil(maxTokens*1.18)+160));
 return Math.max(24,maxTokens);
}
function noteUsage(s,model,response,now){
 const head=name=>response.headers?.get(name);
 const val=name=>{const v=head(name);return v==null?null:Number(v);};
 const tokens=val('x-ratelimit-remaining-tokens'),requests=val('x-ratelimit-remaining-requests');
 const tokenReset=parseDuration(head('x-ratelimit-reset-tokens')),requestReset=parseDuration(head('x-ratelimit-reset-requests'));
 if(Number.isFinite(tokens)&&tokenReset||Number.isFinite(requests)&&requestReset)s.usage.set(model,{tokens,requests,tokenUntil:now+tokenReset,requestUntil:now+requestReset});
}
function avoidExhaustedBudget(s,model,messages,maxTokens,now){
 const u=s.usage.get(model);
 if(!u)return;
 // Provider token counters are authoritative; the request-size estimate is
 // used only to avoid sending a request likely to exhaust the current window.
 const estimate=Math.ceil(messages.reduce((n,m)=>n+(m.content?.length||0)+16,0)/3.6)+outputBudget(model,maxTokens);
 const until=Math.max(u.tokenUntil>now&&Number.isFinite(u.tokens)&&u.tokens<estimate?u.tokenUntil:0,u.requestUntil>now&&u.requests===0?u.requestUntil:0);
 if(until>now&&until+500>(s.blocked.get(model)?.until||0))s.blocked.set(model,{until:until+500,kind:'quota'});
}
async function errorDetail(r){
 try{const json=await r.json();return String(json.error?.message||'').slice(0,1500);}catch{return '';}
}
export async function completion(key,messages,maxTokens=220,jsonMode=false,{purpose='narrative',fetcher=globalThis.fetch,now=Date.now,sleep=delay,maxWaitMs=35000}={}){
 if(!key?.trim())throw Error('Configure a chave Groq.');
 const base='https://api.groq.com/openai/v1',headers={'Content-Type':'application/json',Authorization:'Bearer '+key.trim()};
 const s=orgState(key.trim()),start=now(),available=await discover(base,headers,s,fetcher,now);
 const order=(ROUTES[purpose]||ROUTES.narrative).filter(id=>available.includes(id));
 // Never wait indefinitely inside a request. If every candidate is cooling
 // down, return a recoverable timestamp for the persisted game transaction.
 let lastError='Nenhum modelo Groq disponível.',sawTemporary=false;
 const tried=new Map();
 for(;;){
  for(const model of order){
   avoidExhaustedBudget(s,model,messages,maxTokens,now());
   const blocked=s.blocked.get(model);
   if(blocked&&blocked.until>now())continue;
   if((tried.get(model)||0)>=2)continue;
   tried.set(model,(tried.get(model)||0)+1);
   try{
    const response=await fetcher(base+'/chat/completions',{method:'POST',headers,body:JSON.stringify({model,messages,max_completion_tokens:outputBudget(model,maxTokens),temperature:jsonMode?.65:.55,...(jsonMode?{response_format:{type:'json_object'}}:{}),...(model.startsWith('openai/gpt-oss-')?{reasoning_effort:'low'}:model==='qwen/qwen3.8-27b'?{reasoning_effort:purpose==='planning'?'low':'none'}:{})}),signal:AbortSignal.timeout(20000)});
    if(!response.ok){
     if(response.status===401)throw Error('Chave Groq inválida.');
     const detail=await errorDetail(response);
     lastError='Groq ('+response.status+') — '+model+(detail?': '+detail.slice(0,180):'');
     if(response.status===429){s.blocked.set(model,{until:now()+quotaDelay(response,detail,now()),kind:'quota'});sawTemporary=true;}
     else if(response.status===408||response.status>=500){s.blocked.set(model,{until:now()+5000,kind:'temporary'});sawTemporary=true;}
     else if([400,403,404,413,422].includes(response.status)){
      // Model access/deprecation/context/unsupported format: try a different
      // compatible model, not the same invalid request in a tight loop.
      s.blocked.set(model,{until:now()+catalogTTL,kind:'unavailable'});
     }
     continue;
    }
    const json=await response.json(),choice=json.choices?.[0],content=choice?.message?.content?.trim();
    if(content&&choice.finish_reason!=='length'&&(!jsonMode||parseReplyObject(content))){
     s.blocked.delete(model);noteUsage(s,model,response,now());return {text:content,model};
    }
    lastError='Groq retornou uma resposta incompleta — '+model;
    // A different model may obey the same structured JSON request.
    s.blocked.set(model,{until:now()+5000,kind:'temporary'});sawTemporary=true;
   }catch(error){
    if(error.message==='Chave Groq inválida.')throw error;
    lastError='Groq sem resposta — '+model;
    s.blocked.set(model,{until:now()+5000,kind:'temporary'});sawTemporary=true;
   }
  }
  const retryableModels=order.map(id=>({id,...s.blocked.get(id)})).filter(x=>x.kind==='quota'||x.kind==='temporary');
  if(!retryableModels.length&&!sawTemporary)throw Error(lastError);
  const earliest=Math.min(...retryableModels.map(x=>x.until));
  const retryAt=Math.max(now()+1000,Number.isFinite(earliest)?earliest:now()+5000);
  const canRetry=retryableModels.some(x=>x.until<=retryAt&&(tried.get(x.id)||0)<2);
  if(canRetry&&retryAt-start<=maxWaitMs){await sleep(Math.max(0,retryAt-now()));continue;}
  const kind=retryableModels.length&&retryableModels.every(x=>x.kind==='quota')?'quota':'temporary';
  throw new GroqUnavailableError(kind==='quota'?'Todos os modelos de conversa disponíveis estão temporariamente sem cota.':'Os modelos de conversa estão temporariamente indisponíveis.',{retryAt,kind});
 }
}
export async function testGroq(key){return (await completion(key,[{role:'user',content:'Responda apenas OK.'}],24,false,{purpose:'stage',maxWaitMs:5000})).model;}
// Groq chooses ONLY observable NPC actions from this vocabulary, and writes
// their actual dialogue. Arbitrary prose is never executed or shown as hero
// narration. Several gestures can be selected for the same NPC.
const GESTURES={
 olhar:'Olha atentamente.',olhar_cais:'Olha para o cais.',olhar_objeto:'Olha para o instrumento.',assentir:'Assente.',sorrir:'Esboça um sorriso.',rir:'Solta uma risada.',desconfiar:'Olha desconfiada.',bracos:'Cruza os braços.',recuar:'Recua um passo.',silencio:'Permanece em silêncio.',suspirar:'Suspira.',franzir:'Franze a testa.',apontar:'Aponta para o local.',chamar:'Chama a atenção dos presentes.',pedir_ajuda:'Pede ajuda aos presentes.',protestar:'Protesta.',fugir:'Tenta se afastar da confusão.',gritar:'Ergue a voz.',ameaçar:'Assume uma postura ameaçadora.',estender_mao:'Estende a mão.',proteger:'Protege-se.',hesitar:'Hesita por um instante.',examinar:'Examina o que está ao alcance de seus olhos.',chamar_guarda:'Chama pela guarda.',tentar_pegar:'Tenta alcançar o objeto.',tentar_bloquear:'Tenta bloquear a passagem.',tentar_proteger:'Tenta proteger os presentes.',oferecer_ajuda:'Oferece ajuda.',indicar_rota:'Indica uma direção.',mostrar_objeto:'Faz um gesto para mostrar o que carrega.'
};
const WORLD={olhares:'Os moradores observam.',murmurio:'Um murmúrio percorre os presentes.',silencio:'As conversas ao redor diminuem.',recuo:'Algumas pessoas próximas se afastam.',alarme:'O alvoroço chama a atenção dos presentes.'};
const POLICY='npc-only-v1';
const aliases={ 'Recua em silêncio.':'Recua em silêncio.', 'Olha desconfiada.':'Olha desconfiada.', 'Olha desconfiado.':'Olha desconfiado.', 'Assente.':'Assente.' };
const knownReaction=new Set([...Object.values(GESTURES),...Object.values(aliases)]);
function approvedReaction(reply,data){
 if(Array.isArray(data?.gestos)){
  if(data.gestos.length>3||data.gestos.some(x=>!Object.hasOwn(GESTURES,x)))return null;
  return data.gestos.map(x=>GESTURES[x]).join(' ');
 }
 // Safe backward compatibility: only complete, known NPC-only sentences,
 // never arbitrary prose containing additional hero actions.
 if(!reply?.reaction)return '';
 return knownReaction.has(reply.reaction)?reply.reaction:null;
}
function safeSpeech(value){
 if(typeof value!=='string')return null;
 let t=value.trim().replace(/^["“]|["”]$/gu,'').replace(/^—\s*/u,'').trim();
 if(t.length>780||/\b(?:reaction|speech|reacao|fala)\s*:/iu.test(t)||/[{}]|["“”]\s*[:]|<\/?(?:reaction|speech|reacao|fala)>/iu.test(t))return null;
 // Direct speech cannot become a narrated action in the NPC's voice.
 if(/^(?:você|vocês|o herói|a heroína|o jogador|a jogadora)\s+(?:se move\w*|se aproxim\w*|se afast\w*|peg[ao]\w*|entreg\w*|devolv\w*|decid\w*|sentiu|pensou|diz|disse|avanç\w*|correu|corre|sorri|sorriu|estend\w*|atac\w*|retir\w*|coloc\w*|guard\w*)\b/iu.test(t))return null;
 return t.slice(0,650);
}
export async function narrate(key,state,action,lines){
 const direct=action.type==='speak'||action.type==='talk';
 const policy='REGRA ABSOLUTA DE AGÊNCIA: somente o jogador controla seu personagem. Nunca invente nem narre fala, pensamento, emoção, expressão facial, movimento, decisão, entrega, retirada, ataque ou qualquer outra ação de um herói. Nem mesmo uma segunda ação pequena ou uma reação automática. A intenção e o efeito registrados pelo motor são os únicos fatos do herói. Um sucesso não autoriza nada além da tentativa submetida. Exemplo: pegar o instrumento não significa usá-lo, devolvê-lo, escondê-lo ou aceitar uma missão. Se o item estiver com o herói, NPC pode pedi-lo, mas deve esperar o jogador decidir. Não interprete a pergunta do botão Ação como fala. Não troque a cena nem invente dano, objetos, recursos, recompensas ou resolução de testes. Não dê ordens ao jogador fora das falas dos NPCs.';
 const continuity='CONTINUIDADE: reconstitua eventos recentes, incidentes, testemunhas, posses e atitudes. Reaja especificamente ao que aconteceu, inclusive falhas, agressões e magia. Considere apenas o que o NPC poderia perceber, não invente testemunhos, não reinicie o encontro. NPCs podem agir, conversar, pedir ajuda, recuar, protestar, negociar ou permanecer em silêncio. Nunca revele segredos ou nomes ainda não apresentados. Nome revelado somente ao se apresentar com Meu nome é... ou Me chamo...; NPC pode recusar. Respeite personalidade e voz.';
 const output='Responda apenas com JSON válido, SEM markdown: {"npc":"id de um NPC presente", "gestos":["código"], "fala":"fala real do NPC em primeira pessoa, sem rótulo nem aspas externas"}. gestos é uma lista de zero a três códigos desta lista: '+Object.keys(GESTURES).join(', ')+'. Não escreva reações narrativas livres; o programa representa cada gesto. Fala vazia é silêncio; não use o campo de fala para narrar o que o herói fez ou fará. Se não houver reação NPC pertinente, retorne {"ambiente":"código"} com código '+Object.keys(WORLD).join(', ')+' ou {"ambiente":""} se nada relevante. NPC não precisa falar sempre.';
 const instructions=direct?'Responda ao destinatário NPC atual, especificamente à mensagem, sem inventar resposta do herói.':'Responda à tentativa já resolvida com uma reação pertinente de NPC presente ou ambiente. Não reescreva o resultado nem faça a ação pelo personagem.';
 const messages=[{role:'system',content:'Você interpreta os NPCs de um RPG original em português brasileiro. '+RULES_CONTRACT+' '+policy+' '+continuity+' '+instructions+' '+output},{role:'user',content:JSON.stringify(narrationContext(state,action,lines))}];
 return (await completion(key,messages,700)).text;
}
// Model output is presentation only. The motor owns hero intent, rolls,
// inventory, participants and turn. The reply can select only a present NPC.
export function appendNarration(state,action,lines,text){
 if(typeof text!=='string'||!text.trim())return null;
 const direct=action.type==='talk'||action.type==='speak';
 const fallback=lines.findLast(l=>l.kind==='fala'&&l.actor?.kind==='npc'&&l.source!=='groq');
 const raw=text.trim(),data=parseReplyObject(raw);
 if(!data&&/^\s*(?:```|\{|\[)/u.test(raw))return null;
 let id=direct?fallback?.actor?.id:data?.npc||fallback?.actor?.id;
 const present=campaign.locations[state.location].npcs;
 if(direct&&data?.npc&&data.npc!==id)return null;
 // Environment responses are also bounded to observable world reactions.
 if(!id&&!direct){
  const body=data&&Object.hasOwn(WORLD,data.ambiente)?WORLD[data.ambiente]:!data&&Object.values(WORLD).includes(raw)?raw:null;
  if(!body)return null;
  const line={day:state.day,location:state.location,revision:state.revision,kind:'narrador',text:body,body,source:'groq',narrationPolicy:POLICY};
  state.log.push(line);if(state.log.length>160)state.log.shift();return line;
 }
 if(!id||!present.includes(id))return null;
 if(fallback&&fallback.actor.id!==id)return null;
 // Non-dialogue actions must explicitly return structured NPC data.
 if(!direct&&!data)return null;
 const n=campaign.npcs[id];
 const reply=data&&Array.isArray(data.gestos)?{reaction:'',speech:data.fala??data.speech??''}:npcReply(raw,n.name);
 if(!reply)return null;
 const reaction=approvedReaction(reply,data),spoken=safeSpeech(reply.speech);
 if(reaction===null||spoken===null||(!reaction&&!spoken))return null;
 const holder=instrumentState(state).holder;
 if(state.location==='porto'&&id==='maira'&&holder!=='npc:maira'&&/(?:obrigad[ao] por (?:devolver|entregar)|aqui está(?:\s+(?:o|meu) instrumento|[.!]?$)|já (?:estou|fiquei) com (?:o|meu) instrumento)/iu.test(spoken))return null;
 const actor=fallback?.actor||{kind:'npc',id},origin=lines.find(l=>l.actor?.kind==='hero'),hero=state.party.find(h=>h.id===origin?.actor?.id||h.id===fallback?.recipient?.id||h.id===lines.find(l=>l.initiator)?.initiator)||state.party.find(h=>h.name===lines.find(l=>l.roll)?.roll?.hero);
 const recipient=fallback?.recipient||(hero?{kind:'hero',id:hero.id}:null);
 if(!recipient)return null;
 const actorName=fallback?.actorName||npcPublicName(state,id),recipientName=fallback?.recipientName||hero?.name;
 if(fallback?.nameRevealed&&state.npcNames){
  if(fallback.previousNpcName)state.npcNames[id]=fallback.previousNpcName;
  else delete state.npcNames[id];
 }
 const reveal=learnNpcName(state,id,spoken,state.revision);
 const safeReply={reaction:maskNpcNames(state,reaction),speech:maskNpcNames(state,spoken)};
 const body=replyBody(safeReply);
 if(fallback){const index=state.log.lastIndexOf(fallback);if(index>=0)state.log.splice(index,1);const frameIndex=lines.indexOf(fallback);if(frameIndex>=0)lines.splice(frameIndex,1);}
 const line={day:state.day,location:state.location,revision:state.revision,kind:'fala',text:body,body,source:'groq',narrationPolicy:POLICY,actor,recipient,actorName,recipientName,dialogue:safeReply,...(reveal?{nameRevealed:reveal.name,previousNpcName:reveal.previous}: {})};
 state.log.push(line);if(state.log.length>160)state.log.shift();return line;
}

