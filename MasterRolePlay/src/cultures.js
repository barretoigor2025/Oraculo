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

// Anões guerreiros de Véspera usam martelo de guerra de duas mãos e armadura de forja.
// Não remover escudos já possuídos por personagens salvos: só o equipamento inicial muda.
// O identificador, dano, alcance e custos permanecem os mesmos.
const dwarfWarrior=(classId,race)=>classId==='guerreiro'&&race==='anao';
export function culturalEquipment(classId,race,gear,{starter=false}={}){
 if(!dwarfWarrior(classId,race))return [...gear];
 return gear.filter(item=>!(starter&&item==='Escudo')).map(item=>item==='Espada'?'Martelo de guerra':starter&&item==='Armadura'?'Armadura de forja':item);
}
export function culturalAbilities(classId,race,abilities){
 if(!dwarfWarrior(classId,race))return abilities;
 return abilities.map(a=>a.id==='basic'?{...a,name:'Martelada de aço',desc:'Martelo de guerra de duas mãos · dano físico.'}:a);
}
export function culturalTalentTree(classId,race,branches){
 if(!dwarfWarrior(classId,race))return branches;
 return branches.map((branch,i)=>i===1?{...branch,name:'Martelador',nodes:branch.nodes.map((n,j)=>({...n,name:j===1?'Golpe exato':j===2?'Impacto decisivo':n.name}))}:{...branch,nodes:branch.nodes.map((n,j)=>j===0?{...n,name:'Guarda de aço'}:n)});
}
// Vocabulário visual para o mestre vivo; não impõe biotipo, personalidade ou
// restrições mecânicas a personagens personalizados. Descreve a arte padrão.
export const equipmentTraditions=Object.freeze({
 elfo:Object.freeze({
  guerreiro:'Armadura foliar de metal fino, espada esbelta e escudo orgânico.',
  mago:'Cajado de madeira viva com cristal arcano violeta; manto leve com grafismos de folhas e estrelas.',
  ladrao:'Lâminas finas de forja élfica, couro discreto e fibras de camuflagem.',
  arqueiro:'Arco orgânico de madeira viva e aljava leve.',
  novico:'Vidente: bastão de madeira viva, sementes e motivos celestes; não vestes de igreja.',
  barbaro:'Machado pesado de duas mãos com metal de formas vegetais, porte atlético.'
 }),
 anao:Object.freeze({
  guerreiro:'Martelo de guerra monumental de duas mãos e armadura de forja; sem espada ou escudo como equipamento inicial padrão. Escudos que já existam no inventário são reservas, não empunhados com o martelo.',
  mago:'Cajado de aço e bronze com cristal violeta engastado, placas geométricas de forja e lã escura.',
  ladrao:'Adagas curtas e retas de forja precisa, placas discretas e couro com fechos angulares.',
  arqueiro:'Arco recurvo compacto de madeira e chifre com reforço de metal de precisão, aljava com encaixes forjados.',
  novico:'Runista: bastão monumental de metal com cabeça geométrica de runas âmbar, vestes de mestre-artesão; sem símbolos de igreja.',
  barbaro:'Machado colossal de duas mãos de metal bem forjado, braçadeiras e ombreiras gravadas.'
 }),
 meioorc:Object.freeze({
  guerreiro:'Lâmina pesada de ferro bruto, escudo de couro e ferro e placas amarradas por tiras, dentes e couro cru.',
  mago:'Cajado de madeira retorcida com foco mineral violeta, couro e cordas desfiadas; a arte padrão mostra um arcanista órquico seco, ossudo e encurvado, sem corpo de bárbaro e sem roupão humano.',
  ladrao:'Adagas rústicas, tiras e couro leve flexível; a arte padrão mostra um órquico fibroso e furtivo.',
  arqueiro:'Arco de madeira e chifre, cordas, couro leve e aljava; a arte padrão mostra um caçador órquico longilíneo e alerta.',
  novico:'Xamã: cajado ancestral nodoso, ervas, dentes, ossos e penas; a arte padrão mostra um órquico velho e fibroso, distinto de mago e sem vestes de igreja.',
  barbaro:'Machado de ferro bruto de duas mãos, couro, peles e amarrações, musculatura maciça.'
 })
});
export const culturalEquipmentContext=(classId,race)=>equipmentTraditions[race]?.[classId]||null;
