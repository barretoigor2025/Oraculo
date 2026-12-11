import { themes, sceneDirections, npcDirections } from './mhoried-director.js';
import { cast, scenes } from './mhoried-data.js';

export const startScene = 'mhoried_market';
export const opening = scenes[startScene];
export const prologue = scenes.prologo.intro;
export const fairAftermath = 'conversa_gregoras_feira';
export const fairFormation = [
  { name: 'Espantalho do tablado', position: 'à frente, no degrau do tablado, fechando a rua principal', height: 203 },
  { name: 'Espantalho das maçãs', position: 'à esquerda, entre caixas derrubadas e a banca de maçãs', height: 177 },
  { name: 'Espantalho das tendas', position: 'à direita, passando por baixo da lona dos tecelões', height: 189 },
  { name: 'Espantalho do poço', position: 'atrás dos outros, perto do poço, de olho na passagem para a rua lateral', height: 212, sprite: 'espantalho-poco' },
];

export const fairScarecrows = fairFormation.length;
export const fairAttackArt = 'catalogo/mhoried/cenarios/conversacao/feira_phanourios/imagem/market_ext2.png';
export const fairAlarm = 'O violeiro corta o acorde no meio. No tablado, um espantalho arranca a foice de uma decoração e desce o degrau, fechando a rua principal. À esquerda, outro espreita entre caixotes de maçãs, com uma faca de poda na mão. À direita, um terceiro se abaixa sob a lona dos tecelões e procura espaço para contornar o grupo. O quarto, mais alto, fica junto ao poço. Seu braço comprido termina num gancho de ferro que alcança a entrada da rua lateral. Os três da frente formam um arco aberto; o do poço guarda a passagem. As pessoas fogem por trás das barracas, deixando corredores estreitos entre lonas e caixas tombadas.';
export const gregorasInvitation = 'Gregoras Pellos, a serviço da Duquesa Catherine. Ela viu o que fizeram aqui e quer falar com vocês em particular. Se aceitarem, posso levá-los ao castelo.';


export function availableScenes(id, visited) {
  if (id === startScene && !visited.has(fairAftermath)) return [];
  return scenes[id].routes.filter(next => scenes[next].requires.every(required => visited.has(required)));
}

export function fairProgress(id, remaining, result, defeated) {
  const count = id === startScene && result?.success === true && Number.isInteger(defeated)
    ? Math.max(0, Math.min(remaining, defeated)) : 0;
  return { remaining: remaining - count, resolved: remaining > 0 && count === remaining };
}

export function campaignContext(id, visited, memory = {}, remaining = fairScarecrows) {
  const scene = scenes[id];
  return {
    title: 'Beast of Black Keep',
    setting: prologue,
    themes,
    ...(id === startScene && remaining > 0 ? { fairEncounter: {
      remaining,
      formation: fairFormation,
      instruction: 'O confronto já começou. Gregoras está observando a feira e ainda não fala nem convida ninguém. Espantalhos incapacitados por uma jogada de combate bem-sucedida contam em scarecrowsDefeated. Informe apenas quantos esta ação neutralizou. Defesa, investigação, diálogo, falha e ações sem teste não reduzem o contador. Descreva a consequência de neutralizar cada um. O jogo conduz a cena de convite assim que o último cair.',
    } } : {}),
    ...(id === fairAftermath ? { invitation: 'Gregoras já convidou o grupo. Se o jogador aceitar ou disser para seguirem, conclua a caminhada e use nextScene castelo_mhoried. Se recusar ou quiser tratar de outra coisa antes, mantenha a cena.' } : {}),
    current: { id, title: scene.title, act: scene.act, intro: scene.intro, notes: scene.notes, direction: sceneDirections[id] || '' },
    cast: scene.npcs.flatMap(npc => {
      if (id === startScene && remaining > 0 && ['npc_gregoras_pellos', 'npc_catherine_laskaris'].includes(npc)) return [];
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
