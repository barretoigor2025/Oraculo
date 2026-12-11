export const classes = {
  guerreiro: { name: 'Guerreiro', female: 'Guerreira', stats: [4, 2, 1, 2], resource: 'Estamina', max: 6, power: 'Guarda firme', effect: 'Protege uma pessoa próxima e sustenta a posição.' },
  mago: { name: 'Mago', female: 'Maga', stats: [1, 2, 4, 2], resource: 'Mana', max: 8, power: 'Centelha arcana', effect: 'Invoca uma pequena luz que pode iluminar ou distrair.' },
  ladrao: { name: 'Ladrão', female: 'Ladra', stats: [1, 4, 3, 1], resource: 'Estamina', max: 6, power: 'Passo silencioso', effect: 'Move-se discretamente usando a cobertura da cena.' },
  paladino: { name: 'Paladino', female: 'Paladina', stats: [3, 1, 2, 4], resource: 'Mana', max: 6, power: 'Égide', effect: 'Projeta uma breve proteção sobre alguém próximo.' },
  barbaro: { name: 'Bárbaro', female: 'Bárbara', stats: [4, 3, 1, 1], resource: 'Estamina', max: 8, power: 'Arranque feroz', effect: 'Reúne força para uma arrancada ou esforço físico intenso.' },
};
export const cost = 2;

export function characterSheet(profile) {
  const rule = classes[profile.classId];
  const [vigor, agilidade, investigar, influencia] = rule.stats;
  return { ...profile, ...rule, name: profile.name, className: profile.gender === 'mulher' ? rule.female : rule.name,
    modifiers: { vigor, agilidade, investigar, influencia } };
}

export function validProfile(profile) {
  return typeof profile?.name === 'string' && Boolean(profile.name.trim()) && profile.name.length <= 32
    && Object.hasOwn(classes, profile.classId) && ['homem', 'mulher'].includes(profile.gender)
    && ['jovem', 'adulto'].includes(profile.age);
}

export function readSlots(storage) {
  try {
    const saved = JSON.parse(storage.getItem('rollMaster.characters.v1') || '[]');
    return Array.from({ length: 4 }, (_, index) => validProfile(saved[index]) ? saved[index] : null);
  } catch {
    return Array(4).fill(null);
  }
}
