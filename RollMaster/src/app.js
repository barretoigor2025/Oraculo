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

function renderNarration(turn, { narration, dialogue }) {
  const scene = element('div', 'narration');
  for (const paragraph of narration.split(/\n+/)) {
    if (paragraph.trim()) scene.append(element('p', '', paragraph.trim()));
  }
  for (const { speaker, line } of dialogue) {
    const quote = element('blockquote');
    quote.append(element('strong', '', speaker), element('p', '', `“${line}”`));
    scene.append(quote);
  }
  turn.append(scene);
  reveal(scene);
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

function remember(turn, context, result, resolution) {
  scene = resolution.scene;
  history.push({ actor: context.actor, mode: context.mode, intent: context.intent, result, narration: resolution.narration, dialogue: resolution.dialogue });
  renderNarration(turn, resolution);
  status.textContent = '';
}

async function finishRoll(key) {
  status.textContent = 'A Groq está narrando a consequência…';
  const { turn, context, result } = pending;
  const resolution = await narrateRoll(key, { ...context, result });
  remember(turn, context, result, resolution);
  pending = null;
}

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
  try {
    const decision = await adjudicate(key, context);
    const check = decision.check ? checkFor(characterId, decision.check) : null;
    const turn = element('article', 'turn');
    const player = element('div', 'player');
    const header = element('div', 'player-head');
    const label = mode === 'fala' ? 'Fala' : 'Ação';
    const badge = element('span', 'badge', label);
    header.append(element('strong', '', actor), badge);
    player.append(header, element('p', '', mode === 'fala' ? `“${intent}”` : intent));
    turn.append(player);
    turns.append(turn);
    reveal(player);
    input.value = '';

    if (check) {
      status.textContent = 'Toque no d20 para resolver o teste.';
      const result = await requestRoll(check, turn);
      badge.textContent = label + (result.success ? ' · Sucesso' : ' · Falha');
      pending = { turn, context, result };
      await finishRoll(key);
    } else {
      badge.textContent = label + ' · Sem rolagem';
      remember(turn, context, null, decision.resolution);
    }
  } catch (error) {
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
