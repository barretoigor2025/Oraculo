import { themes, sceneDirections, npcDirections } from './mhoried-director.js';
import { cast, scenes } from './mhoried-data.js';

export const startScene = 'mhoried_market';
export const opening = scenes[startScene];
export const prologue = scenes.prologo.intro;

export function availableScenes(id, visited) {
  return scenes[id].routes.filter(next => scenes[next].requires.every(required => visited.has(required)));
}

export function campaignContext(id, visited, memory = {}) {
  const scene = scenes[id];
  return {
    title: 'Beast of Black Keep',
    setting: prologue,
    themes,
    current: { id, title: scene.title, act: scene.act, intro: scene.intro, notes: scene.notes, direction: sceneDirections[id] || '' },
    cast: scene.npcs.flatMap(npc => {
      const item = cast[npc];
      return item ? [{ id: npc, name: item.name, personality: item.personality, voice: item.voice, knowledge: item.knowledge, direction: npcDirections[npc], continuity: memory[npc] || '' }] : [];
    }),
    routes: availableScenes(id, visited).map(next => ({ id: next, title: scenes[next].title })),
  };
}

export function mergeNpcContinuity(memory, updates) {
  const next = { ...memory };
  if (!Array.isArray(updates)) return next;
  for (const record of updates) {
    if (record && Object.hasOwn(cast, record.id) && typeof record.state === 'string' && record.state.trim()) {
      next[record.id] = record.state.trim().slice(0, 400);
    }
  }
  return next;
}

export function campaignAsset(path) {
  return new URL(`../${path}`, document.baseURI).href;
}

const adaptedPortraits = {
  npc_gregoras_pellos: new URL('../assets/npcs/gregoras-pellos.webp', import.meta.url).href,
  npc_mutter_grimmhaar: new URL('../assets/npcs/mutter-grimmhaar.webp', import.meta.url).href,
};

export function portraitFor(name) {
  const normalized = normalize(name);
  const matches = Object.entries(cast).filter(([, item]) =>
    normalize(item.name) === normalized || normalize(item.name).split(' ')[0] === normalized);
  if (matches.length !== 1) return '';
  const [id, npc] = matches[0];
  return adaptedPortraits[id] || (npc.portrait ? campaignAsset(npc.portrait) : '');
}

function normalize(name) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export { scenes };
