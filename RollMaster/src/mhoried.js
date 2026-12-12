import { themes, sceneDirections, npcDirections } from './mhoried-director.js';
import { speciesForScene } from './bestiary.js';
import { cast, scenes } from './mhoried-data.js';

export const startScene = 'mhoried_market';
export const opening = scenes[startScene];
export const prologue = scenes.prologo.intro;
export const fairAftermath = 'conversa_gregoras_feira';
export const fairFormation = [
  { name: 'Espantalho do tablado', position: 'à frente, no degrau do tablado, fechando a rua principal', height: 203 },
  { name: 'Espantalho das maçãs', position: 'à esquerda, entre caixas derrubadas e a banca de maçãs', height: 177 },
  { name: 'Espantalho das tendas', position: 'à direita, passando por baixo da lona dos tecelões', height: 189 },
  { name: 'Espantalho do poço', position: 'atrás dos outros, perto do poço, de olho na passagem para a rua lateral', height: 212, sprite: 'espantalho-poco' },
];

export const fairScarecrows = fairFormation.length;
export const fairAttackArt = 'catalogo/mhoried/cenarios/conversacao/feira_phanourios/imagem/market_ext2.png';
export const fairSetting = 'A feira de St. Phanourios ocupa uma praça larga de paralelepípedos em Mhoried. Barracas de frutas e tecidos se alinham sob lonas coloridas; caixas de madeira, pilares de pedra e as tendas oferecem abrigo. Ao norte, um tablado elevado acolhe os bardos. Perto de um poço há uma passagem estreita para a rua lateral. Crianças brincam entre os adultos e o cheiro de pão quente se mistura à música.';
export const fairWarning = 'O violeiro interrompe o acorde no meio. Um ruído seco vem de trás das barracas. A música cessa; ouvem-se gritos de crianças, agora carregados de medo. Os comerciantes voltam-se para o tablado.';
export function fairFormationFor(partySize,initialInitiative=null) {
  const legacy=initialInitiative?.order?.some(e=>e.kind==='enemy'&&/^Espantalho (do|das) /.test(e.name));
  const entries=partySize===1?fairFormation.filter((_,index)=>index===0||index===3):fairFormation;
  return entries.map(e=>{const index=fairFormation.indexOf(e);return {...e,name:legacy?e.name:'Espantalho '+(index+1),speciesId:'espantalho_assombrado',instanceId:'espantalho_assombrado_'+(index+1),initiativeBonus:[2,1,3,0][index],initiativeReason:['Posição frontal no tablado','Cobertura dos caixotes','Cobertura e possibilidade de flanquear','Distância inicial do poço'][index]};});
}
export function fairReveal(formation) {
  const solo = formation.length === 2;
  return `Dois braços de madeira estalam no tablado. A figura que se ergue tem o rosto feito de tábuas rachadas, olhos de brasa e feixes de palha entre as juntas. Ela segura uma foice enferrujada e mede pouco mais de dois metros. ${solo ? '' : 'Entre a banca de maçãs e a lona dos tecelões, outras duas figuras de tamanho médio se movem, uma com faca de poda e outra tentando contornar a praça. '}Perto do poço, uma criatura ainda mais alta arrasta um gancho de ferro e vigia a rua lateral. A multidão foge por entre os toldos. Caixas tombadas e pilastras podem servir de cobertura; os corredores estreitos limitam manobras e a altura do tablado favorece quem domina sua borda.`;
}
export const fairAlarm = fairReveal(fairFormation);
export const gregorasInvitation = 'Gregoras Pellos, a serviço da Duquesa Catherine. Ela viu o que fizeram aqui e quer falar com vocês em particular. Se aceitarem, posso levá-los ao castelo.';


export function availableScenes(id, visited) {
  if (id === startScene && !visited.has(fairAftermath)) return [];
  return scenes[id].routes.filter(next => scenes[next].requires.every(required => visited.has(required)));
}

export function fairProgress(id, remaining, result, defeated) {
  const count = id === startScene && result?.success === true && Number.isInteger(defeated)
    ? Math.max(0, Math.min(remaining, defeated)) : 0;
  return { remaining: remaining - count, resolved: remaining > 0 && count === remaining };
}

