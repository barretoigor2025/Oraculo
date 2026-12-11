export const characters = {
  lia: { name: 'Lia', modifiers: { investigar: 1, agilidade: 4, influencia: 2, vigor: 1 } },
  teo: { name: 'Teo', modifiers: { investigar: 4, agilidade: 1, influencia: 2, vigor: 2 } },
};

export const skills = {
  investigar: 'Investigação',
  agilidade: 'Agilidade',
  influencia: 'Influência',
  vigor: 'Vigor',
};

export function checkFor(characterId, { skill, dc, stakes, difficulties }) {
  if (!Object.hasOwn(characters, characterId) || !Object.hasOwn(skills, skill)
      || !Number.isInteger(dc) || dc < 5 || dc > 25 || typeof stakes !== 'string' || !stakes.trim()
      || !Array.isArray(difficulties) || !difficulties.length || difficulties.some(item => typeof item !== 'string' || !item.trim())) {
    throw new Error('A Groq retornou um teste inválido.');
  }
  return { skill, label: skills[skill], dc, bonus: characters[characterId].modifiers[skill], stakes: stakes.trim().slice(0, 400),
    difficulties: difficulties.slice(0, 3).map(item => item.trim().slice(0, 180)) };
}

export function roll(check, random = Math.random) {
  const die = Math.floor(random() * 20) + 1;
  const total = die + check.bonus;
  return { ...check, die, total, success: total >= check.dc };
}
