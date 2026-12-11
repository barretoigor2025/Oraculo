import { characters, skills, checkFor, classifyLocally, roll } from './rules.js';
import { interpret, react } from './groq.js';

const byId = id => document.getElementById(id);
const form = byId('composer');
const input = byId('intent');
const status = byId('status');
const feed = byId('feed');
const turns = byId('turns');
const suggestions = byId('suggestions');
const settings = byId('settings');
const character = byId('character');
const keyInput = byId('key');
const reset = byId('reset');
const history = [];
const examples = [
  { skill: 'investigar', mode: 'acao', text: 'Examino as ripas para descobrir de onde vem a corrente de ar.' },
  { skill: 'agilidade', mode: 'acao', text: 'Tento acender a lanterna no intervalo entre duas rajadas.' },
  { skill: null, mode: 'fala', text: 'Nara, quem está esperando o sinal do outro lado?' },
];
let selectedExample;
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

function renderSuggestions() {
  suggestions.replaceChildren();
  for (const example of examples) {
    const button = element('button', 'suggestion');
    button.type = 'button';
    button.append(element('strong', '', example.skill ? skills[example.skill].label : 'Fala'), element('span', '', example.text));
    button.addEventListener('click', () => {
      form.elements.mode.value = example.mode;
      input.value = example.text;
      selectedExample = example;
      updateMode();
      input.focus();
    });
    suggestions.append(button);
  }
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
  panel.append(title, meta, button, resultText);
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

function renderNarration(turn, { narration, reply }) {
  const scene = element('div', 'narration');
  for (const paragraph of narration.split(/\n+/)) {
    if (paragraph.trim()) scene.append(element('p', '', paragraph.trim()));
  }
  if (reply) {
    const dialogue = element('blockquote');
    dialogue.append(element('strong', '', 'Nara'), element('p', '', `“${reply}”`));
    scene.append(dialogue);
  }
  turn.append(scene);
  reveal(scene);
}

function lock(value) {
  busy = value;
  for (const control of form.elements) control.disabled = value;
  for (const control of [character, keyInput, reset, ...suggestions.querySelectorAll('button')]) control.disabled = value;
}

form.addEventListener('change', updateMode);
form.addEventListener('submit', async event => {
  event.preventDefault();
  const intent = input.value.trim();
  if (busy || !intent) return;
  const mode = form.elements.mode.value;
  const characterId = character.value;
  const actor = characters[characterId].name;
  const key = keyInput.value.trim();
  const context = { actor, mode, intent, history: history.slice(-6) };
  const example = selectedExample?.text === intent && selectedExample.mode === mode ? selectedExample : null;

  lock(true);
  try {
    let skill = example ? example.skill : classifyLocally(mode, intent);
    let fallback = false;
    if (!example && key) {
      status.textContent = 'Interpretando a jogada…';
      try {
        skill = await interpret(key, context);
      } catch {
        fallback = true;
      }
    }

    const turn = element('article', 'turn');
    const player = element('div', 'player');
    const header = element('div', 'player-head');
    const badge = element('span', 'badge', mode === 'fala' ? 'Fala' : 'Ação');
    header.append(element('strong', '', actor), badge);
    player.append(header, element('p', '', mode === 'fala' ? `“${intent}”` : intent));
    turn.append(player);
    turns.append(turn);
    reveal(player);
    input.value = '';
    selectedExample = null;

    const check = checkFor(characterId, skill);
    status.textContent = check ? 'Aguardando sua rolagem…' : '';
    const result = check ? await requestRoll(check, turn) : null;
    badge.textContent += result ? (result.success ? ' · Sucesso' : ' · Falha') : ' · Sem rolagem';

    let response = {
      narration: result?.effect || (mode === 'fala' ? 'Nara ouve enquanto protege a chama do vento.' : 'Nara acompanha seu movimento e volta a atenção para a lanterna.'),
      reply: example?.mode === 'fala' ? 'A vigia do outro lado. Sem a nossa luz, ela vai fechar a passagem.' : '',
    };
    if (key) {
      status.textContent = 'Narrando a consequência…';
      try {
        response = await react(key, { ...context, result });
      } catch {
        fallback = true;
      }
    }
    history.push({ actor, mode, intent, result, ...response });
    renderNarration(turn, response);
    status.textContent = fallback ? 'Groq indisponível. Esta jogada usou o modo local.' : '';
  } finally {
    lock(false);
  }
});

reset.addEventListener('click', () => {
  if (busy) return;
  history.length = 0;
  turns.replaceChildren();
  status.textContent = '';
  input.value = '';
  selectedExample = null;
  form.elements.mode.value = 'acao';
  settings.open = false;
  feed.scrollTop = 0;
  updateMode();
});

renderSuggestions();
