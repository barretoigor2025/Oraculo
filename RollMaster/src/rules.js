export const skills = {
  investigar: 'Investigação',
  percepcao: 'Percepção',
  agilidade: 'Agilidade',
  influencia: 'Influência',
  vigor: 'Vigor',
  forca: 'Força',
  destreza: 'Destreza',
  vitalidade: 'Vitalidade',
  inteligencia: 'Inteligência',
  carisma: 'Carisma',
};

export function checkFor(character, { skill, dc, stakes, difficulties, powerModifier }, power = null, teamwork = 0) {
  if (!character?.modifiers || !Object.hasOwn(skills, skill)
      || !Number.isInteger(dc) || dc < 5 || dc > 25 || typeof stakes !== 'string' || !stakes.trim()
      || !Array.isArray(difficulties) || !difficulties.length || difficulties.some(item => typeof item !== 'string' || !item.trim())) {
    throw new Error('A Groq retornou um teste inválido.');
  }
  const attributeBonus = character.modifiers[skill] ?? character.modifiers[skill === 'percepcao' ? 'investigar' : skill];
  const abilityBonus = power ? Math.max(-2,Math.min(2,Number.isInteger(powerModifier)?powerModifier:0)) : 0;
  return { skill, label: skills[skill], dc, bonus: attributeBonus + abilityBonus + teamwork, attributeBonus, abilityBonus, teamwork, stakes: stakes.trim().slice(0, 400),
    difficulties: difficulties.slice(0, 3).map(item => item.trim().slice(0, 180)) };
}

export function roll(check, random = Math.random) {
  const die = Math.floor(random() * 20) + 1;
  const total = die + check.bonus;
  return { ...check, die, total, success: total >= check.dc };
}
