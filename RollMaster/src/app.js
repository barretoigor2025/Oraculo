import { characters, checkFor, roll } from './rules.js';
import { adjudicate, narrateRoll } from './groq.js';

const byId = id => document.getElementById(id);
const form = byId('composer');
const input = byId('intent');
const status = byId('status');
const feed = byId('feed');
const turns = byId('turns');
const retry = byId('retry');
const settings = byId('settings');
const character = byId('character');
const keyInput = byId('key');
const keyForm = byId('key-form');
const keyStatus = byId('key-status');
const confirmKey = byId('confirm-key');
let confirmedKey = '';
const reset = byId('reset');
const history = [];
const openingScene = 'Posto da ponte ao anoitecer. Neblina sobre o rio. O vento entra pelas ripas do posto e apaga a chama. Nara tenta manter a lanterna acesa para sinalizar ao outro lado.';
let scene = openingScene;
let pending = null;
let busy = false;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function reveal(node) {
  node.scrollIntoView?.({ block: 'nearest' });
}

function updateMode() {
  input.placeholder = form.elements.mode.value === 'fala' ? 'O que seu personagem diz?' : 'O que seu personagem faz?';
}

function requestRoll(check, turn) {
  const panel = element('section', 'roll-panel');
  const title = element('h2', '', check.label);
  const meta = element('p', 'roll-meta', `Ficha +${check.bonus} · CD ${check.dc}`);
  const button = element('button', 'die-button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Rolar d20');
  const die = element('span', 'die', 'd20');
  die.setAttribute('aria-hidden', 'true');
  button.append(die);
  const resultText = element('p', 'roll-result', 'Toque no dado para rolar');
  resultText.setAttribute('aria-live', 'polite');
  panel.append(title, meta, element('p', 'roll-meta', check.stakes), button, resultText);
  turn.append(panel);
  reveal(panel);
  button.focus({ preventScroll: true });

  return new Promise(resolve => {
    button.addEventListener('click', () => {
      const result = roll(check);
      button.disabled = true;
      die.textContent = result.die;
      die.classList.add('rolling');
      panel.dataset.result = result.success ? 'success' : 'failure';
      const label = result.success ? 'Sucesso' : 'Falha';
      resultText.textContent = `${result.die} + ${check.bonus} = ${result.total} · ${label}`;
      resolve(result);
    }, { once: true });
  });
}

function characterCard(speaker, kind, badgeText = '') {
  const card = element('div', `character-card ${kind}`);
  const face = element('span', 'portrait');
  const portrait = speaker.toLocaleLowerCase('pt-BR').split(/\s+/)[0];
  if (['lia', 'teo', 'nara'].includes(portrait)) face.dataset.portrait = portrait;
  else face.textContent = Array.from(speaker)[0];
  face.setAttribute('aria-hidden', 'true');
  const body = element('div', 'card-body');
  const header = element('div', 'card-head');
  const badge = element('span', 'badge', badgeText);
  header.append(element('strong', '', speaker), badge);
  body.append(header);
  card.append(face, body);
  return { card, body, badge };
}

