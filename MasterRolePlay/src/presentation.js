import {resolveParticipant,participant} from './dialogue.js';
export function battlePair(state,page){
 const isBarbarian=p=>p?.kind==='hero'&&p.artId==='barbaro';
 if((page?.kind==='combate'||page?.battleNarration)&&page.actor&&page.recipient&&[page.actor.kind,page.recipient.kind].includes('enemy'))return isBarbarian(page.actor)||isBarbarian(page.recipient)?{attacker:page.actor,target:page.recipient,action:true}:null;
 const b=state.combat,h=state.party[state.turn];
 if(b&&h.classId==='barbaro')return {attacker:resolveParticipant(state,participant('hero',h.id)),target:resolveParticipant(state,participant('enemy',b.enemy.id)),action:false};
 return null;
}
export function paginateText(text,maxChars=162){
 const words=String(text).split(/\s+/),out=[];let buf='';
 for(const w of words){if(buf.length&&buf.length+w.length+1>maxChars){out.push(buf);buf=w;}else buf+=(buf?' ':'')+w;}
 if(buf)out.push(buf);return out;
}
export const graphemes=text=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('pt-BR',{granularity:'grapheme'}).segment(text),s=>s.segment):Array.from(text);
