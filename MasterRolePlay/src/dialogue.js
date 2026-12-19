// Stable identity for narrative events, independent of whose mechanical turn is next.
import {campaign} from './campaign.js';
export const participant=(kind,id)=>({kind,id});
export function resolveParticipant(s,ref){
 if(!ref||typeof ref.id!=='string')return null;
 if(ref.kind==='hero'){const h=s.party.find(p=>p.id===ref.id);return h?{...ref,name:h.name,artId:h.classId,appearance:h.appearance,race:h.race||'humano'}:null;}
 if(ref.kind==='npc'&&Object.hasOwn(campaign.npcs,ref.id))return {...ref,name:campaign.npcs[ref.id].name,artId:ref.id};
 if(ref.kind==='enemy'&&Object.hasOwn(campaign.enemies,ref.id))return {...ref,name:campaign.enemies[ref.id].name,artId:ref.id};
 return null;
}
export function speechTargets(s,actorId){
 return [...campaign.locations[s.location].npcs.map(id=>({value:'npc:'+id,ref:participant('npc',id),name:campaign.npcs[id].name})),
 ...s.party.filter(h=>h.id!==actorId&&h.hp>0).map(h=>({value:'hero:'+h.id,ref:participant('hero',h.id),name:h.name}))];
}
export function readTarget(s,actorId,target){
 return speechTargets(s,actorId).find(t=>t.value===target)?.ref||null;
}
const category={narrador:'Narrador',dado:'Teste',fala:'Diálogo',missao:'Missão',combate:'Combate',sistema:'Sistema',acao:'Ação'};
export function describeLine(s,line){
 let actor=resolveParticipant(s,line.actor),recipient=resolveParticipant(s,line.recipient),speaker=actor?.name||category[line.kind]||'Narrador',text=line.body??line.text;
 // Compatibility with older saved games and room frames without actor IDs.
 if(!actor&&!line.body&&(line.kind==='fala'||line.kind==='acao')){
  const ix=text.indexOf(':');
  if(ix>0){
   const prefix=text.slice(0,ix),names=[...s.party.map(h=>resolveParticipant(s,participant('hero',h.id))),...Object.keys(campaign.npcs).map(id=>resolveParticipant(s,participant('npc',id)))];
   const from=names.find(p=>p&&p.name===prefix)||names.find(p=>p&&prefix.startsWith(p.name+' para '));
   if(from){actor=from;speaker=from.name;text=text.slice(ix+1).trim();recipient=names.find(p=>p&&prefix===from.name+' para '+p.name)||null;}
  }
 }
 const combatActions=Array.isArray(line.combatActions)?line.combatActions.map(a=>({actor:resolveParticipant(s,a.actor),recipient:resolveParticipant(s,a.recipient),text:String(a.body??a.text??''),roll:a.roll||null,damage:a.damage})).filter(a=>a.actor&&a.recipient):null;
 return {speaker,text,kind:line.kind,actor,recipient,roll:line.roll||null,damage:line.damage,combatActions,battleNarration:!!line.battleNarration,source:line.source};
}
