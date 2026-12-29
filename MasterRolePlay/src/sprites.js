import {races} from './rules.js?v=20261229-8';
import {racialSpriteFiles,racialBattlePortraitFiles,racialMetrics} from './racial-art.js?v=20261230-2';
export {racialSpriteFiles,racialBattlePortraitFiles};
// One canonical full-body transparent sprite per identity; combat uses the same art.
export const spriteFiles={
  'enemy-caranguejo':new URL('../assets/sprites/enemy-caranguejo.webp',import.meta.url).href,
  'enemy-corven':new URL('../assets/sprites/enemy-corven.webp',import.meta.url).href,
  'enemy-escorpiao':new URL('../assets/sprites/enemy-escorpiao.webp',import.meta.url).href,
  'enemy-espectro':new URL('../assets/sprites/enemy-espectro.webp',import.meta.url).href,
  'enemy-guarda_local':new URL('../assets/sprites/enemy-guarda_local.webp',import.meta.url).href,
  'enemy-guardiao':new URL('../assets/sprites/enemy-guardiao.webp',import.meta.url).href,
  'enemy-harpia':new URL('../assets/sprites/enemy-harpia.webp',import.meta.url).href,
  'enemy-lobo':new URL('../assets/sprites/enemy-lobo.webp',import.meta.url).href,
  'enemy-lodo':new URL('../assets/sprites/enemy-lodo.webp',import.meta.url).href,
  'enemy-medusa':new URL('../assets/sprites/enemy-medusa.webp',import.meta.url).href,
  'enemy-sapo':new URL('../assets/sprites/enemy-sapo.webp',import.meta.url).href,
  'enemy-saqueador':new URL('../assets/sprites/enemy-saqueador.webp',import.meta.url).href,
  'enemy-serpente':new URL('../assets/sprites/enemy-serpente.webp',import.meta.url).href,
  'hero-arqueiro-f-dialogue':new URL('../assets/sprites/hero-arqueiro-f-dialogue.webp',import.meta.url).href,
  'hero-arqueiro-m-dialogue':new URL('../assets/sprites/hero-arqueiro-m-dialogue.webp',import.meta.url).href,
  'hero-barbaro-f-dialogue':new URL('../assets/sprites/hero-barbaro-f-dialogue.webp',import.meta.url).href,
  'hero-barbaro-m-dialogue':new URL('../assets/sprites/hero-barbaro-m-dialogue.webp',import.meta.url).href,
  'hero-guerreiro-f-dialogue':new URL('../assets/sprites/hero-guerreiro-f-dialogue.webp',import.meta.url).href,
  'hero-guerreiro-m-dialogue':new URL('../assets/sprites/hero-guerreiro-m-dialogue.webp',import.meta.url).href,
  'hero-ladrao-f-dialogue':new URL('../assets/sprites/hero-ladrao-f-dialogue.webp',import.meta.url).href,
  'hero-ladrao-m-dialogue':new URL('../assets/sprites/hero-ladrao-m-dialogue.webp',import.meta.url).href,
  'hero-mago-f-dialogue':new URL('../assets/sprites/hero-mago-f-dialogue.webp',import.meta.url).href,
  'hero-mago-m-dialogue':new URL('../assets/sprites/hero-mago-m-dialogue.webp',import.meta.url).href,
  'hero-novico-f-dialogue':new URL('../assets/sprites/hero-novico-f-dialogue.webp',import.meta.url).href,
  'hero-novico-m-dialogue':new URL('../assets/sprites/hero-novico-m-dialogue.webp',import.meta.url).href,
  'npc-aru':new URL('../assets/sprites/npc-aru.webp',import.meta.url).href,
  'npc-corven':new URL('../assets/sprites/npc-corven.webp',import.meta.url).href,
  'npc-isela':new URL('../assets/sprites/npc-isela.webp',import.meta.url).href,
  'npc-lina':new URL('../assets/sprites/npc-lina.webp',import.meta.url).href,
  'npc-maira':new URL('../assets/sprites/npc-maira.webp',import.meta.url).href,
  'npc-nara':new URL('../assets/sprites/npc-nara.webp',import.meta.url).href,
  'npc-olmo':new URL('../assets/sprites/npc-olmo.webp',import.meta.url).href,
  'npc-teodoro':new URL('../assets/sprites/npc-teodoro.webp',import.meta.url).href
};
export const heroHeight={guerreiro:1.82,mago:1.80,ladrao:1.70,arqueiro:1.80,novico:1.78,barbaro:2.05};
export const npcHeight={maira:1.73,teodoro:1.9,isela:1.76,aru:1.83,lina:1.72,corven:1.86,nara:1.64,olmo:1.74};
export const enemyHeight={guarda_local:1.82,saqueador:1.82,lodo:2.7,espectro:2.25,guardiao:3.25,corven:2.35,sapo:1.95,lobo:1.55,escorpiao:1.9,harpia:2.25,serpente:2.6,medusa:2.8,caranguejo:1.85};
export const spriteKey=(kind,id,appearance,pose)=>kind==='hero'?'hero-'+id+'-'+(appearance==='feminine'?'f':'m')+'-dialogue':kind+'-'+id;
export const raceArtKey=(race,id,appearance)=>
 [race,id,appearance==='feminine'?'f':'m'].join('-');
