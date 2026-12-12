export const classes = {
  guerreiro: { name: 'Guerreiro', female: 'Guerreira', height: 192, stats: [4, 2, 1, 2], resource: 'Estamina', max: 6, power: 'Guarda firme', effect: 'Protege uma pessoa próxima e sustenta a posição.' },
  mago: { name: 'Mago', female: 'Maga', height: 180, stats: [1, 2, 4, 2], resource: 'Mana', max: 8, power: 'Centelha arcana', effect: 'Invoca uma pequena luz que pode iluminar ou distrair.' },
  ladrao: { name: 'Ladrão', female: 'Ladra', height: 176, stats: [1, 4, 3, 1], resource: 'Estamina', max: 6, power: 'Passo silencioso', effect: 'Move-se discretamente usando a cobertura da cena.' },
  arqueiro: { name: 'Arqueiro', female: 'Arqueira', height: 187, stats: [1, 4, 3, 2], resource: 'Estamina', max: 6, power: 'Mira elevada', effect: 'Firma a postura e encontra uma linha de tiro entre os obstáculos da cena.' },
  novico: { name: 'Noviço', female: 'Noviça', height: 183, stats: [1, 2, 3, 4], resource: 'Mana', max: 8, abilities: [
    { name: 'Cura', effect: 'Uma prece de cura para um aliado próximo. Alivia um ferimento leve ou estabiliza um ferimento grave, conforme a situação.' },
    { name: 'Bênção', effect: 'Uma prece concede firmeza e coragem a um aliado próximo até a próxima ação dele. Registre a bênção no estado da cena e considere seu auxílio quando ele agir.' },
  ] },
  barbaro: { name: 'Bárbaro', female: 'Bárbara', height: 200, stats: [4, 3, 1, 1], resource: 'Estamina', max: 8, power: 'Arranque feroz', effect: 'Reúne força para uma arrancada ou esforço físico intenso.' },
};
export const cost = 2;

export function classAbilities(sheet) {
  return sheet.abilities || [{ name: sheet.power, effect: sheet.effect }];
}

export function resolveClassId(classId) {
  return classId === 'paladino' ? 'novico' : classId;
}

export function characterSheet(profile) {
  const classId = resolveClassId(profile.classId);
  const rule = classes[classId];
  const [vigor, agilidade, investigar, influencia] = rule.stats;
  const values = { forca:vigor, agilidade, destreza:classId === 'arqueiro' || classId === 'ladrao' ? 4 : Math.max(1,agilidade-1),
    vitalidade:classId === 'barbaro' ? 4 : vigor, inteligencia:investigar, percepcao:investigar, carisma:influencia };
  const attributes = Object.fromEntries(Object.entries(values).map(([key, modifier]) => {
    const base = modifier >= 3 ? 12 : 10;
    const bonus = 10 + modifier * 2 - base;
    return [key,{base,bonus,total:base+bonus,modifier}];
  }));
  return { ...profile, ...rule, level:1, attributes, classId, height: rule.height - (profile.gender === 'mulher' ? 3 : 0), name: profile.name, className: profile.gender === 'mulher' ? rule.female : rule.name,
    modifiers: { ...values, vigor, investigar, influencia } };
}

export function validProfile(profile) {
  return typeof profile?.name === 'string' && Boolean(profile.name.trim()) && profile.name.length <= 32
    && Object.hasOwn(classes, resolveClassId(profile.classId)) && ['homem', 'mulher'].includes(profile.gender);
}

export function readSlots(storage) {
  try {
    const saved = JSON.parse(storage.getItem('rollMaster.characters.v1') || '[]');
    return Array.from({ length: 4 }, (_, index) => {
      const profile = saved[index];
      return validProfile(profile) ? { ...profile, classId: resolveClassId(profile.classId) } : null;
    });
  } catch {
    return Array(4).fill(null);
  }
}

const startingGear = {
  guerreiro: ['Espada', 'Escudo', 'Armadura de metal'],
  mago: ['Cajado', 'Vestes de viagem'],
  ladrao: ['Adaga', 'Armadura leve'],
  arqueiro: ['Arco', 'Aljava com flechas'],
  novico: ['Cajado', 'Vestes de acólito'],
  barbaro: ['Machado de batalha', 'Armadura de couro'],
};
export function equipmentFor(profile) { return startingGear[resolveClassId(profile.classId)] || []; }

export const attributeLabels = {forca:'Força',agilidade:'Agilidade',destreza:'Destreza',vitalidade:'Vitalidade',inteligencia:'Inteligência',percepcao:'Percepção',carisma:'Carisma'};
