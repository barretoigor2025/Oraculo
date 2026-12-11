import { characterSheet, classAbilities, classes, cost, readSlots, resolveClassId, validProfile } from './characters.js';
import { roomRequest } from './rooms.js';

const byId = id => document.getElementById(id);
const viewIds = ['roster', 'editor', 'world', 'lobby'];
let storage;
try { storage = globalThis.localStorage; } catch {}
const slots = readSlots(storage);
let selected = slots.findIndex(Boolean);
let editing = -1;
let room;
let navigating;

function show(id) {
  for (const view of viewIds) byId(view).hidden = view !== id;
  byId('setup').scrollTop = 0;
}

function button(label, handler) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.addEventListener('click', handler);
  return node;
}

export function setArt(node, profile) {
  const classId = resolveClassId(profile.classId);
  node.dataset.class = classId;
  node.dataset.gender = profile.gender;
  if (node.classList.contains('full-art')) {
    const art = new URL(`../assets/adultos/${classId}-${profile.gender}.webp`, import.meta.url);
    node.src = art.href;
  }
}

function renderSlots() {
  const list = byId('slots');
  list.replaceChildren();
  slots.forEach((profile, index) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    if (!profile) slot.append(button(`+ Criar personagem · Vaga ${index + 1}`, () => edit(index)));
    else {
      const sheet = characterSheet(profile);
      const choose = button(`${profile.name} · ${sheet.className}`, () => { selected = index; renderSlots(); });
      choose.setAttribute('aria-pressed', String(selected === index));
      const portrait = document.createElement('span');
      portrait.className = 'portrait class-portrait';
      portrait.setAttribute('aria-hidden', 'true');
      setArt(portrait, profile);
      choose.prepend(portrait);
      slot.append(choose, button('Editar', () => edit(index)));
    }
    list.append(slot);
  });
  byId('continue-roster').disabled = selected < 0;
}

function readForm() {
  const form = byId('profile-form').elements;
  return { name: form.profileName.value.trim(), classId: form.classId.value, gender: form.gender.value, age: 'adulto' };
}

function preview() {
  const profile = readForm();
  const sheet = characterSheet(profile);
  setArt(byId('full-art'), profile);
  const stats = byId('sheet-stats');
  stats.replaceChildren();
  for (const line of [
    ['Altura', `${sheet.height} cm`],
    ['Atributos', `Vigor +${sheet.modifiers.vigor} · Agilidade +${sheet.modifiers.agilidade} · Investigação +${sheet.modifiers.investigar} · Influência +${sheet.modifiers.influencia}`],
    [sheet.resource, String(sheet.max)],
    ...classAbilities(sheet).map(({name, effect}) => [`${name} · ${cost} ${sheet.resource.toLowerCase()}`, effect]),
  ]) {
    const group = document.createElement('p');
    const label = document.createElement('strong');
    label.textContent = line[0];
    group.append(label, document.createElement('br'), document.createTextNode(line[1]));
    stats.append(group);
  }
}

function edit(index) {
  editing = index;
  const profile = slots[index] || { name: '', classId: 'guerreiro', gender: 'homem', age: 'adulto' };
  const form = byId('profile-form').elements;
  form.profileName.value = profile.name;
  form.classId.value = profile.classId;
  form.gender.value = profile.gender;
  preview();
  show('editor');
}

export function openSetup() {
  byId('setup').hidden = false;
  renderSlots();
  show('roster');
}

function renderMembers(state) {
  const memberList = byId('room-members');
  memberList.replaceChildren();
  for (const profile of state.players) {
    const item = document.createElement('li');
    item.textContent = `${profile.name} · ${characterSheet(profile).className}`;
    memberList.append(item);
  }
}

async function refreshLobby() {
  const current = room;
  if (!current || navigating || byId('setup').hidden || byId('lobby').hidden) return;
  try {
    const state = await roomRequest(current.server, `/rooms/${current.state.code}`);
    if (room === current) {
      current.state = state;
      renderMembers(state);
    }
  } catch {
    // Leave the last successful roster visible while the connection recovers.
  }
}

export function initSetup({ onHome, onPlay }) {
  const options = byId('class-options');
  for (const [key, value] of Object.entries(classes)) options.add(new Option(value.name, key));
  byId('back-start').addEventListener('click', onHome);
  byId('profile-form').addEventListener('change', preview);
  byId('profile-form').addEventListener('submit', event => {
    event.preventDefault();
    const profile = readForm();
    if (!validProfile(profile)) return;
    slots[editing] = profile;
    selected = editing;
    try { localStorage.setItem('rollMaster.characters.v1', JSON.stringify(slots)); } catch {}
    renderSlots();
    show('roster');
  });
  byId('cancel-profile').addEventListener('click', () => show('roster'));
  byId('continue-roster').addEventListener('click', () => show('world'));
  byId('back-roster').addEventListener('click', () => show('roster'));
  byId('play-solo').addEventListener('click', () => onPlay(slots[selected], null));
  byId('open-room').addEventListener('click', () => show('lobby'));
  byId('back-world').addEventListener('click', () => show('world'));
  try { byId('room-server').value = localStorage.getItem('rollMaster.roomServer') || ''; } catch {}
  byId('room-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (navigating) return;
    const status = byId('room-status');
    const server = byId('room-server').value.trim();
    const code = byId('room-code').value.toUpperCase().trim();
    const create = event.submitter?.value === 'create';
    if (!server || (!create && !/^[A-F0-9]{8}$/.test(code))) {
      status.textContent = 'Informe o endereço do Worker e, para entrar, o código de oito caracteres.';
      return;
    }
    navigating = true;
    room = null;
    byId('room-start').hidden = true;
    byId('room-members').replaceChildren();
    status.textContent = 'Conectando à sala…';
    try {
      const state = await roomRequest(server, create ? '/rooms' : `/rooms/${code}/join`, { profile: slots[selected] });
      room = { server, state };
      try { localStorage.setItem('rollMaster.roomServer', server); } catch {}
      status.textContent = `Sala ${state.code}. Compartilhe esse código com o grupo.`;
      renderMembers(state);
      byId('room-start').hidden = false;
    } catch (error) {
      status.textContent = error.message;
    } finally {
      navigating = false;
    }
  });
  setInterval(refreshLobby, 3500);
  byId('room-start').addEventListener('click', () => {
    if (room) onPlay(slots[selected], room);
  });
}
