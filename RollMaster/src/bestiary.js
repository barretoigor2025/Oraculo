import {species,sceneSpecies} from './bestiary-data.js';
const normalize=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const adapted = {
  espantalho_assombrado:{height:190,art:new URL('../assets/monsters/espantalho.webp',import.meta.url).href,avatar:new URL('../assets/monsters/espantalho-avatar.webp',import.meta.url).href},
  javali_ensandecido:{height:150,art:new URL('../assets/monsters/javali.webp',import.meta.url).href,avatar:new URL('../assets/monsters/javali-avatar.webp',import.meta.url).href},
  quay_grabber:{height:245,art:new URL('../assets/monsters/quay.webp',import.meta.url).href,avatar:new URL('../assets/monsters/quay-avatar.webp',import.meta.url).href},
  caranguejo_gigante:{height:115,art:new URL('../assets/monsters/caranguejo.webp',import.meta.url).href,avatar:new URL('../assets/monsters/caranguejo-avatar.webp',import.meta.url).href},
};
export function speciesFor(value){
  if(species[value])return species[value];
  const name=normalize(value).replace(/\s+\d+$/,'');
  if(/^espantalho(?:\s|$)/.test(name))return species.espantalho_assombrado;
  if(name==='mudwallower'||name==='mudwallowers')return species.caranguejo_gigante;
  return Object.values(species).find(s=>normalize(s.name)===name||normalize(s.id.replaceAll('_',' '))===name)||null;
}
export function monsterFor(value){
  const s=speciesFor(value);if(!s)return null;
  return {...s,...adapted[s.id],adapted:Boolean(adapted[s.id])};
}
export function monsterArt(value){
  const s=monsterFor(value);
  if(!s)return null;
  return s.art||new URL('../'+s.legacyArt,document.baseURI).href;
}
export function monsterPortrait(value){
  const s=monsterFor(value);
  return s?.avatar||(s&&typeof document!=='undefined'?new URL('../'+s.portrait,document.baseURI).href:null);
}
export function enemyLabel(value){
  const s=speciesFor(value);
  if(!s)return value;
  const legacy={'espantalho do tablado':'1','espantalho das macas':'2','espantalho das tendas':'3','espantalho do poco':'4'};
  const index=String(value).match(/\s(\d+)$/)?.[1]||legacy[normalize(value)];
  return index?s.name+' '+index:s.name;
}
export function speciesForScene(id){
  return [...new Set(sceneSpecies[id]||[])].map(id=>species[id]).filter(Boolean).map(({id,name,description,behavior})=>({id,name,description,behavior}));
}
export function fixedEnemyRoster(entries,sceneId){
  const allowed=sceneSpecies[sceneId]||[];
  const counts=new Map();
  const result=[];
  for(const e of entries){
    const s=speciesFor(e.speciesId||e.name);
    if(!s||!allowed.includes(s.id))continue;
    const count=(counts.get(s.id)||0)+1;
    if(count>allowed.filter(id=>id===s.id).length)continue;
    counts.set(s.id,count);
    const total=allowed.filter(id=>id===s.id).length;
    result.push({...e,name:total>1?s.name+' '+count:s.name,speciesId:s.id,instanceId:s.id+'_'+count,height:adapted[s.id]?.height});
  }
  return result;
}
