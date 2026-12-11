import { actions, characters, resolve } from './rules.js';
import { interpret, react } from './groq.js';

const byId = id => document.getElementById(id);
const form = byId('action-form');
const character = byId('character');
const actionMenu = byId('action');
const dice = byId('dice');
const outcome = byId('outcome');
const reply = byId('reply');
const history = byId('history');
const status = byId('status');
const keyInput = byId('key');
const initialState = { access: false, latch: false, open: false };
let state = initialState;
let historyCount = 0;

for (const [id, action] of Object.entries(actions)) actionMenu.add(new Option(action.label, id));

function renderSheet() {
  const { modifiers } = characters[character.value];
  byId('sheet').textContent = `Negociar +${modifiers.negociar} · Examinar +${modifiers.observar} · Abrir +${modifiers.agir}`;
}

function renderScene() {
  byId('scene-state').textContent = [
    state.open ? 'Caixa aberta' : 'Caixa fechada',
    state.access ? 'Acesso liberado' : 'Sem autorização',
    state.latch ? 'Trava descoberta' : 'Trava desconhecida',
  ].join(' · ');
}

function lock(locked) {
  for (const element of form.elements) element.disabled = locked;
  keyInput.disabled = locked;
}

function renderRoll(result, title) {
  dice.textContent = result.die ?? '—';
  dice.classList.remove('rolling');
  if (result.die) {
    void dice.offsetWidth;
    dice.classList.add('rolling');
  }
  const heading = document.createElement('h3');
  heading.textContent = title;
  const calculation = document.createElement('p');
  if (result.die) {
    const extra = result.circumstance ? ` + ${result.circumstance} (circunstância)` : '';
    calculation.textContent = `${result.success ? 'Sucesso' : 'Falha'} · ${result.die} (d20) + ${result.bonus} (ficha)${extra} = ${result.total} · Dificuldade ${result.target}`;
  } else {
    calculation.textContent = 'Sem rolagem';
  }
  const effect = document.createElement('p');
  effect.textContent = result.effect;
  outcome.replaceChildren(heading, calculation, effect);
  return calculation.textContent;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (byId('execute').disabled) return;
  const raw = byId('intent').value.trim();
  const characterId = character.value;
  const actor = characters[characterId].name;
  const key = keyInput.value.trim();
  let action = actionMenu.value;

  if (action === 'auto' && (!key || !raw)) {
    status.textContent = 'Para interpretar com IA, escreva uma intenção e configure a Groq. Você também pode escolher uma ação no menu.';
    return;
  }

  lock(true);
  status.textContent = '';
  try {
    if (action === 'auto') {
      status.textContent = 'Interpretando a intenção…';
      action = await interpret(key, { actor, raw, state });
      if (!action) {
        status.textContent = 'Intenção indefinida. Reformule ou escolha uma ação no menu.';
        return;
      }
    }

    const result = resolve(characterId, action, state);
    state = result.state;
    const title = `${actor} · ${actions[action].label}`;
    const calculation = renderRoll(result, title);
    renderScene();
    reply.hidden = true;
    const entry = document.createElement('li');
    entry.textContent = `${++historyCount}. ${title} · ${calculation} · ${result.effect}${raw ? ` | Intenção: ${raw}` : ''}`;
    history.prepend(entry);
    byId('empty').hidden = true;

    if (key) {
      status.textContent = 'Nara está respondendo…';
      const reaction = await react(key, { actor, raw, action, state, effect: result.effect });
      reply.textContent = `Nara: ${reaction}`;
      reply.hidden = false;
      entry.append(document.createTextNode(` | ${reply.textContent}`));
    }
    status.textContent = key ? '' : 'Modo manual · configure a Groq para receber a fala da Nara pela IA.';
  } catch (error) {
    status.textContent = error.message?.startsWith('Groq respondeu')
      ? error.message + '. Confira a chave ou use uma ação manual sem IA.'
      : 'A resposta da IA ficou indisponível. O histórico mostra as ações já resolvidas.';
  } finally {
    lock(false);
  }
});

byId('reset').addEventListener('click', () => {
  state = initialState;
  historyCount = 0;
  history.replaceChildren();
  byId('empty').hidden = false;
  dice.textContent = '—';
  dice.classList.remove('rolling');
  outcome.textContent = 'Escolha um personagem e resolva uma ação.';
  reply.hidden = true;
  status.textContent = '';
  renderScene();
});

character.addEventListener('change', renderSheet);
actionMenu.value = 'falar';
renderSheet();
renderScene();
