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
