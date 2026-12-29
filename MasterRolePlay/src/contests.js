import {instrumentAction,instrumentState} from './actions.js?v=20261229-7';
import {officialRoll} from './adjudication.js?v=20261229-7';
import {skills} from './engine.js?v=20261230-4';

const pickers=(s,entries)=>Object.keys(entries).filter(id=>entries[id].action?.type==='free'&&entries[id].plan?.mode!=='blocked'&&instrumentAction(s,entries[id].action.text)==='pickup'&&instrumentState(s).holder===null);
const normalized=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const physicalSkill=(text,steps)=>{
 const t=normalized(text);
 return /furtiv|discret|sem.*perceber|sorrateir/.test(t)?'furtividade':/forca|empurr|pux|arranc/.test(t)?'atletismo':/salt|rolar|acrob/.test(t)?'acrobacia':/correr|corrida|rapid|rapidez/.test(t)?'agilidade':steps.find(x=>['destreza','agilidade','atletismo','acrobacia','furtividade','forca','vigor'].includes(x.skill))?.skill||'destreza';
};
export function knownContest(s,entries){return pickers(s,entries).length>1;}
export function assignContests(s,entries,proposals){
 if(!Array.isArray(proposals)||proposals.length>6)throw Error('Plano de disputas inválido.');
 const next=structuredClone(entries),groups=[],pickup=pickers(s,entries);
 if(pickup.length>1)groups.push({kind:'instrumento',participants:pickup.map(id=>{
  const seq=entries[id],steps=seq.plan.steps||[],skill=physicalSkill(seq.action.text,steps);
  return {hero:id,skill,reuseStep:steps.length===1&&steps[0].skill===skill?0:null};
 })});
 for(const raw of proposals){
  const members=raw?.participants;
  if(!Array.isArray(members)||members.length<2||members.length>4||new Set(members.map(x=>x.hero)).size!==members.length||members.some(x=>!Object.hasOwn(entries,x.hero)||entries[x.hero].action?.type==='pass'||entries[x.hero].plan.mode==='blocked'||!Object.hasOwn(skills,x.skill)))throw Error('Participantes ou perícias inválidos na disputa.');
  // The canonical object already has its own exclusive contest. A second
  // proposal involving exactly the same risk would duplicate the roll.
  if(pickup.length>1&&members.length===pickup.length&&members.every(x=>pickup.includes(x.hero)))continue;
  if(groups.some(g=>g.participants.length===members.length&&g.participants.every(p=>members.some(x=>x.hero===p.hero))))continue;
  groups.push({kind:'opposition',participants:members});
 }
 for(const seq of Object.values(next))seq.contests=[];
 for(const [i,group] of groups.entries())for(const member of group.participants){
  const seq=next[member.hero],step=seq.plan.steps?.[member.reuseStep],previous=seq.results?.[member.reuseStep]?.roll;
  const reused=Number.isInteger(member.reuseStep)&&step?.skill===member.skill&&previous?.skill===member.skill;
  seq.contests.push({id:'contest-'+i,kind:group.kind,skill:member.skill,label:group.kind==='instrumento'?'Disputa pelo instrumento':'Teste resistido da sua tentativa',reuseStep:reused?member.reuseStep:null,roll:reused?previous:null,confirmed:reused});
 }
 for(const seq of Object.values(next))if(seq.contests.some(c=>!c.confirmed))seq.phase='contest-ready';
 return next;
}
export const nextContest=seq=>seq?.contests?.find(c=>!c.confirmed);
export function rollContest(s,seq,rng=Math.random){
 if(seq.phase!=='contest-ready')throw Error('A disputa não está pronta.');
 const c=nextContest(seq),hero=s.party.find(h=>h.id===seq.hero);
 if(!c||c.roll||!hero)throw Error('Teste indisponível.');
 c.roll=officialRoll(hero,c.skill,0,rng);seq.phase='contest-rolled';
}
export function confirmContest(seq){
 if(seq.phase!=='contest-rolled')throw Error('Role o dado da disputa primeiro.');
 const c=nextContest(seq);if(!c?.roll)throw Error('Resultado ausente.');
 c.confirmed=true;seq.phase=nextContest(seq)?'contest-ready':'submitted';
}
export function contestVerdicts(s,entries){
 if(knownContest(s,entries)&&!Object.values(entries).some(e=>e.contests?.some(c=>c.kind==='instrumento')))throw Error('É necessário planejar a disputa antes de resolver a rodada.');
 const groups=new Map();
 for(const [id,seq] of Object.entries(entries))for(const c of seq.contests||[]){
  const r=c.roll,hero=s.party.find(h=>h.id===id);
  if(!c.confirmed||!r||!hero||!Object.hasOwn(skills,c.skill)||!Number.isInteger(r.die)||r.die<1||r.die>20)throw Error('Disputa ainda não confirmada.');
  const previous=c.reuseStep===null?null:seq.results?.[c.reuseStep]?.roll;
  const official=c.reuseStep===null?officialRoll(hero,c.skill,0,()=> (r.die-.5)/20):previous;
  if(!official||Object.keys(official).some(k=>official[k]!==r[k])||r.skill!==c.skill)throw Error('Resultado de disputa alterado.');
  const eligible=seq.plan.mode!=='blocked'&&(seq.results||[]).every(x=>x.roll?.success===true);
  const group=groups.get(c.id)||{id:c.id,kind:c.kind,members:[]};
  if(group.kind!==c.kind||group.members.some(m=>m.hero===id))throw Error('Disputa inconsistente.');
  group.members.push({hero:id,total:r.total,eligible,roll:r,skill:c.skill,reused:c.reuseStep!==null});groups.set(c.id,group);
 }
 return [...groups.values()].map(g=>{
  if(g.members.length<2)throw Error('Disputa incompleta.');
  const sorted=g.members.filter(m=>m.eligible).sort((a,b)=>b.total-a.total),winner=sorted.length&&sorted[0].total!==sorted[1]?.total?sorted[0].hero:null;
  return {...g,winner,tie:sorted.length>1&&sorted[0].total===sorted[1].total,blocked:g.members.filter(m=>m.hero!==winner).map(m=>m.hero)};
 });
}