// Character-specific motives and behavioural cues derived from the campaign's NPC bible.
const portrayal = {
  npc_catherine_laskaris: 'Autoridade serena, empatia contida e culpa privada. Prioridade: proteger Mhoried e recuperar Oswald. Mede os visitantes por atos e discrição; oferece recompensa em termos claros, não cede a chantagem. Ao falar do irmão, desvia brevemente o olhar e retoma a compostura. Se ofendida, torna a audiência formal e curta; se confiar, concede informação e recursos gradualmente. Não revela correspondência secreta nem tudo que sabe sobre Hooded Voorn.',
  npc_hobbleboot_sam: 'Recebe estranhos como possíveis clientes e fontes de histórias. Caloroso, tagarela, mas protege a taberna e os vizinhos. Quando desconfortável, muda o assunto ou ocupa as mãos. Distingue rumores de fatos testemunhados; jamais trate toda fofoca como verdade. Ajuda gente respeitosa com indicações e, se houver necessidade real e confiança, fala dos túneis. Agressões ao povo ou ao estabelecimento fecham sua disposição.',
  npc_finn_willowheel: 'Sorriso gentil, atenção meticulosa a botas, caminhos e pequenos detalhes. Prioridade: negócios honestos, segurança nas estradas e discrição com a família ducal. Fala de calçados como comparação natural, não em toda frase. Quando elfos negros são citados, perde um instante a cordialidade. Pode negociar informações ou guiar; amizade antiga com Catherine não implica contar assuntos familiares a estranhos. Ameaças ao seu sustento ou quebra de acordo fazem-no recuar.',
  npc_bishop_methodios: 'Cordialidade pastoral e disciplina institucional. Oferece consolo e ritos sem assumir que todos partilham sua fé. Necromancia causa indignação silenciosa e ação concreta de proteção e purificação. Avalia misericórdia, responsabilidade e respeito pelos mortos. Divergência religiosa cortês não é ofensa automática; crueldade e profanação abalam confiança seriamente. Bênçãos e ajuda respeitam seus recursos e compromissos com o povo.',
  npc_aelar_eisenli: 'Profissional de poucas palavras. Avalia pegadas, armas, posição e competência antes de fazer propostas. Contrato: encontrar Fariborz vivo por recompensa; não conhece a localização exata e não abandona o objetivo por simpatia. Pode compartilhar parte da recompensa mediante acordo concreto. Quem honra o trato recebe franqueza e auxílio; quebra de palavra gera distância e cautela. Não confunda perseguição profissional com ódio pessoal.',
};
function npcContext(npc,memory) {
  const item=cast[npc];
  return item ? {id:npc,name:item.name,personality:item.personality,voice:item.voice,knowledge:item.knowledge,
    direction:[npcDirections[npc],portrayal[npc]].filter(Boolean).join('\n'),continuity:memory[npc]||''} : null;
}

export function campaignContext(id, visited, memory = {}, remaining = fairScarecrows, formation = fairFormation) {
  const scene = scenes[id];
  return {
    title: 'Beast of Black Keep',
    bestiary:speciesForScene(id),
    setting: prologue,
    themes,
    ...(id === startScene && remaining > 0 ? { fairEncounter: {
      remaining,
      formation,
      instruction: 'O confronto já começou. Gregoras está observando a feira e ainda não fala nem convida ninguém. Espantalhos incapacitados por uma jogada de combate bem-sucedida contam em scarecrowsDefeated. Informe apenas quantos esta ação neutralizou. Defesa, investigação, diálogo, falha e ações sem teste não reduzem o contador. Descreva a consequência de neutralizar cada um. O jogo conduz a cena de convite assim que o último cair.',
    } } : {}),
    ...(id === fairAftermath ? { invitation: 'Gregoras já convidou o grupo. Se o jogador aceitar ou disser para seguirem, conclua a caminhada e use nextScene castelo_mhoried. Se recusar ou quiser tratar de outra coisa antes, mantenha a cena.' } : {}),
    current: { id, title: scene.title, act: scene.act, intro: scene.intro, notes: scene.notes, direction: sceneDirections[id] || '' },
    cast: scene.npcs.flatMap(npc => {
      if (id === startScene && remaining > 0 && ['npc_gregoras_pellos', 'npc_catherine_laskaris'].includes(npc)) return [];
      const item=npcContext(npc,memory);
      return item?[item]:[];
    }),
    routes: availableScenes(id, visited).map(next => ({ id: next, title: scenes[next].title, atmosphere: sceneAtmosphere(next), arrivalNotes: scenes[next].intro.slice(0, 750), direction: (sceneDirections[next] || "").slice(0, 450), arrivalCast: scenes[next].npcs.slice(0,4).map(npc=>npcContext(npc,memory)).filter(Boolean).map(({id,name,personality,voice,direction})=>({id,name,personality:personality.slice(0,200),voice:voice.slice(0,160),direction:direction.slice(-400)})) })),
  };
}

export function mergeNpcContinuity(memory, updates) {
  const next = { ...memory };
  if (!Array.isArray(updates)) return next;
  for (const record of updates) {
    if (record && Object.hasOwn(cast, record.id) && typeof record.state === 'string' && record.state.trim()) {
      next[record.id] = record.state.trim().slice(0, 400);
    }
  }
  return next;
}

