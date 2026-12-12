import { validProfile } from './characters.js';

const key = 'rollMaster.savedRooms.v1';
const validCode = code => /^(?:\d{5}|[A-F0-9]{8})$/.test(code || '');

export function savedRooms(storage = globalThis.localStorage) {
  try {
    const rooms = JSON.parse(storage.getItem(key) || '[]');
    return Array.isArray(rooms) ? rooms.filter(r => validCode(r?.code) && validProfile(r.profile)) : [];
  } catch { return []; }
}

export function savedRoom(code, storage = globalThis.localStorage) {
  return savedRooms(storage).find(room => room.code === code);
}

export function rememberRoom(state, profile, progress = {}, storage = globalThis.localStorage) {
  if (!validCode(state?.code) || !validProfile(profile)) return;
  const rooms = savedRooms(storage);
  const previous = rooms.find(r => r.code === state.code);
  const latest = state.turns?.at(-1);
  const record = {
    code: state.code,
    profile: {name:profile.name,classId:profile.classId,gender:profile.gender},
    started: Boolean(state.started),
    isHost: Boolean(state.isHost),
    revision: state.revision ?? 0,
    sceneId: latest?.sceneId || previous?.sceneId || 'mhoried_market',
    turnOwner: state.turnOwner || '',
    opened: Boolean(previous?.opened || state.readRevision >= 0 || progress.opened),
    seenRevision: Math.max(previous?.seenRevision ?? 0, state.readRevision ?? 0, progress.seenRevision ?? 0),
    updatedAt: Date.now(),
  };
  try { storage.setItem(key, JSON.stringify([record,...rooms.filter(r=>r.code!==state.code)].slice(0,20))); } catch {}
  return record;
}


export function forgetRoom(code, storage = globalThis.localStorage) {
  try { storage.setItem(key, JSON.stringify(savedRooms(storage).filter(r => r.code !== code))); return true; }
  catch { return false; }
}
