import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLocally, checkFor, roll } from '../src/rules.js';
import { interpret, react } from '../src/groq.js';

const response = payload => async () => ({
  ok: true,
  json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }),
});

test('ordinary actions and dialogue do not require a roll', () => {
  assert.equal(classifyLocally('acao', 'Me aproximo da Nara.'), null);
  assert.equal(classifyLocally('fala', 'Eu vou acender uma lanterna!'), null);
  assert.equal(checkFor('lia', null), null);
});

test('an uncertain action uses the chosen character bonus and succeeds at the DC', () => {
  const skill = classifyLocally('acao', 'Examino as ripas.');
  const check = checkFor('teo', skill);
  assert.deepEqual(check, { skill: 'investigar', label: 'Investigação', bonus: 4, dc: 12 });
  assert.equal(roll(check, () => 0.35).success, true);
  assert.equal(roll(check, () => 0).success, false);
});

test('Groq can suggest a valid test and narrate, while rules determine the result', async () => {
  assert.equal(await interpret('mock', {}, response({ skill: null })), null);
  assert.equal(await interpret('mock', {}, response({ skill: 'agilidade', dc: 1 })), 'agilidade');
  await assert.rejects(interpret('mock', {}, response({ skill: 'constructor' })));
  assert.deepEqual(await react('mock', {}, response({ narration: 'Nara se vira.', reply: 'Vamos.', total: 20 })), {
    narration: 'Nara se vira.', reply: 'Vamos.',
  });
});
