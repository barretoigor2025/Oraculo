import { DurableObject } from 'cloudflare:workers';
import { characterSheet, cost, resolveClassId, validProfile } from '../src/characters.js';

const json = (value, status = 200) => Response.json(value, { status });
const fail = (message, status = 400) => json({ message }, status);
const codePattern = /^[A-F0-9]{8}$/;

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const cors = origin === 'https://barretoigor2025.github.io' || /^http:\/\/localhost:\d+$/.test(origin || '');
    const headers = cors ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      Vary: 'Origin',
    } : {};
    if (request.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers });
    if (origin && !cors) return fail('Origem não permitida.', 403);
    const match = new URL(request.url).pathname.match(/^\/rooms(?:\/([A-F0-9]{8})(?:\/(join|turn|ack))?)?$/);
    if (!match) return fail('Rota desconhecida.', 404);
    const [, existing, operation] = match;
    const creating = !existing && request.method === 'POST';
    const code = creating ? crypto.randomUUID().slice(0, 8).toUpperCase() : existing;
    if (!codePattern.test(code || '')) return fail('Código inválido.');
    const stub = env.ROOMS.getByName(code);
    const response = await stub.fetch(new Request(`https://room.internal/${code}/${creating ? 'create' : operation || 'state'}`, request));
    const output = new Response(response.body, response);
    for (const [name, value] of Object.entries(headers)) output.headers.set(name, value);
    return output;
  },
};

export class Room extends DurableObject {
  async fetch(request) {
    const [, code, operation] = new URL(request.url).pathname.split('/');
    const token = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9-]{36})$/i)?.[1];
    if (!token) return fail('Sessão de jogador inválida.', 401);
    let payload;
    if (request.method === 'POST') {
      try {
        const raw = await request.text();
        if (raw.length > 22000) return fail('Jogada longa demais.', 413);
        payload = JSON.parse(raw);
      } catch {
        return fail('Dados inválidos.');
      }
    }
    return this.ctx.storage.transaction(async tx => {
      let game = await tx.get('game');
      if (operation === 'create' && request.method === 'POST') {
        if (game) return fail('Código ocupado. Tente criar outra sala.', 409);
        game = { players: [], turns: [], revision: 0, readRevision: 0 };
      } else if (!game) return fail('Sala não encontrada.', 404);

      if (request.method === 'POST' && (operation === 'create' || operation === 'join')) {
        if (!validProfile(payload?.profile)) return fail('Ficha inválida.');
        const existing = game.players.find(player => player.token === token);
        const { name, classId, gender } = payload.profile;
        const profile = { name, classId: resolveClassId(classId), gender };
        if (existing && (existing.profile.name !== name || existing.profile.gender !== gender
            || resolveClassId(existing.profile.classId) !== profile.classId)) {
          return fail('Use a ficha com que você entrou nesta sala.', 409);
        }
        if (!existing) {
          if (game.players.some(player => player.profile.name.toLowerCase() === name.toLowerCase())) {
            return fail('Já há um personagem com esse nome na sala.', 409);
          }
          if (game.players.length >= 8) return fail('A sala está cheia.', 409);
          game.players.push({ token, profile, energy: characterSheet(profile).max });
          await tx.put('game', game);
        }
      } else {
        const player = game.players.find(player => player.token === token);
        if (!player) return fail('Entre na sala antes de jogar.', 403);
        if (operation === 'ack' && request.method === 'POST') {
          if (payload?.revision !== game.revision) return fail('A cena avançou. Atualize antes de confirmar.', 409);
          player.readRevision = Math.max(player.readRevision ?? -1, game.revision);
          await tx.put('game', game);
        } else if (operation === 'turn' && request.method === 'POST') {
          const { turn } = payload || {};
          if (typeof turn?.requestId !== 'string' || !/^[a-f0-9-]{36}$/i.test(turn.requestId)) return fail('Identificador de jogada inválido.');
          const retry = game.turns.find(entry => entry.requestId === turn.requestId && entry.actor === player.profile.name);
          if (retry) return stateFor(code, game, player);
          if (payload.revision !== game.revision) return fail('Outra jogada avançou a cena. Confira o turno novo e tente novamente.', 409);
          if (game.readRevision !== undefined && game.players.some(member => (member.readRevision ?? -1) < game.readRevision)) {
            return fail('Aguarde todos os participantes lerem o acontecimento.', 409);
          }
          if (turn.power && player.energy < cost) return fail('O personagem não tem recurso suficiente para essa habilidade.');
          if (typeof turn?.intent !== 'string' || turn.intent.length > 600 || !['acao', 'fala'].includes(turn.mode)
            || !Array.isArray(turn.events) || turn.events.length > 8 || typeof turn.scene !== 'string'
            || turn.scene.length > 6500 || turn.events.some(event => !event || !['npc', 'narrador'].includes(event.kind)
              || typeof event.speaker !== 'string' || typeof event.action !== 'string' || typeof event.line !== 'string')) {
            return fail('Jogada inválida.');
          }
          if (turn.power) player.energy -= cost;
          game.turns.push({ ...turn, actor: player.profile.name, id: ++game.revision });
          if (turn.readGate) game.readRevision = game.revision;
          game.turns = game.turns.slice(-24);
          await tx.put('game', game);
        } else if (operation !== 'state' || request.method !== 'GET') return fail('Método inválido.', 405);
      }
      return stateFor(code, game, game.players.find(player => player.token === token));
    });
  }
}

function stateFor(code, game, player) {
  return json({ code, players: game.players.map(member => member.profile), turns: game.turns,
    revision: game.revision, energy: player?.energy,
    readBarrier: { revision: game.readRevision ?? -1,
      waiting: game.players.filter(member => (member.readRevision ?? -1) < (game.readRevision ?? -1)).map(member => member.profile.name) } });
}
