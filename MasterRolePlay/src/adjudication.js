// AI proposes difficulty and witnesses BEFORE the random roll. The reducer
// validates the proposal and remains the only authority over game mechanics.
import {campaign} from './campaign.js';
const skillIds=['vigor','agilidade','investigar','influencia','forca','destreza','vitalidade','inteligencia','percepcao','carisma'];
export function validatePlan(state,action,raw){
 if(!raw||!['automatic','test','blocked'].includes(raw.mode))throw Error('O mestre não definiu como resolver a tentativa.');
 if(raw.mode==='test'&&(!skillIds.includes(raw.skill)||!Number.isInteger(raw.dc)||raw.dc<6||raw.dc>24))throw Error('O mestre retornou um teste inválido.');
 const present=campaign.locations[state.location].npcs;
 if(!Array.isArray(raw.witnesses)||raw.witnesses.some(id=>!present.includes(id)))throw Error('O mestre indicou uma testemunha ausente.');
 const target=action.type==='speak'?(action.target||'npc:'+action.npc):null;
 const witnesses=new Set(raw.witnesses);
 if(target?.startsWith('npc:')&&present.includes(target.slice(4)))witnesses.add(target.slice(4));
 const incident=action.type==='free'&&['none','threat','assault'].includes(raw.incident)?raw.incident:'none';
 if(incident==='assault'&&raw.mode==='automatic')throw Error('Uma agressão exige um teste.');
 return {mode:raw.mode,skill:raw.mode==='test'?raw.skill:null,dc:raw.mode==='test'?raw.dc:null,witnesses:[...witnesses],incident};
}