export function campaignAsset(path) {
  return new URL(`../${path}`, document.baseURI).href;
}

const adaptedPortraits = {
  npc_catherine_laskaris: new URL('../assets/npcs/catherine-laskaris.webp', import.meta.url).href,
  npc_hobbleboot_sam: new URL('../assets/npcs/hobbleboot-sam.webp', import.meta.url).href,
  npc_finn_willowheel: new URL('../assets/npcs/finn-willowheel.webp', import.meta.url).href,
  npc_bishop_methodios: new URL('../assets/npcs/bishop-methodios.webp', import.meta.url).href,
  npc_aelar_eisenli: new URL('../assets/npcs/aelar-eisenli.webp', import.meta.url).href,
  npc_gregoras_pellos: new URL('../assets/npcs/gregoras-pellos.webp', import.meta.url).href,
  npc_mutter_grimmhaar: new URL('../assets/npcs/mutter-grimmhaar.webp', import.meta.url).href,
};

const npcHeights = {npc_catherine_laskaris:168,npc_hobbleboot_sam:171,npc_finn_willowheel:162,npc_bishop_methodios:180,npc_aelar_eisenli:177};
const npcBodies = {
  npc_catherine_laskaris: new URL('../assets/npcs/full-body/catherine-laskaris.webp', import.meta.url).href,
  npc_hobbleboot_sam: new URL('../assets/npcs/full-body/hobbleboot-sam.webp', import.meta.url).href,
  npc_finn_willowheel: new URL('../assets/npcs/full-body/finn-willowheel.webp', import.meta.url).href,
  npc_bishop_methodios: new URL('../assets/npcs/full-body/bishop-methodios.webp', import.meta.url).href,
  npc_aelar_eisenli: new URL('../assets/npcs/full-body/aelar-eisenli.webp', import.meta.url).href,
};

function resolveNpc(name) {
  if (Object.hasOwn(cast,name)) return name;
  if (typeof name !== 'string' || !name.trim()) return '';
  const normalized = normalize(name);
  const matches = Object.entries(cast).filter(([, item]) =>
    normalize(item.name) === normalized || (normalized.length>=3 && normalize(item.name).split(/[^a-z0-9]+/).includes(normalized)));
  return matches.length===1 ? matches[0][0] : '';
}

export function portraitFor(name) {
  const id=resolveNpc(name);
  return adaptedPortraits[id] || (cast[id]?.portrait ? campaignAsset(cast[id].portrait) : '');
}

export function npcHeightFor(name) {
  return npcHeights[resolveNpc(name)] || null;
}

export function npcSpriteKeyFor(name) {
  const id=resolveNpc(name);
  return npcBodies[id] ? id : "";
}

export function fullBodyFor(name) {
  return npcBodies[resolveNpc(name)] || '';
}

function normalize(name) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export { scenes };

// The full campaign introductions also contain events and clues reserved for the master.
const atmosphereCut = {
  conversa_gregoras_feira: ' quando um homem',
  blackwoods_entrada: ' Algo espreita',
  acampamento_elfico: ' Sentinelas',
  dominio_wulfram: ' No centro, uma figura',
  ruinas_piromante: ' Uma pedra negra',
  choupana_mutter: ' Uma voz velha',
  cnoc_na_rithe: ' Crianças humanas',
  kobold_town: ' Centenas de olhos',
  gloamreach: ' De lá de baixo',
  torre_limm: ' Lá dentro',
  carroça_tombada: ' Dois corpos',
  encruzilhada: ' Antes que possam',
  drowned_grove: ' No caminho até',
  manticore_grounds: ' Três figuras',
  weepers_well: ' Há algo nesta água',
  ruins_simithari: ' Sob as pedras',
  kobolds_dissidentes: ' Três figuras',
  ysoria_revelacao: ' Uma presença vaga',
  sepultura_jariella: ' A pedra Selvimar',
  twinfold_hollow: ' Dois presença',
};
export function sceneAtmosphere(id) {
  if (id === 'conversa_gregoras_feira') return 'A poeira paira sobre os paralelepípedos. As lonas rasgadas balançam e restos de madeira fumegam perto das caixas tombadas.';
  if (id === 'twinfold_hollow') return 'Árvores antigas se inclinam sobre o caminho. Rostos parecem entalhados nas cascas. No centro da clareira, flores brancas e luminosas crescem entre as raízes.';
  const intro = scenes[id]?.intro || '';
  const marker = atmosphereCut[id];
  const index = marker ? intro.indexOf(marker) : -1;
  return index > 0 ? intro.slice(0, index).trim() : intro;
}
