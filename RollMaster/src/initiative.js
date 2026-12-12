import { characterSheet } from './characters.js';
import { fixedEnemyRoster } from './bestiary.js';
import { fairFormation } from './mhoried.js';

export function startInitiative(profiles, random = Math.random, proposal = null, formation = fairFormation) {
  const players = profiles.map(profile => {
    const sheet = characterSheet(profile);
    const situational = proposal?.players?.find(entry => entry.name === sheet.name);
    const bonus = Math.max(-5, Math.min(5, situational?.bonus || 0));
    return { kind: 'player', name: sheet.name, bonus: sheet.modifiers.agilidade + bonus, reason: situational?.reason || 'Agilidade da ficha' };
  });
  const enemies = proposal ? proposal.enemies.map(enemy => ({ ...enemy, kind: 'enemy' })) : formation.map(enemy => ({
    kind: 'enemy', name: enemy.name, speciesId:enemy.speciesId||'espantalho_assombrado',instanceId:enemy.instanceId,bonus: enemy.initiativeBonus??[2, 1, 3, 0][fairFormation.indexOf(enemy)],
    reason: enemy.initiativeReason??['Posição frontal no tablado', 'Cobertura dos caixotes', 'Cobertura e possibilidade de flanquear', 'Distância inicial do poço'][fairFormation.indexOf(enemy)],
  }));
  const order = [...players, ...enemies].map(entry => {
    const die = Math.floor(random() * 20) + 1;
    return { ...entry, die, total: die + entry.bonus };
  }).sort((a, b) => b.total - a.total || b.bonus - a.bonus);
  return { round: 1, cursor: 0, order };
}

export function advanceInitiative(state, alive) {
  if (!state || !state.order.some(entry => entry.kind === 'enemy' && alive(entry))
      || !state.order.some(entry => entry.kind === 'player' && alive(entry))) return null;
  let { round, cursor } = state;
  do {
    cursor++;
    if (cursor >= state.order.length) { cursor = 0; round++; }
  } while (!alive(state.order[cursor]));
  return { ...state, round, cursor };
}

export function activeTurn(state) {
  return state?.order[state.cursor] ?? null;
}

export function encounterProposal(value, profiles, sceneId=null) {
  if (!Array.isArray(value?.enemies) || !Array.isArray(value?.players)) return null;
  const names = new Set(profiles.map(p => p.name));
  const normalize = entry => {
    if (!entry || typeof entry.name !== 'string' || !entry.name.trim() ||
        !Number.isInteger(entry.bonus) || typeof entry.reason !== 'string') return null;
    return { name: entry.name.trim().slice(0, 80), bonus: Math.max(-5, Math.min(5, entry.bonus)), reason: entry.reason.slice(0, 160) };
  };
  const enemies = [];
  for (const item of value.enemies.slice(0, 8)) {
    const entry = normalize(item);
    if (!entry || names.has(entry.name)&&(!sceneId||profiles.some(p=>p.name===entry.name))) continue;
    names.add(entry.name);
    enemies.push(entry);
  }
  if (!enemies.length || (sceneId&&!fixedEnemyRoster(enemies,sceneId).length)) return null;
  return { enemies:sceneId?fixedEnemyRoster(enemies,sceneId):enemies, players: value.players.map(normalize).filter(Boolean).slice(0, 8) };
}
