import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from '../src/rules.js';
import { interpret, react } from '../src/groq.js';

const state = { access: false, latch: false, open: false };
const response = payload => async () => ({
  ok: true,
  json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }),
});

test('actions update the shared scene and both advantages count when opening', () => {
  const negotiation = resolve('lia', 'negociar', state, () => 0.45);
  assert.equal(negotiation.total, 14);
  assert.equal(negotiation.state.access, true);
  assert.equal(state.access, false);

  const inspection = resolve('teo', 'observar', negotiation.state, () => 0.35);
  assert.equal(inspection.state.latch, true);
  const opening = resolve('lia', 'agir', inspection.state, () => 0.5);
  assert.equal(opening.success, true);
  assert.equal(opening.total, 15);
  assert.equal(opening.state.open, true);
  assert.equal(resolve('lia', 'agir', opening.state).die, undefined);
});

test('failed rolls preserve scene state and conversation skips the die', () => {
  assert.deepEqual(resolve('lia', 'agir', state, () => 0).state, state);
  const dialogue = resolve('lia', 'falar', state, () => assert.fail('Unexpected roll'));
  assert.equal(dialogue.state, state);
});

test('AI can choose a supported action and return dialogue, but extra outcome fields are discarded', async () => {
  assert.equal(await interpret('mock', {}, response({ action: 'saltar' })), null);
  assert.equal(await interpret('mock', {}, response({ action: 'constructor' })), null);
  assert.equal(await interpret('mock', {}, response({ action: 'agir', die: 20 })), 'agir');
  assert.equal(await react('mock', {}, response({ reply: 'Pode continuar.', state: { open: true } })), 'Pode continuar.');
  await assert.rejects(react('mock', {}, response({ reply: '' })));
});
