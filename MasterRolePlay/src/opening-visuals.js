// Canonical opening art. These frames depict Maíra's existing character
// design, not a new character. Only scenery and the three story illustrations
// belong here: never the player or a combat/dialogue sprite.
const frames={
 'maira-narrando':{src:new URL('../assets/opening-maira.webp',import.meta.url).href,alt:'A mulher dos mapas conta a história de Véspera à beira do porto.'},
 incidente:{src:new URL('../assets/opening-incidente.webp',import.meta.url).href,alt:'A cartógrafa se volta para uma carroça quebrada e deixa escapar seu instrumento de cobre.'},
 instrumento:{src:new URL('../assets/opening-instrumento.webp',import.meta.url).href,alt:'O instrumento de cobre da cartógrafa está caído entre as tábuas do cais, sem ninguém tocá-lo.'}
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
