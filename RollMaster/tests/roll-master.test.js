import test from 'node:test';
import assert from 'node:assert/strict';
import { checkFor, roll } from '../src/rules.js';
import { adjudicate, narrateRoll } from '../src/groq.js';

const verdict = {
  narration: '',
  reactions: [{ speaker: 'Nara', action: 'Tira um pedaço de pão do bolso.', line: 'Agora que você perguntou, estou sim.' }],
  scene: 'Nara tem pão e a lanterna segue apagada.',
};
const response = payload => async () => ({
  ok: true,
  json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }),
});

test('questions are sent verbatim to Groq and return the Groq narration', async () => {
  const context = { mode: 'fala', intent: 'Nara, você está com fome?', scene: 'Posto da ponte' };
  const answer = await adjudicate('mock', context, (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'openai/gpt-oss-120b');
    assert.deepEqual(JSON.parse(body.messages[1].content), context);
    return response({ check: null, resolution: verdict })();
  });
  assert.deepEqual(answer.resolution, verdict);
});

test('the game calculates the roll and sends its exact result back for narration', async () => {
  const proposal = { skill: 'agilidade', dc: 14, stakes: 'Acender a lanterna entre rajadas.' };
  const answer = await adjudicate('mock', {}, response({ check: proposal, resolution: null }));
  const result = roll(checkFor('lia', answer.check), () => 0.45);
  assert.equal(result.total, 14);
  assert.equal(result.success, true);
  assert.throws(() => checkFor('lia', { ...proposal, dc: -1 }));
  await narrateRoll('mock', { result }, (url, options) => {
    assert.deepEqual(JSON.parse(JSON.parse(options.body).messages[1].content).result, result);
    return response(verdict)();
  });
});

test('API errors and malformed narratives surface instead of filling the scene', async () => {
  await assert.rejects(adjudicate('mock', {}, async () => ({ ok: false, status: 401 })), /recusou a chave/);
  await assert.rejects(narrateRoll('mock', {}, response({ narration: '' })), /incompleta/);
});

test('the game drops player dialogue and exact echoes from Groq', async () => {
  const intent = 'Tá com fome, Nara?';
  const reply = await adjudicate('mock', { actor: 'Lia', intent }, response({
    check: null,
    resolution: {
      ...verdict,
      narration: '“Tá com fome, Nara?”',
      reactions: [
        { speaker: 'Lia (jogadora)', action: '', line: intent },
        { speaker: 'Nara', action: '', line: intent },
        ...verdict.reactions,
      ],
    },
  }));
  assert.deepEqual(reply.resolution, verdict);
});
