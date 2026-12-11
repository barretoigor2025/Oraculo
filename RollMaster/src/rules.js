export const characters = {
  lia: { name: 'Lia', modifiers: { negociar: 4, observar: 1, agir: 2 } },
  teo: { name: 'Teo', modifiers: { negociar: 1, observar: 4, agir: 2 } },
};

export const actions = {
  falar: { label: 'Conversar', reply: 'Estou ouvindo. O que você quer saber?' },
  negociar: { label: 'Negociar acesso', target: 14, success: 'Nara libera a caixa para inspeção.', failure: 'Nara mantém a caixa sob sua guarda.' },
  observar: { label: 'Examinar a caixa', target: 12, success: 'Você percebe uma trava escondida.', failure: 'Você não encontra nada além da fechadura visível.' },
  agir: { label: 'Abrir a caixa', target: 15, success: 'Você abre a caixa.', failure: 'A caixa continua fechada.' },
};

export function resolve(characterId, actionId, state, random = Math.random) {
  if (!Object.hasOwn(characters, characterId) || !Object.hasOwn(actions, actionId)) {
    throw new Error('Personagem ou ação inválida.');
  }

  const action = actions[actionId];
  if (actionId === 'falar') return { effect: action.reply, state };
  if (state.open && actionId === 'agir') return { effect: 'A caixa já está aberta.', state };

  const die = Math.floor(random() * 20) + 1;
  const bonus = characters[characterId].modifiers[actionId];
  const circumstance = actionId === 'agir' ? Number(state.access) + Number(state.latch) : 0;
  const total = die + bonus + circumstance;
  const success = total >= action.target;
  return {
    die, bonus, circumstance, total, target: action.target, success,
    effect: success ? action.success : action.failure,
    state: {
      access: state.access || (success && actionId === 'negociar'),
      latch: state.latch || (success && actionId === 'observar'),
      open: state.open || (success && actionId === 'agir'),
    },
  };
}
