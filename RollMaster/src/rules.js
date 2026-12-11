export const characters = {
  lia: { name: 'Lia', modifiers: { investigar: 1, agilidade: 4, influencia: 2 } },
  teo: { name: 'Teo', modifiers: { investigar: 4, agilidade: 1, influencia: 2 } },
};

export const skills = {
  investigar: { label: 'Investigação', dc: 12, success: 'Você identifica de onde vem a corrente de ar.', failure: 'O ruído do vento dificulta encontrar sua origem.' },
  agilidade: { label: 'Agilidade', dc: 13, success: 'Você completa o movimento antes da próxima rajada.', failure: 'A rajada interrompe o movimento antes que você termine.' },
  influencia: { label: 'Influência', dc: 14, success: 'Nara considera seu pedido e concorda em ajudar.', failure: 'Nara hesita e pede que você explique melhor a ideia.' },
};

export function classifyLocally(mode, intent) {
  const words = intent.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/\b(conven[cç]\w*|persuad\w*|intimid\w*)\b/.test(words)) return 'influencia';
  if (mode === 'fala') return null;
  if (/\b(examin\w*|investig\w*|procur\w*|inspecion\w*)\b/.test(words)) return 'investigar';
  if (/\b(acend\w*|salt\w*|equilibr\w*|corr\w*|escal\w*)\b/.test(words)) return 'agilidade';
  return null;
}

export function checkFor(characterId, skill) {
  if (skill === null) return null;
  if (!Object.hasOwn(characters, characterId) || !Object.hasOwn(skills, skill)) throw new Error('Teste inválido.');
  const rule = skills[skill];
  return { skill, label: rule.label, dc: rule.dc, bonus: characters[characterId].modifiers[skill] };
}

export function roll(check, random = Math.random) {
  const die = Math.floor(random() * 20) + 1;
  const total = die + check.bonus;
  const success = total >= check.dc;
  const rule = skills[check.skill];
  return { ...check, die, total, success, effect: success ? rule.success : rule.failure };
}
