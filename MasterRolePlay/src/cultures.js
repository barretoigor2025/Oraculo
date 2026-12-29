// Original traditions of Véspera. These are visual/cultural archetypes, not an
// imposed religion, alignment, mechanical class change or rule of ancestry.
export const spiritualCultures=Object.freeze({
 humano:Object.freeze({name:'Noviço',symbol:'✧',tradition:'Ordens e santuários de Véspera; símbolos e ritos próprios do arquipélago, sem religião real presumida.'}),
 elfo:Object.freeze({name:'Vidente',symbol:'☾',tradition:'Guardião ancestral de tradições élficas de cura, memória, natureza e estrelas; amuletos de sementes e madeira viva.'}),
 anao:Object.freeze({name:'Runista',symbol:'◇',tradition:'Guardião das runas, da forja e da memória dos clãs anões; cura e proteção por pedras, metais, inscrições e ritos ancestrais.'}),
 meioorc:Object.freeze({name:'Xamã',symbol:'◈',tradition:'Curandeiro e guardião espiritual dos clãs de tradição órquica; ritos ancestrais, ervas, talismãs de osso e madeira, sem vestes ou símbolos de igreja.'})
});
export const culturalClassName=(classId,race,baseName)=>classId==='novico'?(spiritualCultures[race]||spiritualCultures.humano).name:baseName;
export const culturalClassIcon=(classId,race,baseIcon)=>classId==='novico'?(spiritualCultures[race]||spiritualCultures.humano).symbol:classId==='guerreiro'&&race==='anao'?'⚒':baseIcon;
export const culturalClassContext=(classId,race)=>classId==='novico'?spiritualCultures[race]||spiritualCultures.humano:null;

// Anões guerreiros de Véspera usam o martelo de uma mão e o escudo.
// O identificador, dano, alcance e custos permanecem os mesmos.
const dwarfWarrior=(classId,race)=>classId==='guerreiro'&&race==='anao';
export function culturalEquipment(classId,race,gear){
 if(!dwarfWarrior(classId,race))return [...gear];
 return gear.map(item=>item==='Espada'?'Martelo de guerra':item);
}
export function culturalAbilities(classId,race,abilities){
 if(!dwarfWarrior(classId,race))return abilities;
 return abilities.map(a=>a.id==='basic'?{...a,name:'Martelada de aço',desc:'Martelo de guerra · dano físico.'}:a);
}
export function culturalTalentTree(classId,race,branches){
 if(!dwarfWarrior(classId,race))return branches;
 return branches.map((branch,i)=>i===1?{...branch,name:'Martelador',nodes:branch.nodes.map((n,j)=>({...n,name:j===1?'Golpe exato':j===2?'Impacto decisivo':n.name}))}:branch);
}
export const culturalEquipmentContext=(classId,race)=>dwarfWarrior(classId,race)?'Guerreiro anão: martelo de guerra de uma mão e escudo de forja; nunca espada como equipamento padrão.':null;
