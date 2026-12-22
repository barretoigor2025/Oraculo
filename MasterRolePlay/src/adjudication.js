// AI proposes difficulty and witnesses BEFORE the random roll. The reducer
// validates the proposal and remains the only authority over game mechanics.
import {campaign} from './campaign.js';
const skillIds=['vigor','agilidade','investigar','influencia','forca','destreza','vitalidade','inteligencia','percepcao','carisma'];
export function validatePlan(state,action,raw){
 if(!raw||!['automatic','test','blocked'].includes(raw.mode))throw Error('O mestre não definiu como resolver a tentativa.');
 if(raw.mode==='test'&&(!skillIds.includes(raw.skill)||!Number.isInteger(raw.dc)||raw.dc<6||raw.dc>24))throw Error('O mestre retornou um teste inválido.');
 const present=campaign.locations[state.location].npcs;
 const validWitnesses=ids=>Array.isArray(ids)&&ids.every(id=>present.includes(id));
 if(!validWitnesses(raw.witnesses)||raw.witnessesOnFailure!==undefined&&!validWitnesses(raw.witnessesOnFailure))throw Error('O mestre indicou uma testemunha ausente.');
 const target=action.type==='speak'?(action.target||'npc:'+action.npc):null;
 const witnesses=new Set(raw.witnesses),onFailure=new Set(raw.witnessesOnFailure??raw.witnesses);
 if(target?.startsWith('npc:')&&present.includes(target.slice(4))){witnesses.add(target.slice(4));onFailure.add(target.slice(4));}
 const incident=action.type==='free'&&['none','threat','assault'].includes(raw.incident)?raw.incident:'none';
 if(incident==='assault'&&raw.mode==='automatic')throw Error('Uma agressão exige um teste.');
 return {mode:raw.mode,skill:raw.mode==='test'?raw.skill:null,dc:raw.mode==='test'?raw.dc:null,witnesses:[...witnesses],witnessesOnFailure:[...onFailure],incident};
}

export const resolvedWitnesses=(plan,success)=>plan?{...plan,witnesses:success?plan.witnesses:plan.witnessesOnFailure}:null;
