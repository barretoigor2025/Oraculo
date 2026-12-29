// AI proposes difficulty and witnesses BEFORE the random roll. The reducer
// validates the proposal and remains the only authority over game mechanics.
import {campaign} from './campaign.js?v=20261229-6';
import {validSceneAttention,clearOwnerNotice} from './actions.js?v=20261222-5';
const skillIds=['vigor','agilidade','investigar','influencia','forca','destreza','vitalidade','inteligencia','percepcao','carisma','atletismo','acrobacia','furtividade'];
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
 const attention=raw.mode==='automatic'&&incident==='none'?(validSceneAttention(state,action,raw.attention,[...witnesses])||clearOwnerNotice(state,action,[...witnesses])):null;
 return {mode:raw.mode,skill:raw.mode==='test'?raw.skill:null,dc:raw.mode==='test'?raw.dc:null,witnesses:[...witnesses],witnessesOnFailure:[...onFailure],incident,...(attention?{attention}:{})};
}

export const resolvedWitnesses=(plan,success)=>plan?{...plan,witnesses:success?plan.witnesses:plan.witnessesOnFailure}:null;

// Specializations preserve older save sheets. General training can support a
// specialization, but a trained specialization never stacks the same +2 twice.
export const skillBase={atletismo:'vigor',acrobacia:'agilidade',furtividade:'agilidade'};
export function skillModifier(hero,skill){
 return hero.modifiers[skill]??hero.modifiers[skillBase[skill]];
}
export const skillBonus=(hero,skill)=>skillModifier(hero,skill)+Math.floor(hero.level/2);
export function officialRoll(hero,skill,dc,rng=Math.random,extra=0,attack=false){
 const die=1+Math.floor(rng()*20),bonus=skillBonus(hero,skill)+extra,total=die+bonus;
 return {die,bonus,total,dc,skill,hero:hero.name,success:attack?(die===20||(die!==1&&total>=dc)):total>=dc};
}
const short=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
export function validateSequence(state,action,raw){
 if(raw?.mode!=='test'||!Array.isArray(raw.steps)){
  const plan=validatePlan(state,action,raw);
  return {...plan,steps:plan.mode==='test'?[{...plan,label:short(raw.label,100)||'Resolver a tentativa',reason:short(raw.reason,240),requires:[]}]:[]};
 }
 if(!raw.steps.length||raw.steps.length>6)throw Error('O mestre deve separar de um a seis riscos significativos.');
 const steps=raw.steps.map((step,i)=>{
  if(!short(step.label,100)||!Array.isArray(step.requires??[])||(step.requires??[]).some(n=>!Number.isInteger(n)||n<0||n>=i))throw Error('Etapa ou dependência inválida.');
  const plan=validatePlan(state,action,{...step,mode:'test',witnesses:step.witnesses??raw.witnesses??[],witnessesOnFailure:step.witnessesOnFailure??raw.witnessesOnFailure??step.witnesses??raw.witnesses??[],incident:step.incident??'none'});
  return {...plan,label:short(step.label,100),reason:short(step.reason,240),requires:[...new Set(step.requires??[])]};
 });
 // A hostile attempt cannot evade the existing combat/incident rules.
 if(raw.incident==='assault'&&!steps.some(s=>s.incident==='assault'))steps[0].incident='assault';
 return {mode:'test',skill:steps[0].skill,dc:steps[0].dc,steps,witnesses:[],witnessesOnFailure:[],incident:raw.incident==='assault'?'assault':raw.incident==='threat'?'threat':'none'};
}
export function sequenceVerdict(state,action,sequence,hero){
 const plan=validateSequence(state,action,sequence.plan);
 if(plan.mode!=='test'||sequence.results.length!==plan.steps.length)throw Error('A tentativa ainda não foi resolvida.');
 const witnesses=new Set(),results=[];let incident='none';
 for(let i=0;i<plan.steps.length;i++){
  const step=plan.steps[i],entry=sequence.results[i];
  const blocked=step.requires.some(n=>!results[n]?.roll?.success);
  if(blocked){if(!entry?.skipped||entry.roll)throw Error('Etapa dependente inválida.');results.push({label:step.label,skill:step.skill,skipped:true,consequence:'Etapa não realizada: pré-requisito falhou.'});continue;}
  const r=entry?.roll;
  if(!r||!Number.isInteger(r.die)||r.die<1||r.die>20)throw Error('Dado da etapa inválido.');
  const official=officialRoll(hero,step.skill,step.dc,()=> (r.die-.5)/20,0,step.incident==='assault');
  if(Object.keys(official).some(k=>official[k]!==r[k]))throw Error('Resultado alterado.');
  for(const id of official.success?step.witnesses:step.witnessesOnFailure)witnesses.add(id);
  if(step.incident==='assault'||step.incident==='threat'&&incident==='none')incident=step.incident;
  results.push({label:step.label,skill:step.skill,roll:official,consequence:short(entry.consequence,600)});
 }
 const successes=results.filter(r=>r.roll?.success).length;
 return {mode:'test',skill:plan.skill,dc:plan.dc,success:successes===results.length,verdict:successes===results.length?'success':successes?'partial':'failure',witnesses:[...witnesses],witnessesOnFailure:[...witnesses],incident,results};
}

