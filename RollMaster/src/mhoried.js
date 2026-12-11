import { cast, scenes } from './mhoried-data.js';

export const startScene = 'mhoried_market';
export const opening = scenes[startScene];
export const prologue = scenes.prologo.intro;

export function availableScenes(id, visited) {
  return scenes[id].routes.filter(next => scenes[next].requires.every(required => visited.has(required)));
}

export function campaignContext(id, visited) {
  const scene = scenes[id];
  return {
    title: 'Beast of Black Keep',
    setting: prologue,
    current: { id, title: scene.title, act: scene.act, intro: scene.intro, notes: scene.notes },
    cast: scene.npcs.flatMap(npc => {
      const item = cast[npc];
      return item ? [{ name: item.name, personality: item.personality, voice: item.voice, knowledge: item.knowledge }] : [];
    }),
    routes: availableScenes(id, visited).map(next => ({ id: next, title: scenes[next].title })),
  };
}

export function campaignAsset(path) {
  return new URL(`../${path}`, document.baseURI).href;
}

export function portraitFor(name) {
  const normalized = normalize(name);
  const npc = Object.values(cast).find(item => normalize(item.name) === normalized);
  return npc?.portrait ? campaignAsset(npc.portrait) : '';
}

function normalize(name) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export { scenes };
