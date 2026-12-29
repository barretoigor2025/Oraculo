import {resolveParticipant,participant} from './dialogue.js?v=20261229-7';
const unique=refs=>[...new Map(refs.filter(Boolean).map(ref=>[ref.kind+':'+ref.id,ref])).values()];
const isBattleRef=ref=>ref&&['hero','enemy'].includes(ref.kind);
// Each action owns its participants and roll; a joint action never borrows
// the next active player's portrait or the last global die.
export function battlePair(state,page){
 const source=Array.isArray(page?.combatActions)&&page.combatActions.length?page.combatActions:
 (page?.kind==='combate'||page?.battleNarration)&&page.actor&&page.recipient?[page]:[];
 const actions=source.filter(a=>isBattleRef(a.actor)&&isBattleRef(a.recipient)).map(a=>({actor:a.actor,recipient:a.recipient,roll:a.roll||null,damage:Number.isFinite(a.damage)?a.damage:null,text:a.text||a.body||''}));
 if(actions.length){
  const attackers=unique(actions.map(a=>a.actor)),targets=unique(actions.map(a=>a.recipient));
  const refs=unique([...attackers,...targets]);
  return {attacker:attackers[0],target:targets[0],attackers,targets,heroes:refs.filter(r=>r.kind==='hero'),enemies:refs.filter(r=>r.kind==='enemy'),actions,action:true};
 }
 const b=state.combat,h=state.party[state.turn];
 if(b&&h&&(!page||page.kind==='combate'||page.battleNarration)){
  const attacker=resolveParticipant(state,participant('hero',h.id)),target=resolveParticipant(state,participant('enemy',b.enemy.id));
  if(attacker&&target)return {attacker,target,attackers:[attacker],targets:[target],heroes:[attacker],enemies:[target],actions:[],action:false};
 }
 return null;
}
export function cardMotion(pair,ref,side){
 const same=(a,b)=>a?.id===b?.id&&a?.kind===b?.kind;
 return pair.actions.some(a=>same(a.actor,ref)&&a.roll)?'strike':pair.actions.some(a=>same(a.recipient,ref)&&a.roll?.success===true&&a.damage>0)?'impact':'idle';
}
const enemyFacing={guarda_local:'left',corven:'right',caranguejo:'left',escorpiao:'left',espectro:'left',guardiao:'front',harpia:'left',lobo:'left',lodo:'front',medusa:'front',sapo:'left',saqueador:'left',serpente:'left'};
export function nativeFacing(ref){
 if(ref.kind==='hero')return 'left';
 return enemyFacing[ref.artId]||'front';
}
export function mirrorCard(ref,side){
 const facing=nativeFacing(ref),desired=side==='left'?'right':'left';
 return facing!=='front'&&facing!==desired;
}
export function paginateText(text,maxChars=162){
 const words=String(text).split(/\s+/),out=[];let buf='';
 for(const w of words){if(buf.length&&buf.length+w.length+1>maxChars){out.push(buf);buf=w;}else buf+=(buf?' ':'')+w;}
 if(buf)out.push(buf);return out;
}
export const graphemes=text=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('pt-BR',{granularity:'grapheme'}).segment(text),s=>s.segment):Array.from(text);



// Keep semantic colour runs across word-wrapped pages, including continued quotes.
// Whitespace is normalised exactly as paginateText, preserving all words.
export function paginateParts(parts,maxChars=162){
 const pages=[];let current=[],length=0,space=false;
 const add=(kind,text)=>{if(!text)return;const previous=current.at(-1);if(previous?.kind===kind)previous.text+=text;else current.push({kind,text});length+=text.length;};
 const flush=()=>{if(length)pages.push({parts:current,text:current.map(p=>p.text).join('')});current=[];length=0;};
 for(const part of parts){
  for(const token of String(part.text).match(/\s+|\S+/gu)||[]){
   if(/^\s+$/u.test(token)){space=true;continue;}
   if(length&&space&&length+1+token.length>maxChars)flush();
   if(length&&space)add(part.kind,' ');
   add(part.kind,token);space=false;
  }
 }
 flush();return pages;
}

// MindRolePlay entrance: presentation only, not a change to the shared game state.
// Persist the start time through full UI renders so typing, overlays and polling
// never restart the same entrance. Each actual new speaker event may enter again.
export const SCENE_ENTRANCE_MS=620;
export function sceneEntrance(previous,scope,cast,event,now){
 const next={scope,eventKey:event.key};
 for(const side of ['left','right']){
  const ref=cast[side],identity=ref?JSON.stringify([ref.kind,ref.id,ref.artId,ref.appearance,ref.race]):null;
  const old=previous?.[side];
  const speaking=ref&&event.actor?.kind===ref.kind&&event.actor?.id===ref.id;
  const changed=!!identity&&(previous?.scope!==scope||old?.identity!==identity||(speaking&&previous?.eventKey!==event.key));
  const startedAt=identity?(changed?now:(old?.startedAt??now)):null;
  const elapsed=startedAt===null?SCENE_ENTRANCE_MS:Math.max(0,now-startedAt);
  next[side]={identity,startedAt,animate:!!identity&&elapsed<SCENE_ENTRANCE_MS,elapsed};
 }
 return next;
}

