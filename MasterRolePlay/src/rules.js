// Regras originais e compactas: d20, papéis de grupo e poderes por frequência.
// O Campaign Guide de LFR referencia D&D 4e; não é o livro de poderes.
// Estes poderes, valores e descrições pertencem ao nosso próprio cenário.
export const attributeNames=['Força','Constituição','Destreza','Inteligência','Sabedoria','Carisma'];
export const archetypes={
 guerreiro:{role:'Defensor',color:'#579be8',attributes:[18,16,12,10,12,10],abilities:[{id:'basic',name:'Corte de aço',type:'À vontade',desc:'Espada · dano físico.'},{id:'encounter',name:'Golpe certeiro',type:'1/encontro',desc:'Ataque preciso, +4 dano, +2 ao teste.'},{id:'daily',name:'Muralha azul',type:'1/descanso',desc:'Golpe poderoso, +7 dano; reduz a resposta inimiga.'}]},
 mago:{role:'Controlador',color:'#ae81ed',attributes:[10,12,14,18,16,10],abilities:[{id:'basic',name:'Faísca arcana',type:'À vontade',desc:'Projeção mágica à distância.'},{id:'encounter',name:'Raio de âmbar',type:'1/encontro',desc:'Raio preciso, +4 dano, +2 ao teste.'},{id:'daily',name:'Tempestade de runas',type:'1/descanso',desc:'Magia intensa, +7 dano; +2 ao teste.'}]},
 ladrao:{role:'Atacante',color:'#e16a61',attributes:[12,12,18,14,10,16],abilities:[{id:'basic',name:'Adaga rápida',type:'À vontade',desc:'Golpe ágil com Destreza.'},{id:'encounter',name:'Ataque furtivo',type:'1/encontro',desc:'Ponto vulnerável, +4 dano, +2 ao teste.'},{id:'daily',name:'Dança da lâmina',type:'1/descanso',desc:'Sequência de golpes, +7 dano, +2 ao teste.'}]},
 arqueiro:{role:'Atacante',color:'#80c787',attributes:[12,12,18,10,16,14],abilities:[{id:'basic',name:'Disparo de caça',type:'À vontade',desc:'Flecha à distância.'},{id:'encounter',name:'Mira precisa',type:'1/encontro',desc:'Flecha precisa, +4 dano, +2 ao teste.'},{id:'daily',name:'Chuva de flechas',type:'1/descanso',desc:'Rajada devastadora, +7 dano, +2 ao teste.'}]},
 novico:{role:'Líder / suporte',color:'#f0d58b',attributes:[10,14,12,10,18,16],abilities:[{id:'basic',name:'Luz consagrada',type:'À vontade',desc:'Luz ofensiva à distância.'},{id:'encounter',name:'Prece da aurora',type:'1/encontro',desc:'Restaura 12 PV ao aliado mais ferido.'},{id:'daily',name:'Bênção dos sinos',type:'1/descanso',desc:'Restaura 10 PV a cada aliado.'}]},
 barbaro:{role:'Atacante / resistente',color:'#b58a61',attributes:[18,16,14,10,12,10],abilities:[{id:'basic',name:'Machadada',type:'À vontade',desc:'Golpe pesado corpo a corpo.'},{id:'encounter',name:'Investida feroz',type:'1/encontro',desc:'Ataque brutal, +4 dano, +2 ao teste.'},{id:'daily',name:'Fúria da montanha',type:'1/descanso',desc:'+7 dano; reduz a resposta inimiga.'}]}
};
export const abilityCost={basic:0,encounter:2,daily:3};
export const attributesFor=h=>h.attributes||archetypes[h.classId].attributes;
export const abilityAvailable=(h,id,combat)=>id==='basic'||(h.energy>=abilityCost[id]&&(id==='encounter'?!combat?.used?.[h.id]:!h.dailyUsed));

