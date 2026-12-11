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
const home = byId('home');
const gameFooter = byId('game-footer');
const backHome = byId('back-home');
const forgetKey = byId('forget-key');
const enterGame = byId('enter-game');
const storageKey = 'rollMaster.groqKey';
let confirmedKey = '';
try {
  confirmedKey = globalThis.localStorage.getItem(storageKey) || '';
} catch {
  // An unavailable browser store still allows a key for the current visit.
}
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
  const title = element('h2', '', 'Esta ação exige um d20');
  const details = element('p', 'roll-meta', check.stakes);
  const factors = element('ul', 'roll-factors');
  for (const difficulty of check.difficulties) factors.append(element('li', '', difficulty));
  const prompt = element('p', 'roll-question', 'Quer tentar mesmo assim?');
  const choices = element('div', 'roll-choices');
  const confirm = element('button', 'roll-confirm', 'Confirmar e rolar');
  const cancel = element('button', 'roll-cancel', 'Voltar');
  confirm.type = cancel.type = 'button';
  choices.append(confirm, cancel);
  panel.append(title, details, factors, prompt, choices);
  turn.append(panel);
  reveal(panel);
  confirm.focus({ preventScroll: true });

  return new Promise(resolve => {
    cancel.addEventListener('click', () => resolve(null), { once: true });
    confirm.addEventListener('click', async () => {
      const result = roll(check);
      const stage = element('div', 'dice-stage');
      const die = element('span', 'die');
      const face = element('span', 'die-face');
      const resultText = element('p', 'roll-result', 'Rolando…');
      resultText.setAttribute('role', 'status');
      die.setAttribute('aria-hidden', 'true');
      die.append(face);
      stage.append(die);
      title.textContent = check.label;
      panel.replaceChildren(title, stage, resultText);
      reveal(panel);

      const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced && die.animate) {
        const tumble = die.animate([
          { transform: 'translate(-42px,-140px) rotate(-460deg) scale(.66)', opacity: 0, offset: 0 },
          { transform: 'translate(-12px,21px) rotate(-150deg) scale(1.06)', opacity: 1, offset: .46 },
          { transform: 'translate(13px,-24px) rotate(-67deg)', offset: .65 },
          { transform: 'translate(-5px,7px) rotate(-14deg)', offset: .82 },
          { transform: 'none', offset: 1 },
        ], { duration: 1230, easing: 'ease-out' });
        await tumble.finished.catch(() => {});
      }

      face.textContent = result.die;
      panel.dataset.result = result.success ? 'success' : 'failure';
      const label = result.success ? 'Sucesso' : 'Falha';
      const equation = `${result.die} + ${check.bonus} = ${result.total} · CD ${check.dc}`;
      resultText.replaceChildren(element('strong', '', label), element('span', '', equation));
      if (!reduced && die.animate) await new Promise(done => setTimeout(done, 480));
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
  const duration = Math.min(4400, Math.max(340, chars.length * 16));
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

async function renderResolution(turn, { events }) {
  for (const { kind, speaker, action, line } of events) {
    if (kind === 'npc') {
      const { card, body } = characterCard(speaker, 'npc');
      const paragraph = element('p', 'reaction-text');
      body.append(paragraph);
      turn.append(card);
      reveal(card);
      await typeText(paragraph, [action, line && `“${line}”`].filter(Boolean).join('\n'));
    } else {
      const section = element('div', 'narration');
      const paragraph = element('p');
      section.append(element('strong', 'narrator-label', 'Narrador'), paragraph);
      turn.append(section);
      reveal(section);
      await typeText(paragraph, action);
    }
  }
}

function updateControls() {
  for (const control of form.elements) control.disabled = busy || Boolean(pending);
  character.disabled = busy || Boolean(pending);
  keyInput.disabled = busy;
  confirmKey.disabled = busy;
  reset.disabled = busy;
  backHome.disabled = busy;
  retry.disabled = busy;
  retry.hidden = !pending;
}

function showHome(visible) {
  home.hidden = !visible;
  feed.hidden = gameFooter.hidden = settings.hidden = visible;
  settings.open = false;
}

function updateKeyStatus(message) {
  forgetKey.hidden = !confirmedKey;
  keyInput.placeholder = confirmedKey ? 'Cole outra chave para trocar' : '';
  keyStatus.textContent = message;
}

keyForm.addEventListener('submit', event => {
  event.preventDefault();
  const value = keyInput.value.trim();
  if (!value) {
    updateKeyStatus(confirmedKey ? 'A chave atual está pronta para uso.' : 'Cole sua chave da Groq antes de confirmar.');
    keyInput.focus();
    return;
  }
  confirmedKey = value;
  keyInput.value = '';
  try {
    globalThis.localStorage.setItem(storageKey, value);
    updateKeyStatus('Chave salva neste navegador.');
  } catch {
    updateKeyStatus('Chave recebida. Este navegador só permitiu usá-la nesta sessão.');
  }
});

forgetKey.addEventListener('click', () => {
  try {
    globalThis.localStorage.removeItem(storageKey);
  } catch {
    updateKeyStatus('O navegador bloqueou a remoção. Verifique as configurações de armazenamento do site.');
    return;
  }
  confirmedKey = '';
  keyInput.value = '';
  updateKeyStatus('Chave esquecida.');
  keyInput.focus();
});

function needKey() {
  if (confirmedKey && !keyInput.value.trim()) return confirmedKey;
  showHome(true);
  const hasDraft = Boolean(keyInput.value.trim());
  keyStatus.textContent = hasDraft ? 'Toque em OK para confirmar sua chave da Groq.' : 'Cole sua chave da Groq e toque em OK.';
  (hasDraft ? confirmKey : keyInput).focus();
  return '';
}

enterGame.addEventListener('click', () => {
  if (!needKey()) return;
  showHome(false);
  feed.focus();
});
backHome.addEventListener('click', () => {
  showHome(true);
  enterGame.focus();
});
updateKeyStatus(confirmedKey ? 'Chave salva neste navegador.' : '');

async function remember(turn, context, result, resolution) {
  scene = resolution.scene;
  history.push({ actor: context.actor, mode: context.mode, intent: context.intent, result, events: resolution.events });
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
    if (check) {
      status.textContent = '';
      const result = await requestRoll(check, turn);
      if (!result) {
        turn.remove();
        return;
      }
      input.value = '';
      badge.textContent = label + (result.success ? ' · Sucesso' : ' · Falha');
      pending = { turn, context, result };
      await finishRoll(key);
    } else {
      input.value = '';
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
