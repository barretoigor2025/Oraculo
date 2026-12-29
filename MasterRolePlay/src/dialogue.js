// Stable identity for narrative events, independent of whose mechanical turn is next.
import {campaign} from './campaign.js?v=20261229-7';
import {playerIntent,attemptText} from './actions.js?v=20261229-7';
export const participant=(kind,id)=>({kind,id});
export function resolveParticipant(s,ref){
 if(!ref||typeof ref.id!=='string')return null;
 if(ref.kind==='hero'){const h=s.party.find(p=>p.id===ref.id);return h?{...ref,name:h.name,artId:h.classId,appearance:h.appearance,race:h.race||'humano'}:null;}
 if(ref.kind==='npc'&&Object.hasOwn(campaign.npcs,ref.id))return {...ref,name:npcPublicName(s,ref.id),artId:ref.id};
 if(ref.kind==='enemy'&&Object.hasOwn(campaign.enemies,ref.id))return {...ref,name:maskNpcNames(s,campaign.enemies[ref.id].name),artId:ref.id};
 return null;
}
export function speechTargets(s,actorId){
 return [...campaign.locations[s.location].npcs.map(id=>({value:'npc:'+id,ref:participant('npc',id),name:npcPublicName(s,id)})),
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
 if(actor&&line.actorName)actor={...actor,name:line.actorName};
 if(recipient&&line.recipientName)recipient={...recipient,name:line.recipientName};
 speaker=actor?.name||speaker;
 // Old saves may contain an unparsed free-action reply. Never render that
 // response as narration: it was not constrained to NPCs.
 if(line.source==='groq'&&line.kind==='narrador'&&!line.narrationPolicy)text='Narração anterior não validada.';
 if(line.kind==='acao'&&actor?.kind==='hero'&&!line.intent)text=attemptText(actor.name,playerIntent(text));
 if(!(actor?.kind==='hero'&&['fala','acao'].includes(line.kind)))text=maskNpcNames(s,text);
 const dialogue=line.dialogue?{reaction:maskNpcNames(s,line.dialogue.reaction),speech:maskNpcNames(s,line.dialogue.speech)}:null;
 const parts=storyParts(text,line.kind,actor,dialogue);
 return {resultText:line.resultText?maskNpcNames(s,line.resultText):null,intent:line.intent,intro:line.intro,openingIncident:line.openingIncident,storyLeads:line.storyLeads||[],nameRevealed:line.nameRevealed,speaker,text:parts.map(p=>p.text).join(''),parts,kind:line.kind,actor,recipient,roll:line.roll||null,damage:line.damage,combatActions,battleNarration:!!line.battleNarration,source:line.source};
}


// Text stays plain and safe; semantic runs are used only by the presenter.
const cleanText=value=>String(value??'').replace(/\s+/gu,' ').trim();
const withoutOuterQuotes=value=>{
 let s=cleanText(value);
 if((s.startsWith('“')&&s.endsWith('”'))||(s.startsWith('"')&&s.endsWith('"')))s=s.slice(1,-1).trim();
 return s;
};
const quoted=value=>'“'+withoutOuterQuotes(value)+'”';
const withoutSpeakerPrefix=(value,name)=>{
 let s=cleanText(value);
 if(!name)return s;
 for(const alias of [...new Set([name,name.split(' ')[0]])]){
  if(s.toLocaleLowerCase('pt-BR').startsWith(alias.toLocaleLowerCase('pt-BR')+':'))return s.slice(alias.length+1).trim();
 }
 return s;
};
const withoutReactionSubject=(value,name)=>{
 let s=withoutSpeakerPrefix(value,name);
 if(!name)return s;
 for(const alias of [...new Set([name,name.split(' ')[0]])]){
  if(s.toLocaleLowerCase('pt-BR').startsWith(alias.toLocaleLowerCase('pt-BR')+' ')){
   s=s.slice(alias.length).trim();return s.charAt(0).toLocaleUpperCase('pt-BR')+s.slice(1);
  }
 }
 return s;
};
// JSON is parsed before semantic formatting. Never send braces or field labels
// returned by a model into the typewriter. Only the two known spellings are read.
export function parseReplyObject(text){
 if(typeof text!=='string')return null;
 const raw=text.trim().replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,'').trim();
 if(!raw.startsWith('{'))return null;
 try{const value=JSON.parse(raw);return value&&typeof value==='object'&&!Array.isArray(value)?value:null;}catch{return null;}
}
export function legacyUntrustedNarration(line){
 return line.source==='groq'&&line.kind==='narrador'&&!line.narrationPolicy;
}
export function npcReply(text,name){
 if(typeof text!=='string'||!text.trim())return null;
 const raw=text.trim().replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,'').trim();
 if(raw.startsWith('{')){
  try{
   const data=parseReplyObject(raw);
   if(!data)return null;
   const r=data.reacao??data.reaction, f=data.fala??data.speech;
   if(typeof r!=='string'||typeof f!=='string')return null;
   const reaction=withoutReactionSubject(r,name).slice(0,450).trim(),speech=withoutOuterQuotes(withoutSpeakerPrefix(f,name)).slice(0,650).trim();
   if(!reaction&&!speech)return null;
   return {reaction,speech};
  }catch{return null;}
 }
 // Compatibility: old models may return prose with quotations or just speech.
 const plain=withoutSpeakerPrefix(raw,name);
 if(!plain)return null;
 const match=plain.match(/^(.*?)\s*(?:“([^”]+)”|"([^"]+)")\s*(.*)$/u);
 if(match){
  const reaction=withoutReactionSubject([match[1],match[4]].filter(Boolean).join(' '),name).slice(0,450).trim();
  return {reaction,speech:cleanText(match[2]??match[3]).slice(0,650)};
 }
 return {reaction:'',speech:withoutOuterQuotes(plain).slice(0,650)};
}
export const replyBody=reply=>[reply.reaction,reply.speech?quoted(reply.speech):''].filter(Boolean).join(' ');

