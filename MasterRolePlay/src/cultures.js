// Original traditions of Véspera. These are visual/cultural archetypes, not an
// imposed religion, alignment, mechanical class change or rule of ancestry.
export const spiritualCultures=Object.freeze({
 humano:Object.freeze({name:'Noviço',symbol:'✧',tradition:'Ordens e santuários de Véspera; símbolos e ritos próprios do arquipélago, sem religião real presumida.'}),
 elfo:Object.freeze({name:'Vidente',symbol:'☾',tradition:'Guardião ancestral de tradições élficas de cura, memória, natureza e estrelas; amuletos de sementes e madeira viva.'}),
 anao:Object.freeze({name:'Runista',symbol:'◇',tradition:'Guardião das runas, da forja e da memória dos clãs anões; cura e proteção por pedras, metais, inscrições e ritos ancestrais.'}),
 meioorc:Object.freeze({name:'Xamã',symbol:'◈',tradition:'Curandeiro e guardião espiritual dos clãs de tradição órquica; ritos ancestrais, ervas, talismãs de osso e madeira, sem vestes ou símbolos de igreja.'})
});
export const culturalClassName=(classId,race,baseName)=>classId==='novico'?(spiritualCultures[race]||spiritualCultures.humano).name:baseName;
export const culturalClassIcon=(classId,race,baseIcon)=>classId==='novico'?(spiritualCultures[race]||spiritualCultures.humano).symbol:baseIcon;
export const culturalClassContext=(classId,race)=>classId==='novico'?spiritualCultures[race]||spiritualCultures.humano:null;
