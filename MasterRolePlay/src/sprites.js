// Individual transparent WebP game sprites. Manifest populated with the drawings.
export const spriteFiles={
  'enemy-caranguejo':new URL('../assets/sprites/enemy-caranguejo.webp',import.meta.url).href,
  'enemy-corven':new URL('../assets/sprites/enemy-corven.webp',import.meta.url).href,
  'enemy-escorpiao':new URL('../assets/sprites/enemy-escorpiao.webp',import.meta.url).href,
  'enemy-espectro':new URL('../assets/sprites/enemy-espectro.webp',import.meta.url).href,
  'enemy-guardiao':new URL('../assets/sprites/enemy-guardiao.webp',import.meta.url).href,
  'enemy-harpia':new URL('../assets/sprites/enemy-harpia.webp',import.meta.url).href,
  'enemy-lobo':new URL('../assets/sprites/enemy-lobo.webp',import.meta.url).href,
  'enemy-lodo':new URL('../assets/sprites/enemy-lodo.webp',import.meta.url).href,
  'enemy-medusa':new URL('../assets/sprites/enemy-medusa.webp',import.meta.url).href,
  'enemy-sapo':new URL('../assets/sprites/enemy-sapo.webp',import.meta.url).href,
  'enemy-saqueador':new URL('../assets/sprites/enemy-saqueador.webp',import.meta.url).href,
  'enemy-serpente':new URL('../assets/sprites/enemy-serpente.webp',import.meta.url).href,
  'hero-arqueiro-f-battle':new URL('../assets/sprites/hero-arqueiro-f-battle.webp',import.meta.url).href,
  'hero-arqueiro-f-dialogue':new URL('../assets/sprites/hero-arqueiro-f-dialogue.webp',import.meta.url).href,
  'hero-arqueiro-m-battle':new URL('../assets/sprites/hero-arqueiro-m-battle.webp',import.meta.url).href,
  'hero-arqueiro-m-dialogue':new URL('../assets/sprites/hero-arqueiro-m-dialogue.webp',import.meta.url).href,
  'hero-barbaro-f-battle':new URL('../assets/sprites/hero-barbaro-f-battle.webp',import.meta.url).href,
  'hero-barbaro-f-dialogue':new URL('../assets/sprites/hero-barbaro-f-dialogue.webp',import.meta.url).href,
  'hero-barbaro-m-battle':new URL('../assets/sprites/hero-barbaro-m-battle.webp',import.meta.url).href,
  'hero-barbaro-m-dialogue':new URL('../assets/sprites/hero-barbaro-m-dialogue.webp',import.meta.url).href,
  'hero-guerreiro-f-battle':new URL('../assets/sprites/hero-guerreiro-f-battle.webp',import.meta.url).href,
  'hero-guerreiro-f-dialogue':new URL('../assets/sprites/hero-guerreiro-f-dialogue.webp',import.meta.url).href,
  'hero-guerreiro-m-battle':new URL('../assets/sprites/hero-guerreiro-m-battle.webp',import.meta.url).href,
  'hero-guerreiro-m-dialogue':new URL('../assets/sprites/hero-guerreiro-m-dialogue.webp',import.meta.url).href,
  'hero-ladrao-f-battle':new URL('../assets/sprites/hero-ladrao-f-battle.webp',import.meta.url).href,
  'hero-ladrao-f-dialogue':new URL('../assets/sprites/hero-ladrao-f-dialogue.webp',import.meta.url).href,
  'hero-ladrao-m-battle':new URL('../assets/sprites/hero-ladrao-m-battle.webp',import.meta.url).href,
  'hero-ladrao-m-dialogue':new URL('../assets/sprites/hero-ladrao-m-dialogue.webp',import.meta.url).href,
  'hero-mago-f-battle':new URL('../assets/sprites/hero-mago-f-battle.webp',import.meta.url).href,
  'hero-mago-f-dialogue':new URL('../assets/sprites/hero-mago-f-dialogue.webp',import.meta.url).href,
  'hero-mago-m-battle':new URL('../assets/sprites/hero-mago-m-battle.webp',import.meta.url).href,
  'hero-mago-m-dialogue':new URL('../assets/sprites/hero-mago-m-dialogue.webp',import.meta.url).href,
  'hero-novico-f-battle':new URL('../assets/sprites/hero-novico-f-battle.webp',import.meta.url).href,
  'hero-novico-f-dialogue':new URL('../assets/sprites/hero-novico-f-dialogue.webp',import.meta.url).href,
  'hero-novico-m-battle':new URL('../assets/sprites/hero-novico-m-battle.webp',import.meta.url).href,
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
export const enemyHeight={saqueador:1.82,lodo:2.7,espectro:2.25,guardiao:3.25,corven:2.35,sapo:1.95,lobo:1.55,escorpiao:1.9,harpia:2.25,serpente:2.6,medusa:2.8,caranguejo:1.85};
export const spriteKey=(kind,id,appearance,pose)=>kind==='hero'?'hero-'+id+'-'+(appearance==='feminine'?'f':'m')+'-'+(pose==='battle'?'battle':'dialogue'):kind+'-'+id;
export const spriteSrc=(kind,id,appearance,pose)=>spriteFiles[spriteKey(kind,id,appearance,pose)];
export const heightFor=(kind,id)=>((kind==='hero'?heroHeight:kind==='npc'?npcHeight:enemyHeight)[id]||1.8);