function typeText(node, value) {
  if (!globalThis.requestAnimationFrame || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    node.textContent = value;
    return Promise.resolve();
  }
  const chars = Array.from(value);
  const visual = element('span', 'typing');
  visual.setAttribute('aria-hidden', 'true');
  node.append(element('span', 'sr-only', value), visual);
  const duration = Math.min(1450, Math.max(130, chars.length * 6));
  return new Promise(resolve => {
    let started;
    const frame = time => {
      const follow = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 96;
      started ??= time;
      const progress = Math.min(1, (time - started) / duration);
      visual.textContent = chars.slice(0, Math.ceil(progress * chars.length)).join('');
      if (follow) feed.scrollTop = feed.scrollHeight;
      if (progress < 1) requestAnimationFrame(frame);
      else {
        visual.classList.remove('typing');
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}

async function renderResolution(turn, { narration, reactions }) {
  for (const { speaker, action, line } of reactions) {
    const { card, body } = characterCard(speaker, 'npc');
    const paragraph = element('p', 'reaction-text');
    body.append(paragraph);
    turn.append(card);
    reveal(card);
    const value = [action, line && `“${line}”`].filter(Boolean).join('\n');
    await typeText(paragraph, value);
  }
  if (narration) {
    const section = element('div', 'narration');
    const paragraph = element('p');
    section.append(element('strong', 'narrator-label', 'Narrador'), paragraph);
    turn.append(section);
    reveal(section);
    await typeText(paragraph, narration);
  }
}

function updateControls() {
  for (const control of form.elements) control.disabled = busy || Boolean(pending);
  character.disabled = busy || Boolean(pending);
  keyInput.disabled = busy;
  confirmKey.disabled = busy;
  reset.disabled = busy;
  retry.disabled = busy;
  retry.hidden = !pending;
}

keyForm.addEventListener('submit', event => {
  event.preventDefault();
  if (busy) return;
  const value = keyInput.value.trim();
  if (!value) {
    keyStatus.textContent = confirmedKey ? 'A chave atual continua ativa nesta sessão.' : 'Cole sua chave da Groq antes de confirmar.';
    keyInput.focus();
    return;
  }
  confirmedKey = value;
  keyInput.value = '';
  keyInput.placeholder = 'Cole uma nova chave para trocar';
  keyStatus.textContent = 'Chave recebida para esta sessão.';
  if (!pending) status.textContent = '';
});

function needKey() {
  if (confirmedKey && !keyInput.value.trim()) return confirmedKey;
  settings.open = true;
  const hasDraft = Boolean(keyInput.value.trim());
  status.textContent = hasDraft ? 'Toque em OK para confirmar sua chave da Groq.' : 'Cole sua chave da Groq em Partida e toque em OK.';
  (hasDraft ? confirmKey : keyInput).focus();
  return '';
}

async function remember(turn, context, result, resolution) {
  scene = resolution.scene;
  history.push({ actor: context.actor, mode: context.mode, intent: context.intent, result, narration: resolution.narration, reactions: resolution.reactions });
  await renderResolution(turn, resolution);
  status.textContent = '';
}

async function finishRoll(key) {
  status.textContent = 'A Groq está narrando a consequência…';
  const { turn, context, result } = pending;
  const resolution = await narrateRoll(key, { ...context, result });
  await remember(turn, context, result, resolution);
  pending = null;
}

character.addEventListener('change', () => {
  byId('active-portrait').dataset.portrait = character.value;
  byId('active-name').textContent = characters[character.value].name;
});

form.addEventListener('change', updateMode);
form.addEventListener('submit', async event => {
  event.preventDefault();
  const intent = input.value.trim();
  if (busy || pending || !intent) return;
  const key = needKey();
  if (!key) return;
  const mode = form.elements.mode.value;
  const characterId = character.value;
  const actor = characters[characterId].name;
  const context = { actor, mode, intent, scene, history: history.slice(-6) };

  busy = true;
  updateControls();
  status.textContent = 'A Groq está interpretando a jogada…';
  const turn = element('article', 'turn');
  const label = mode === 'fala' ? 'Fala' : 'Ação';
  const { card, body, badge } = characterCard(actor, 'player', label);
  body.append(element('p', '', mode === 'fala' ? `“${intent}”` : intent));
  turn.append(card);
  turns.append(turn);
  reveal(card);

  try {
    const decision = await adjudicate(key, context);
    const check = decision.check ? checkFor(characterId, decision.check) : null;
    input.value = '';

    if (check) {
      status.textContent = 'Toque no d20 para resolver o teste.';
      const result = await requestRoll(check, turn);
      badge.textContent = label + (result.success ? ' · Sucesso' : ' · Falha');
      pending = { turn, context, result };
      await finishRoll(key);
    } else {
      badge.textContent = label + ' · Sem rolagem';
      await remember(turn, context, null, decision.resolution);
    }
  } catch (error) {
    if (!pending) turn.remove();
    status.textContent = pending ? error.message + ' Seu resultado foi guardado.' : error.message;
  } finally {
    busy = false;
    updateControls();
  }
});

retry.addEventListener('click', async () => {
  if (!pending || busy) return;
  const key = needKey();
  if (!key) return;
  busy = true;
  updateControls();
  try {
    await finishRoll(key);
  } catch (error) {
    status.textContent = error.message + ' Seu resultado foi guardado.';
  } finally {
    busy = false;
    updateControls();
  }
});

reset.addEventListener('click', () => {
  if (busy) return;
  history.length = 0;
  scene = openingScene;
  pending = null;
  turns.replaceChildren();
  status.textContent = '';
  input.value = '';
  form.elements.mode.value = 'acao';
  settings.open = false;
  feed.scrollTop = 0;
  updateMode();
  updateControls();
});

const opening = characterCard('Nara', 'npc');
opening.body.append(element('p', '', '“Se a luz ficar acesa, o outro lado vai saber que ainda estamos aqui.”'));
byId('opening-reaction').append(opening.card);
