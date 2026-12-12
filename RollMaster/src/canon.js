import { cast } from './mhoried-data.js';

const normalize = value => String(value || '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const bounded = (value,max=500) => typeof value==='string' ? value.trim().slice(0,max) : '';
const safe = value => Math.max(-100,Math.min(100,value));
const castByName=new Map(Object.entries(cast).map(([id,npc])=>[normalize(npc.name),id]));
function entity(value,party=[]) {
  const name=bounded(value,100);
  if(!name)return null;
  if(Object.hasOwn(cast,name))return {id:name,name:cast[name].name};
  const player=party.find(p=>normalize(p.name||p)===normalize(name)||'player:'+normalize(p.name||p)===name);
  if(player)return {id:'player:'+normalize(player.name||player),name:player.name||player};
  if(name.startsWith('entity:'))return {id:name,name:name.slice(7)};
  const exact=castByName.get(normalize(name));
  const aliases=normalize(name).length>=3 ? Object.entries(cast).filter(([,npc])=>normalize(npc.name).split(' ').includes(normalize(name))) : [];
  const canonical=exact || (aliases.length===1 ? aliases[0][0] : null);
  return canonical ? {id:canonical,name:cast[canonical].name} : {id:'entity:'+normalize(name),name};
}
const seed = [
  ['npc_finn_willowheel','npc_catherine_laskaris',45,30,'Conhecimento antigo','Conhece Catherine desde criança e prestou serviços à família ducal.'],
  ['npc_catherine_laskaris','npc_finn_willowheel',35,20,'Relação profissional antiga','Conhece Finn desde a infância; ele trabalha ocasionalmente como informante.'],
  ['npc_bishop_methodios','npc_catherine_laskaris',35,15,'Respeito institucional','Atua como moderador entre Igreja e ducado.'],
  ['npc_aelar_eisenli','npc_fariborz_piromante',-20,0,'Perseguição contratual','Busca capturar Fariborz vivo; é uma missão profissional.'],
  ['npc_gregoras_pellos','npc_catherine_laskaris',65,40,'Lealdade e serviço','Emissário militar e braço direito da Duquesa.'],
  ['npc_catherine_laskaris','npc_gregoras_pellos',60,30,'Confiança profissional','Delega ao veterano missões reservadas.'],
  ['npc_catherine_laskaris','npc_mac_ronan',0,0,'Correspondência reservada','Mantém correspondência secreta com Mac Rónán.'],
  ['npc_mac_ronan','npc_ysoria',0,0,'Conhecimento antigo','Conhecia Ysoria antes de sua corrupção.'],
  ['npc_catherine_laskaris','npc_duque_oswald_thool',60,75,'Família','Preocupação com o irmão desaparecido.'],
  ['npc_valmorien','npc_principe_kalos',75,45,'Lealdade','Assassina de elite leal ao príncipe.'],
  ['npc_wulfram_chifrado','npc_mutter_grimmhaar',0,0,'Família','Mutter é sua mãe.'],
  ['npc_muirenn','npc_mac_ronan',70,50,'Aprendizagem','Aprendiz leal ao alto druida.'],
  ['npc_blunkin_esmaga_cranios','npc_rei_chutter',-20,-20,'Aliança forçada','Subordinação imposta.'],
  ['npc_choir_necromante','npc_rei_chutter',-55,-40,'Rivalidade','Traiu o rei após trabalhar para ele.'],
];
export function newCanon() {
  const relations={};
  for(const [from,to,trust,affinity,bond,reason] of seed){
    const a=entity(from),b=entity(to);
    relations[a.id+'→'+b.id]={from:a.id,fromName:a.name,to:b.id,toName:b.name,trust,affinity,bond,reason,revision:0,knownTo:[]};
  }
  return {facts:{},relations};
}
function names(value,party) {
  return Array.isArray(value) ? [...new Set(value.map(item=>entity(item,party)?.id).filter(Boolean))].slice(0,20) : [];
}
export function applyCanon(memory, entry, party=[]) {
  const current=memory||newCanon();
  const facts={...current.facts},relations={...newCanon().relations,...current.relations};
  const actor=entity(entry.actor,party)?.id;
  for(const fact of (Array.isArray(entry.facts)?entry.facts:[]).slice(0,12)){
    const key=normalize(bounded(fact?.key,100)),detail=bounded(fact?.detail,700);
    if(!key||!detail)continue;
    facts[key]={key,detail,entities:names(fact.entities,party),knownTo:names(fact.knownTo,party),revision:entry.id??0};
  }
  for(const change of (Array.isArray(entry.relations)?entry.relations:[]).slice(0,16)){
    const from=entity(change?.from,party),to=entity(change?.to,party);
    const reason=bounded(change?.reason,500);
    if(!from||!to||from.id===to.id||!reason)continue;
    // A player's declared relationship is their own; other players cannot assign it.
    if(from.id.startsWith('player:') && (from.id!==actor || (entry.masterTurn&&!entry.reaction)))continue;
    const key=from.id+'→'+to.id;
    const previous=relations[key]||{trust:0,affinity:0,bond:'Neutra',knownTo:[]};
    const delta=value=>Number.isInteger(value)?Math.max(-30,Math.min(30,value)):0;
    const knownTo=[...new Set([...names(change.knownTo,party),...(from.id.startsWith('player:')?[from.id]:[])])];
    relations[key]={from:from.id,fromName:from.name,to:to.id,toName:to.name,trust:safe(previous.trust+delta(change.trustDelta)),
      affinity:safe(previous.affinity+delta(change.affinityDelta)),bond:bounded(change.bond,100)||previous.bond,reason,knownTo,revision:entry.id??0};
  }
  return {facts,relations};
}
export function canonicalRecall(memory, history, context) {
  const current=memory||newCanon();
  const query=normalize([context.actor,context.recipient,context.intent,...(context.cast||[]).map(p=>p.name)].join(' '));
  const words=new Set(query.split(' ').filter(word=>word.length>3));
  const score=value=>normalize(JSON.stringify(value)).split(' ').reduce((n,word)=>n+(words.has(word)?1:0),0);
  const relevance=(a,b)=>score(b)-score(a)||(b.revision||b.id||0)-(a.revision||a.id||0);
  const fit=(items,budget)=>{
    const chosen=[]; let size=0;
    for(const item of items){const length=JSON.stringify(item).length;if(size+length>budget)continue;chosen.push(item);size+=length;}
    return chosen;
  };
  const allFacts=Object.values(current.facts||{}).sort(relevance);
  const allRelations=Object.values({...newCanon().relations,...current.relations}).sort(relevance);
  const previous=history.slice(0,-4);
  const recalls=fit([...previous].sort(relevance).map(e=>({id:e.id,actor:e.actor,intent:e.intent,reaction:e.reaction,ability:e.ability,arrival:e.arrival,sceneId:e.sceneId,result:e.result?{total:e.result.total,success:e.result.success,combat:e.result.combat}:null,events:e.events,privateTo:e.privateTo})),4000).sort((a,b)=>(a.id||0)-(b.id||0));
  // A chronological compact overview complements exact, relevance-ranked earlier events.
  const perTurn=Math.max(20,Math.floor(3200/Math.max(1,history.length)));
  const chronology=fit(history.map(e=>({id:e.id,summary:[e.masterTurn?.name||e.actor,e.intent,e.reaction,e.ability?.name,...(e.arrival||[]),...(e.events||[]).map(v=>[v.speaker,v.action,v.line].filter(Boolean).join(' '))].filter(Boolean).join(' · ').slice(0,perTurn),privateTo:e.privateTo})),6500);
  return {
    recordedTurns:history.length, chronology,
    facts:fit(allFacts,5500),
    relations:fit(allRelations,5500),
    recalledEvents:recalls,
    totalFacts:allFacts.length,totalRelations:allRelations.length,
  };
}
export function visibleRelations(memory,profile,party) {
  const viewer=entity(profile.name,party)?.id;
  return Object.values(memory?.relations||{}).filter(r=>r.knownTo.includes(viewer)||r.from===viewer);
}
