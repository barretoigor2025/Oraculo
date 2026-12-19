// Original illustrations, compressed as WebP. Vite resolves static asset URLs.
const heroSheet=new URL('../assets/heroes.webp',import.meta.url).href;
const heroineSheet=new URL('../assets/heroines.webp',import.meta.url).href;
const npcSheet=new URL('../assets/npcs.webp',import.meta.url).href;
const enemySheet=new URL('../assets/monsters.webp',import.meta.url).href;
const extraEnemySheet=new URL('../assets/monster-preview.webp',import.meta.url).href;
export const mapArt=new URL('../assets/map.webp',import.meta.url).href;
const scenes={
 porto:new URL('../assets/scene-porto.webp',import.meta.url).href,
 mercado:new URL('../assets/scene-mercado.webp',import.meta.url).href,
 jardim:new URL('../assets/scene-jardim.webp',import.meta.url).href,
 vigilia:new URL('../assets/scene-vigilia.webp',import.meta.url).href,
 dique:new URL('../assets/scene-dique.webp',import.meta.url).href,
 salinas:new URL('../assets/scene-salinas.webp',import.meta.url).href,
 observatorio:new URL('../assets/scene-observatorio.webp',import.meta.url).href,
 arquivo:new URL('../assets/scene-arquivo.webp',import.meta.url).href,
 conselho:new URL('../assets/scene-conselho.webp',import.meta.url).href,
 cisterna:new URL('../assets/scene-cisterna.webp',import.meta.url).href
};
const heroIds=['guerreiro','mago','ladrao','arqueiro','novico','barbaro'];
const npcIds=['maira','teodoro','isela','aru','lina','corven','nara','olmo'];
const enemyIds=['saqueador','lodo','espectro','guardiao','corven','sapo'];
const extraEnemyIds=['lobo','escorpiao','harpia','serpente','medusa','caranguejo'];
function tile(url,cols,rows,index){const x=index%cols,y=Math.floor(index/cols);return {url,cols,rows,x,y};}
export function artFor(kind,id,appearance='masculine'){
 if(kind==='hero')return tile(appearance==='feminine'?heroineSheet:heroSheet,3,2,Math.max(0,heroIds.indexOf(id)));
 if(kind==='npc')return tile(npcSheet,4,2,Math.max(0,npcIds.indexOf(id)));
 if(kind==='enemy')return extraEnemyIds.includes(id)?tile(extraEnemySheet,3,2,extraEnemyIds.indexOf(id)):tile(enemySheet,3,2,Math.max(0,enemyIds.indexOf(id)));
 return tile(scenes[id]||scenes.porto,1,1,0);
}
export function tileStyle(kind,id,appearance){
 const t=artFor(kind,id,appearance);
 if(kind==='scene')return 'background-image:url("'+t.url+'");background-size:cover;background-position:center';
 return 'background-image:url("'+t.url+'");background-size:'+100*t.cols+'% '+100*t.rows+'%;background-position:'+ (t.cols===1?0:t.x/(t.cols-1)*100)+'% '+(t.rows===1?0:t.y/(t.rows-1)*100)+'%';
}
