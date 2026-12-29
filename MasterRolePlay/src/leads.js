// A quest can be mechanically available without the party knowing it exists.
// A lead is recorded only with a narrative event the party can actually read.
import {campaign} from './campaign.js?v=20261229-7';

export const huntKey=id=>'hunt:'+id;
export const leadKnown=(s,key)=>!!(s.storyHooks?.[key]?.offered||(key.startsWith('hunt:')?(s.hunts?.[key.slice(5)]||s.combat?.hunt===key.slice(5)):s.quests?.[key]));
export function revealLead(s,key,event){
 if(leadKnown(s,key))return false;
 s.storyHooks??={};
 s.storyHooks[key]={revision:event.revision,location:s.location,npc:event.actor?.kind==='npc'?event.actor.id:null,offered:true};
 event.storyLeads=[...new Set([...(event.storyLeads||[]),key])];
 return true;
}
export const openQuests=s=>campaign.quests.filter(q=>q.loc===s.location&&!s.quests[q.id]&&q.requires.every(id=>s.quests[id]?.status==='done'));
export const undiscoveredHunts=s=>Object.entries(campaign.hunts).filter(([id,h])=>h.loc===s.location&&!leadKnown(s,huntKey(id)));

// Local circumstances, not a list of future missions. These describe what
// the adventurers encounter on arriving at an unlocked location.
export const arrivalLeads={
 q02:'Perto da ponte, uma mercadora organiza barris para a distribuição de água. Dois cobradores discutem com os moradores na passagem.',
 q03:'O guardião das plantas observa as raízes das campânulas, que vibram em intervalos irregulares. Há marcas de afinação nas estufas.',
 q04:'O capitão da guarda está junto aos arquivos. Ele pediu que lhe tragam provas sobre as irregularidades na distribuição de água.',
 q05:'As válvulas do dique estão descobertas. O guardião das plantas indica o mecanismo que regula a passagem da água entre as ilhas.',
 q06:'Nas salinas, os habitantes indicam uma oficina cuja porta está lacrada por dentro. Há sinais de que alguém ainda está lá.',
 q07:'Na torre, a jovem de veste ritual trabalha junto às placas de bronze; os sinos e suas vibrações podem ajudar a compreender o mecanismo.',
 q08:'A oficina abandonada e os arquivos guardam caixas lacradas de registros da distribuição de água. A hidróloga procura documentos que esclareçam a origem das ordens.',
 q09:'Os representantes das ilhas se reúnem junto à cisterna. O capitão aguarda as provas antes de iniciar a discussão.',
 q10:'O administrador está junto às válvulas da cisterna central. O mandato do conselho permite que a investigação chegue até ele.'
};