export function storyParts(text,kind,actor,dialogue){
 if(dialogue&&typeof dialogue.reaction==='string'&&typeof dialogue.speech==='string'){
  const runs=[];
  if(dialogue.reaction)runs.push({kind:'reaction',text:cleanText(dialogue.reaction)+(dialogue.speech?' ':'')});
  if(dialogue.speech)runs.push({kind:'speech',text:quoted(dialogue.speech)});
  if(runs.length)return runs;
 }
 const plain=cleanText(text);
 // A player controls their own words; never mistake the quoted content for narration.
 if(kind==='fala'&&actor?.kind==='hero')return [{kind:'speech',text:quoted(plain)}];
 if(kind==='acao'&&actor?.kind==='hero')return [{kind:'reaction',text:plain}];
 const runs=[],matches=plain.matchAll(/“[^”]+”|"[^"]+"/gu);let end=0;
 for(const m of matches){
  if(m.index>end)runs.push({kind:'reaction',text:plain.slice(end,m.index)});
  runs.push({kind:'speech',text:quoted(m[0])});end=m.index+m[0].length;
 }
 if(end<plain.length)runs.push({kind:'reaction',text:plain.slice(end)});
 if(kind==='fala'&&!runs.some(p=>p.kind==='speech'))return [{kind:'speech',text:quoted(plain)}];
 return runs.length?runs:[{kind:'reaction',text:plain}];
}

// NPC names are shared discoveries, not labels exposed from the campaign data.
export function npcNameRecord(s,id){
 const record=s.npcNames?.[id];
 if(record&&typeof record.name==='string')return record;
 // Old saves: recover only actual introductions from preserved NPC dialogue.
 if(!s.npcNames)for(const line of [...(s.log||[])].reverse()){
  if(line.kind==='fala'&&line.actor?.kind==='npc'&&line.actor.id===id){
   const name=introductionName(id,line.dialogue?.speech??line.body??line.text);
   if(name)return {name,revision:line.revision??0};
  }
 }
 return null;
}
export function npcPublicName(s,id,beforeRevision=Infinity){
 const npc=campaign.npcs[id],record=npcNameRecord(s,id);
 return record&&record.revision<beforeRevision?record.name:npc?.publicName||'Desconhecido';
}
const reEscape=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
export function introductionName(id,text){
 const n=campaign.npcs[id];if(!n||typeof text!=='string')return null;
 const namePattern=[n.name,n.alias].filter(Boolean).map(reEscape).join('|');
 const rx=new RegExp('(?:\\bme chamo|\\bmeu nome (?:é|e)|\\bchamo-me|\\b(?:eu )?sou|\\b(?:pode|podem) me chamar de)\\s+(?:o\\s+|a\\s+)?('+namePattern+')(?![\\p{L}\\p{N}])','iu');
 const m=text.match(rx);
 return m?([n.name,n.alias].find(x=>x?.toLocaleLowerCase('pt-BR')===m[1].toLocaleLowerCase('pt-BR'))||m[1]):null;
}
export function isNameQuestion(text){
 const t=String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return /(?:qual|diga|dizer|pergunt[oa]|saber|inform[ae]).{0,35}\b(?:nome|se chama)\b|\b(?:seu|teu) nome\b|\bcomo (?:voce )?se chama\b|\bcomo (?:posso|devo|podemos) (?:te |lhe )?chamar\b|\bquem (?:e voce|voce e|es tu)\b/.test(t);
}
export function learnNpcName(s,id,speech,revision){
 const name=introductionName(id,speech);if(!name)return null;
 const old=npcNameRecord(s,id);
 if(old?.name===name||old?.name===campaign.npcs[id].name)return null;
 s.npcNames??=Object.fromEntries(Object.keys(campaign.npcs).map(k=>[k,npcNameRecord(s,k)]).filter(([,v])=>v));
 s.npcNames[id]={name,revision};
 return {name,previous:old};
}
export function maskNpcNames(s,text,beforeRevision=Infinity){
 let out=String(text??'');
 for(const [id,n] of Object.entries(campaign.npcs)){
  const label=npcPublicName(s,id,beforeRevision);
  if(label===n.name)continue;
  for(const name of [...new Set([n.name,n.alias])].filter(Boolean)){
   if(name===label)continue;
   out=out.replace(new RegExp('(?<![\\p{L}\\p{N}_])'+reEscape(name)+'(?![\\p{L}\\p{N}_])','giu'),()=>label);
  }
 }
 return out;
}

