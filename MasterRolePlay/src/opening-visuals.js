// Canonical opening art. These frames depict Maíra's existing character
// design, not a new character. Only scenery and the four story illustrations
// belong here: never the player or a combat/dialogue sprite.
const frames={
 'maira-narrando':{src:new URL('../assets/opening-maira.webp',import.meta.url).href,alt:'A mulher dos mapas conta a história de Véspera à beira do porto.'},
 'antes-incidente':{src:new URL('../assets/opening-antes.webp',import.meta.url).href,alt:'A cartógrafa lê suas cartas no cais; à esquerda, a carroça está inteira e carrega um barril.'},
 incidente:{src:new URL('../assets/opening-incidente.svg?v=20270103-5',import.meta.url).href,alt:'A confusão no Porto de Brumal: o eixo da carroça partiu, o barril rolou e derrubou uma banca, a fila de água se assusta, guardas tentam acalmá-la e o pequeno instrumento de cobre escapa da bolsa da cartógrafa.'},
 instrumento:{src:new URL('../assets/opening-instrumento.svg?v=20270103-5',import.meta.url).href,alt:'Entre as tábuas: a cartógrafa procura o instrumento no deque sem encontrá-lo, enquanto ele está encaixado na fresta entre as tábuas ao lado da bota dela, com a borda de cobre brilhando.'}
};
export const openingFrame=visual=>Object.hasOwn(frames,visual)?frames[visual]:null;
// The log is authoritative for gameplay. A prologue saved before this
// revision receives the current presentation by its stable page index,
// without modifying the stored logs, player, progress, or world state.
export function openingIntroPage(page,opening){
 const current=opening[page.intro.index];
 if(!current)return page;
 const text=current.text;
 return {...page,intro:{...page.intro,title:current.title,scene:current.scene,visual:current.visual??null},text,parts:[{kind:'speech',text}]};
}