// MasterRolePlay's original character building rules. Independent of LFR's published rules.
export const ATTRIBUTE_MIN=8, ATTRIBUTE_MAX=16, ATTRIBUTE_BUDGET=24;
export const races={
 humano:{name:'Humano',bonus:[1,0,0,1,0,1],heightScale:1},
 elfo:{name:'Elfo',bonus:[0,0,2,0,1,0],heightScale:1.035},
 anao:{name:'Anão',bonus:[1,2,0,0,0,0],heightScale:.76},
 meioorc:{name:'Meio-orc',bonus:[2,1,0,0,0,0],heightScale:1.09}
};
// Eligibility is a game rule, not an art check. All 24 current pairs are allowed.
// If a future campaign restricts a race, the creator and engine use this same list.
const allClassIds=Object.freeze(Object.keys(archetypes));
export const raceClassRules=Object.freeze({
 humano:allClassIds,elfo:allClassIds,anao:allClassIds,meioorc:allClassIds
});
export const classIdsForRace=race=>Object.hasOwn(raceClassRules,race)?raceClassRules[race]:[];
export const classAllowedForRace=(classId,race)=>Object.hasOwn(archetypes,classId)&&classIdsForRace(race).includes(classId);
export function compatibleClassForRace(race,preferred){
 const allowed=classIdsForRace(race);
 return allowed.includes(preferred)?preferred:(allowed[0]||null);
}
export const trainableSkills=['vigor','agilidade','investigar','influencia','forca','destreza','vitalidade','inteligencia','percepcao','carisma','atletismo','acrobacia','furtividade'];
const presets={guerreiro:[16,14,12,8,12,10],barbaro:[16,14,12,8,12,10],mago:[8,12,12,16,14,10],ladrao:[10,12,16,12,8,14],arqueiro:[10,12,16,8,14,12],novico:[8,12,12,10,16,14]};
const trainingPresets={guerreiro:['vigor','vitalidade'],barbaro:['vigor','forca'],mago:['investigar','inteligencia'],ladrao:['destreza','agilidade'],arqueiro:['destreza','percepcao'],novico:['percepcao','influencia']};
const branch=(name,entries,index)=>({name,nodes:entries.map(([name,description,effect],i)=>({id:`${index}-${i}`,name,description,effect,level:1+i*2,requires:i?`${index}-${i-1}`:null}))});
const paths=(a,b)=>[branch(a[0],a.slice(1),0),branch(b[0],b.slice(1),1)];
export const talentTrees={
 guerreiro:paths(['Bastião',['Escudo firme','+1 Defesa.',{defense:1}],['Estrutura de aço','+5 PV máximos.',{hp:5}],['Voto da muralha','+2 Defesa.',{defense:2}]],['Espadachim',['Mão de aço','+1 dano por ataque.',{damage:1}],['Corte exato','+1 no teste de ataque.',{accuracy:1}],['Lâmina decisiva','+3 dano em poderes de encontro.',{encounterDamage:3}]]),
 mago:paths(['Elementos',['Brasa viva','+1 dano por ataque mágico.',{damage:1}],['Condutor de relâmpagos','+2 dano em poderes de encontro.',{encounterDamage:2}],['Runas da tormenta','+4 dano em poderes diários.',{dailyDamage:4}]],['Arcanista',['Foco lúcido','+1 Mana máxima.',{energy:1}],['Precisão rúnica','+1 no teste de ataque.',{accuracy:1}],['Véu de âmbar','+2 Defesa.',{defense:2}]]),
 ladrao:paths(['Assassino',['Fio oculto','+1 dano por ataque.',{damage:1}],['Ponto cego','+1 no teste de ataque.',{accuracy:1}],['Sombra cortante','+3 dano em poderes de encontro.',{encounterDamage:3}]],['Trapaceiro',['Passo esquivo','+1 Defesa.',{defense:1}],['Fôlego da fuga','+2 Estamina máxima.',{energy:2}],['Escapista','+2 Defesa.',{defense:2}]]),
 arqueiro:paths(['Atirador',['Olho de falcão','+1 no teste de ataque.',{accuracy:1}],['Ponta perfurante','+2 dano por ataque.',{damage:2}],['Flecha do vendaval','+3 dano em poderes diários.',{dailyDamage:3}]],['Batedor',['Passo silencioso','+1 Defesa.',{defense:1}],['Fôlego da trilha','+2 Estamina máxima.',{energy:2}],['Sentinela da mata','+5 PV máximos.',{hp:5}]]),
 novico:paths(['Cura',['Mãos da alvorada','+2 PV em cada cura de poder.',{heal:2}],['Fonte serena','+2 Mana máxima.',{energy:2}],['Amparo radiante','+4 PV em cada cura de poder.',{heal:4}]],['Luz',['Luz firme','+1 dano ofensivo.',{damage:1}],['Selo protetor','+1 Defesa.',{defense:1}],['Chama do santuário','+2 no teste de ataque.',{accuracy:2}]]),
 barbaro:paths(['Fúria',['Braço brutal','+1 dano por ataque.',{damage:1}],['Golpe sísmico','+2 dano em poderes de encontro.',{encounterDamage:2}],['Fúria ancestral','+4 dano em poderes diários.',{dailyDamage:4}]],['Resistência',['Corpo de ferro','+4 PV máximos.',{hp:4}],['Couro da montanha','+1 Defesa.',{defense:1}],['Espírito indomável','+6 PV máximos.',{hp:6}]])
};
export const talentNodes=classId=>talentTrees[classId]?.flatMap(b=>b.nodes)||[];
export const pointsLeft=base=>ATTRIBUTE_BUDGET-base.reduce((n,v)=>n+v-ATTRIBUTE_MIN,0);
export const modifier=v=>Math.floor((v-10)/2);
export function recommendedBuild(classId,race='humano'){
 if(!classAllowedForRace(classId,race))throw Error('Classe incompatível com a raça escolhida.');
 return {race,base:[...presets[classId]],trained:[...trainingPresets[classId]],talent:'0-0'};
}
export const finalAttributes=build=>build.base.map((v,i)=>v+(races[build.race]?.bonus[i]||0));
export function validBuild(classId,build){
 return !!build&&classAllowedForRace(classId,build.race)&&Array.isArray(build.base)&&build.base.length===6&&build.base.every(v=>Number.isInteger(v)&&v>=ATTRIBUTE_MIN&&v<=ATTRIBUTE_MAX)&&pointsLeft(build.base)===0&&Array.isArray(build.trained)&&build.trained.length===2&&new Set(build.trained).size===2&&build.trained.every(k=>trainableSkills.includes(k))&&talentNodes(classId).some(n=>n.id===build.talent&&n.level===1);
}
export function validTalents(classId,level,ids){
 if(!Array.isArray(ids)||ids.length>level||new Set(ids).size!==ids.length)return false;
 return ids.every(id=>{const t=talentNodes(classId).find(n=>n.id===id);return t&&t.level<=level&&(!t.requires||ids.includes(t.requires))});
}
export const talentPoints=h=>Math.max(0,h.level-(h.talents?.length||0));
export function talentEffects(classId,ids=[]){
 const fx={hp:0,energy:0,defense:0,accuracy:0,damage:0,encounterDamage:0,dailyDamage:0,heal:0};
 for(const t of talentNodes(classId))if(ids.includes(t.id))for(const [k,v] of Object.entries(t.effect))fx[k]+=v;
 return fx;
}
export function canLearn(h,id){
 const list=h.talents||[],node=talentNodes(h.classId).find(n=>n.id===id);
 return !!node&&talentPoints(h)>0&&!list.includes(id)&&h.level>=node.level&&(!node.requires||list.includes(node.requires));
}