// Never represent a non-human hero by another race's full-body sprite.
export const spriteSrc=(kind,id,appearance,pose,race='humano')=>kind==='hero'&&race!=='humano'?racialSpriteFiles[raceArtKey(race,id,appearance)]:spriteFiles[spriteKey(kind,id,appearance,pose)];
export const heightFor=(kind,id,race='humano')=>((kind==='hero'?heroHeight:kind==='npc'?npcHeight:enemyHeight)[id]||1.8)*(kind==='hero'?(races[race]?.heightScale||1):1);

// Actual silhouette dimensions, with approximate head-to-floor fractions where weapons extend above the head.
const spriteMetrics={
  'enemy-caranguejo':[590,496,1],
  'enemy-corven':[407,500,1],
  'enemy-escorpiao':[559,468,1],
  'enemy-espectro':[706,850,1],
  'enemy-guarda_local':[532,850,1],
  'enemy-guardiao':[487,503,1],
  'enemy-harpia':[518,471,1],
  'enemy-lobo':[531,388,1],
  'enemy-lodo':[504,499,1],
  'enemy-medusa':[477,501,1],
  'enemy-sapo':[850,571,1],
  'enemy-saqueador':[442,499,1],
  'enemy-serpente':[792,850,1],
  'hero-arqueiro-f-dialogue':[281,720,0.95],
  'hero-arqueiro-m-dialogue':[295,720,0.95],
  'hero-barbaro-f-dialogue':[538,850,0.99],
  'hero-barbaro-m-dialogue':[555,850,0.99],
  'hero-guerreiro-f-dialogue':[437,850,1],
  'hero-guerreiro-m-dialogue':[484,850,1],
  'hero-ladrao-f-dialogue':[382,850,1],
  'hero-ladrao-m-dialogue':[399,850,1],
  'hero-mago-f-dialogue':[282,720,0.96],
  'hero-mago-m-dialogue':[314,720,0.965],
  'hero-novico-f-dialogue':[264,850,0.94],
  'hero-novico-m-dialogue':[257,850,0.925],
  'npc-aru':[256,486,1],
  'npc-corven':[208,517,1],
  'npc-isela':[273,485,1],
  'npc-lina':[197,515,1],
  'npc-maira':[235,479,1],
  'npc-nara':[264,511,1],
  'npc-olmo':[235,514,1],
  'npc-teodoro':[442,720,1]
};
export function displayMetrics(kind,id,appearance,race){const [w,h,f]=(kind==='hero'?racialMetrics[raceArtKey(race,id,appearance)]:null)||spriteMetrics[spriteKey(kind,id,appearance)]||[1,2,1];const height=heightFor(kind,id,race)/f;return {height,width:height*w/h};}

// One common metre-to-pixel scale for the creator, independent of the art's width.
// Reserve enough space for the largest / widest race-class combination, including weapons.
export const creationScale=Object.freeze(Object.keys(heroHeight).flatMap(id=>['masculine','feminine'].flatMap(appearance=>Object.keys(races).map(race=>displayMetrics('hero',id,appearance,race)))).reduce((max,metric)=>({height:Math.max(max.height,metric.height),width:Math.max(max.width,metric.width)}),{height:0,width:0}));
export function creationSize(id,appearance,race,viewportWidth,viewportHeight){
 const m=displayMetrics('hero',id,appearance,race),pixelsPerMetre=Math.min(viewportWidth/creationScale.width,viewportHeight/creationScale.height);
 return {width:m.width*pixelsPerMetre,height:m.height*pixelsPerMetre,bodyHeight:heightFor('hero',id,race)*pixelsPerMetre,pixelsPerMetre};
}

export const battlePortraits={
 guerreiro:{masculine:new URL('../assets/sprites/guerreiro-card-m.webp',import.meta.url).href,feminine:new URL('../assets/sprites/guerreiro-card-f.webp',import.meta.url).href},
 mago:{masculine:new URL('../assets/sprites/mago-card-m.webp',import.meta.url).href,feminine:new URL('../assets/sprites/mago-card-f.webp',import.meta.url).href},
 ladrao:{masculine:new URL('../assets/sprites/ladrao-card-m.webp',import.meta.url).href,feminine:new URL('../assets/sprites/ladrao-card-f.webp',import.meta.url).href},
 arqueiro:{masculine:new URL('../assets/sprites/arqueiro-card-m.webp',import.meta.url).href,feminine:new URL('../assets/sprites/arqueiro-card-f.webp',import.meta.url).href},
 novico:{masculine:new URL('../assets/sprites/novico-card-m.webp',import.meta.url).href,feminine:new URL('../assets/sprites/novico-card-f.webp',import.meta.url).href},
 barbaro:{masculine:new URL('../assets/sprites/barbarian-card-m.webp',import.meta.url).href,feminine:new URL('../assets/sprites/barbarian-card-f.webp',import.meta.url).href}
};

export const battlePortraitSrc=(id,appearance='masculine',race='humano')=>race==='humano'?battlePortraits[id]?.[appearance==='feminine'?'feminine':'masculine']:racialBattlePortraitFiles[raceArtKey(race,id,appearance)];



export function avatarSrc(kind,id,appearance,race='humano'){
 const key=raceArtKey(race,id,appearance);
 return kind==='hero'&&(racialSpriteFiles[key]||racialBattlePortraitFiles[key])||spriteSrc(kind,id,appearance,'dialogue',race);
}
