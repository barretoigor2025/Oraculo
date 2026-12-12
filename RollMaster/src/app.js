import { startInitiative, advanceInitiative, activeTurn, encounterProposal } from './initiative.js';
import { combatResult, combatStage, exitCombat, showImpact } from './combat.js';
import { availableScenes, campaignAsset, campaignContext, fairAftermath, fairAttackArt, fairFormation, fairFormationFor, fairReveal, fairSetting, fairWarning, fairProgress, fairScarecrows, gregorasInvitation, mergeNpcContinuity, portraitFor, npcHeightFor, prologue, sceneAtmosphere, scenes, startScene } from './mhoried.js';
import { checkFor, roll } from './rules.js';
import { characterSheet, classAbilities, cost, equipmentFor, attributeLabels } from './characters.js';
import { initSetup, openSetup, setArt, renderSavedCampaigns } from './setup.js';
import { savedRoom, rememberRoom, forgetRoom } from './saved-rooms.js';
import { applyCanon, newCanon, canonicalRecall, visibleRelations } from './canon.js';
import { roomRequest, masterStatus } from './rooms.js';
import { adjudicate, narrateRoll, compactContext } from './groq.js';
import { enemyLabel, monsterFor, monsterPortrait } from './bestiary.js';
import { legacyNeutralized, validBattleTarget } from './combat-policy.js';

const byId = id => document.getElementById(id);
const form = byId('composer');
const input = byId('intent');
const status = byId('status');
const feed = byId('feed');
const turns = byId('turns');
const retry = byId('retry');
const settings = byId('settings');
const target = byId('speech-target');
const usePower = byId('use-power');
const powerChoice = byId('power-choice');
let character;
let energy = 0;
let room;
let revision = 0;
let roomTimer;
let aiTimer;
let presenceTimer;
let presenceBusy = false;
let lastTurnNotice = "";
let servingAI = false;
const seenBattles=new Set();
const knownNpcs = new Set();
const combatants = new Map();
const injuries = new Map();
const maxHealth = () => 12 + 2 * character.modifiers.vigor;
const currentHealth = () => injuries.get(character.name) ?? maxHealth();

function recordCombat(actor, combat) {
  if (!combat) return;
  combatants.set(combat.name, { name: combat.name, maximum: combat.maximum, life: combat.enemyLife });
  injuries.set(actor, combat.playerLife);
}

function encounterOpponent(data) {
  if (!data || typeof data.name !== 'string' || !data.name.trim() || typeof data.incoming !== 'boolean') return null;
  const activeFormation = sceneId === startScene && scarecrowsLeft > 0 ? formation : [];
  if(!validBattleTarget(data,partyProfiles(),activeFormation,initiative))throw new Error('Alvo inválido. O mestre deve identificar um inimigo da cena.');
  const name = data.name.trim().slice(0, 80);
  const canonical = activeFormation.find(item => item.name.toLowerCase() === name.toLowerCase());
  const species=monsterFor(canonical?.speciesId||name);
  const opponent = { name, speciesId:species?.id, height: species?.height || npcHeightFor(name) || (Number.isInteger(data.height) ? Math.max(40, Math.min(480, data.height)) : 180),
    incoming: data.incoming, counter:data.counter===true, supporters:Array.isArray(data.supporters)?data.supporters:[], beast: data.beast === true, fair: Boolean(canonical) };
  if (canonical) Object.assign(opponent, canonical);
  if (typeof data.position === 'string' && data.position.trim()) opponent.position = data.position.trim().slice(0, 200);
  if (combatants.get(opponent.name)?.life === 0 || !currentHealth()) return null;
  return opponent;
}
let sceneId = startScene;
let formation = fairFormation;
let scarecrowsLeft = fairScarecrows;
let npcMemory = {};
let canon = newCanon();
const visited = new Set(['prologo', startScene]);
const keyInput = byId('key');
const keyForm = byId('key-form');
const keyStatus = byId('key-status');
const confirmKey = byId('confirm-key');
const home = byId('home');
const gameFooter = byId('game-footer');
const backHome = byId('back-home');
const forgetKey = byId('forget-key');
const enterGame = byId('enter-game');
const storageKey = 'rollMaster.groqKey';
let confirmedKey = '';
try {
  confirmedKey = globalThis.localStorage.getItem(storageKey) || '';
} catch {
  // An unavailable browser store still allows a key for the current visit.
}
const reset = byId('reset');
const history = [];
const openingScene = fairSetting;
let scene = openingScene;
let pending = null;
let busy = false;
let initiative = null;
let openingPending = true;
let masterCheck = null;
let spotlight = null;
let turnError = false;

function partyProfiles() { return room?.state.players || [character]; }
function alive(entry, clash, actor) {
  if (entry.kind === 'enemy') return (clash?.name === entry.name ? clash.enemyLife : combatants.get(entry.name)?.life ?? 8) > 0;
  return (clash && entry.name === actor ? clash.playerLife : injuries.get(entry.name) ?? 1) > 0;
}
function initializeInitiative() {
  if (room?.state.initialInitiative) initiative = room.state.initialInitiative;
  else if (!room) initiative = startInitiative(partyProfiles(), Math.random, null, formation);
  else {
    let seed = parseInt(room.state.code, 16) >>> 0;
    initiative = startInitiative(partyProfiles(), () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }, null, formation);
  }
}
function turnOwner() {
  if (room?.state.turnOwner) return room.state.turnOwner;
  if (masterCheck) return masterCheck.actor;
  if (spotlight) return spotlight;
  const active = activeTurn(initiative);
  if (!active) return null;
  if (active.kind === 'player') return active.name;
  const living = partyProfiles().filter(profile => alive({kind:'player', name:profile.name}));
  return living[(initiative.round + initiative.cursor) % living.length]?.name;
}
function saveRoomProgress() {
  if (room && character) rememberRoom(room.state,character,{opened:!openingPending,seenRevision:revision});
}
function waitingForReaders() {
  return Boolean(room?.state.readBarrier && room.state.readBarrier.waiting?.length);
}
async function acknowledgeRoom() {
  if (!room?.state.readBarrier) return;
  room.state = await roomRequest(room.server, `/rooms/${room.state.code}/ack`, {revision});
  saveRoomProgress();
}
function canAct() {
  const active = activeTurn(initiative);
  return Boolean(character && (!room || room.state.turnOwner === character.name) && !waitingForReaders() && !openingPending && currentHealth() > 0 && !masterCheck && (!spotlight || spotlight === character.name) && (!active || active.kind === 'player' && active.name === character.name));
}
async function updatePresence() {
  if (!room || presenceBusy || feed.hidden) return;
  const session = room;
  presenceBusy = true;
  try {
    const state = await roomRequest(session.server, `/rooms/${session.state.code}/presence`, {});
    if (room !== session) return;
    room.state.players = state.players;
    if(state.revision===room.state.revision){
      room.state.ai=state.ai;
      room.state.readBarrier=state.readBarrier;
    }
    renderParty();
    renderMasterStatus();
  } catch(error) {
    if(room===session && [404,410].includes(error.roomStatus)) closeDeletedRoom(session,error.message);
  }
  finally { presenceBusy = false; }
}
function renderParty() {
  const bar = byId('party-presence');
  bar.hidden = !room;
  const code=byId("current-room-code");
  code.hidden=!room;
  code.textContent=room ? "Sala "+room.state.code : "";
  if (!room) {bar.replaceChildren();return;}
  bar.replaceChildren();
  for (const profile of room.state.players) {
    const chip = element('div','party-member');
    const face = avatar(profile.name);
    const dot = element('span','presence-dot');
    dot.dataset.online = String(Boolean(profile.online));
    dot.title = profile.online ? 'Online' : 'Offline';
    chip.append(face,dot,element('span','',profile.name));
    chip.title = `${profile.name} · ${profile.online ? 'Online' : 'Offline'}`;
    bar.append(chip);
  }
}
function announceTurn() {
  if (openingPending || busy || waitingForReaders() || !character) return;
  const active=activeTurn(initiative);
  const owner=turnOwner() || (!room && !active ? character.name : null);
  const label=active?.kind==='enemy' ? `Turno dos inimigos · ${enemyLabel(active.name)}`
    : owner ? `Turno de ${owner}` : '';
  const stamp=label ? `${revision}:${initiative?.round||0}:${initiative?.cursor||0}:${label}` : '';
  if (!stamp || stamp===lastTurnNotice) return;
  lastTurnNotice=stamp;
  const notice=element('div','turn-notice',label);
  turns.append(notice);
  reveal(notice);
}
function renderInitiative() {
  const node = byId('initiative');
  const active = activeTurn(initiative);
  node.hidden = openingPending || (!active && !masterCheck && !spotlight && !room && (!character || currentHealth() > 0));
  if (active) {
    node.textContent = active.kind === 'player' && active.name === character.name
      ? `Rodada ${initiative.round} · Sua vez`
      : `Rodada ${initiative.round} · Turno de ${enemyLabel(active.name)}`;
  } else if (masterCheck) node.textContent = `Teste solicitado · ${masterCheck.actor}`;
  else if (spotlight) node.textContent = `Turno de ${spotlight} · O mestre aguarda sua ação`;
  else if (character && currentHealth() <= 0) node.textContent = 'Seu personagem está incapacitado.';
  else if (room) node.textContent = room.state.turnOwner === character.name ? 'Sua vez' : `Turno de ${room.state.turnOwner || 'Mestre'}`;
}
function preparedAssists() {
  const result = new Map();
  for (const entry of history) {
    if (entry.sceneId !== sceneId) {result.clear();continue;}
    for (const helper of entry.result?.combat?.supporters || []) result.delete(helper);
    if (entry.assistance) result.set(entry.assistance.source,entry.assistance);
    else result.delete(entry.masterTurn?.kind === 'enemy' ? entry.masterTurn.name : entry.actor);
  }
  return [...result.values()].filter(item => !initiative || (item.round >= initiative.round-1));
}
function combatSupporters(opponent, context) {
  if (!opponent) return [];
  const actor=opponent.incoming ? opponent.name : context.actor;
  const target=opponent.incoming ? context.actor : opponent.name;
  return preparedAssists().filter(item=>item.ally===actor && item.target===target && (opponent.supporters||[]).includes(item.source) &&
    (opponent.incoming ? (combatants.get(item.source)?.life??8)>0 : (injuries.get(item.source)??1)>0))
    .map(item=>item.source);
}
function gameContext(actor, intent, mode = 'acao', recipient = '', power = null) {
  const campaign=campaignContext(sceneId, visited, npcMemory, scarecrowsLeft, formation);
  return { actor, requestId: room ? crypto.randomUUID() : undefined, party: room?.state.players.map(player => player.name), recipient, power, revision, mode, intent, scene,
    campaign, canonical:{...canonicalRecall(canon,history,{actor,recipient,intent,cast:campaign.cast}),opening:`${fairSetting} ${fairWarning} ${fairReveal(formation)}`}, partySheets: partyProfiles().map(profile => { const sheet = characterSheet(profile); return { name: sheet.name, className: sheet.className, equipment: equipmentFor(profile), attributes: sheet.attributes, modifiers: sheet.modifiers, life: injuries.get(sheet.name) ?? 12 + 2 * sheet.modifiers.vigor }; }), combatants: [...combatants.values()], playerLife: currentHealth(),
    initiative, spotlight, preparedAssists:preparedAssists(), history: history.slice(-4).map(({actor, mode, intent, recipient, result, events, masterTurn, privateTo}) =>
      ({actor, mode, intent, recipient, result, events, masterTurn, privateTo})) };
}
function validMasterCheck(proposal) {
  if (!proposal || !partyProfiles().some(p => p.name === proposal.actor && alive({kind:'player',name:p.name}))) return null;
  try { checkFor(characterSheet(partyProfiles().find(p => p.name === proposal.actor)), proposal); } catch { return null; }
  return proposal.combat && !proposal.combat.incoming ? null : proposal;
}

async function driveTurn() {
  if (waitingForReaders() || openingPending || busy || pending || feed.hidden || turnError || !character || turnOwner() !== character.name) return;
  const active = activeTurn(initiative);
  if (!masterCheck && active?.kind !== 'enemy') return;
  if (!confirmedKey && (!room || room.state.isHost)) return;
  busy = true;
  updateControls();
  const turn = element('article', 'turn');
  const name = active?.kind === 'enemy' ? active.name : 'Mestre';
  turn.append(element('div', 'narration', active?.kind === 'enemy' ? `Turno de ${enemyLabel(name)}` : `${character.name}, faça um teste solicitado pelo mestre.`));
  turns.append(turn);
  reveal(turn);
  const context = gameContext(character.name, masterCheck?.stakes || `Turno autônomo de ${name}; determine sua ação conforme o terreno e o alcance.`);
  context.masterTurn = active?.kind === 'enemy' ? active : {kind:'check',name:character.name,skill:masterCheck?.skill};
  try {
    status.textContent = 'O mestre está conduzindo o turno…';
    const decision = masterCheck ? {check:masterCheck} : await askMaster('adjudicate', context, confirmedKey);
    if (decision.check) {
      const opponent = encounterOpponent(decision.check.combat);
      if (opponent) opponent.supporters = combatSupporters(opponent,context);
      const check = checkFor(character, decision.check, null, opponent?.supporters.length ? -2 : 0);
      if (active?.kind === 'enemy' && (!opponent?.incoming || opponent.name !== active.name)) throw new Error('O mestre devolveu um ataque incompatível com a iniciativa.');
      status.textContent = '';
      const result = await requestRoll(check, turn, opponent, true, context);
      pending = {turn,context,result};
      await finishRoll(confirmedKey);
    } else await remember(turn, context, null, decision.resolution);
  } catch (error) {
    if (error.roomStatus === 409) pending = null;
    if (!pending) turn.remove();
    turnError = true;
    status.textContent = room?.state.ai?.error ? '' : error.message;
  } finally {
    busy = false;
    updateControls();
    if (!turnError) void driveTurn();
  }
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function reveal(node) {
  node.scrollIntoView?.({ block: 'nearest' });
}

function updateMode() {
  const speaking = form.elements.mode.value === 'fala';
  byId('target-label').hidden = !speaking;
  input.placeholder = speaking ? 'O que seu personagem diz?' : 'O que seu personagem faz?';
}

function requestRoll(check, turn, opponent, forced = false, context = null) {
  const panel = element('section', 'roll-panel');
  const title = element('h2', '', 'Esta ação exige um d20');
  const details = element('p', 'roll-meta', check.stakes);
  const factors = element('ul', 'roll-factors');
  for (const difficulty of check.difficulties) factors.append(element('li', '', difficulty));
  const prompt = element('p', 'roll-question', forced ? 'O mestre solicitou este teste.' : 'Quer tentar mesmo assim?');
  const choices = element('div', 'roll-choices');
  const confirm = element('button', 'roll-confirm', 'Confirmar e rolar');
  const cancel = element('button', 'roll-cancel', 'Voltar');
  confirm.type = cancel.type = 'button';
  choices.append(confirm);
  if (!forced) choices.append(cancel);
  panel.append(title, details);
  if (opponent?.supporters?.length) panel.append(element("p","roll-meta",`Ação combinada: ${opponent.supporters.join(", ")} · ${check.teamwork>0?"+":""}${check.teamwork} no teste`));
  if (check.abilityBonus) panel.append(element("p","roll-meta",`Habilidade: ${check.abilityBonus>0?"+":""}${check.abilityBonus} no teste`));
  if (opponent?.position) panel.append(element('p', 'roll-meta', `${opponent.name} · ${opponent.height < 160 ? 'Pequeno' : opponent.height <= 200 ? 'Médio' : 'Grande'} · ${opponent.position}`));
  let reaction;
  if (forced && opponent) {
    reaction=element('textarea','reaction-input');
    reaction.placeholder='Sua reação (opcional): bloquear, esquivar, contra-atacar…';
    reaction.maxLength=600;
    panel.append(reaction);
  }
  panel.append(factors, prompt, choices);
  turn.append(panel);
  reveal(panel);
  confirm.focus({ preventScroll: true });

  return new Promise(resolve => {
    cancel.addEventListener('click', () => resolve(null), { once: true });
    confirm.addEventListener('click', async () => {
      if (reaction && !reaction.value.trim()) delete context.reaction;
      if (reaction?.value.trim()) {
        confirm.disabled=true;
        context.reaction=reaction.value.trim();
        try {
          const choice=await askMaster('adjudicate',context,confirmedKey);
          const next=encounterOpponent(choice.check?.combat);
          if (!next?.incoming || next.name!==opponent.name) throw new Error('O mestre precisa resolver a defesa contra o mesmo inimigo.');
          next.supporters=combatSupporters(next,context);
          opponent=next;
          check=checkFor(character,choice.check,null,next.supporters.length?-2:0);
        } catch(error) {
          const warning=element('p','roll-meta',error.message+' Tente novamente.');
          panel.append(warning);
          confirm.disabled=false;
          return;
        }
      }
      confirm.disabled=true;
      let result = roll(check);
      if(opponent){
        result.combat=combatResult(opponent,result,currentHealth(),maxHealth(),combatants);
        if(room){
          try{
            const battle={id:context.requestId,actor:context.actor,result,context:compactContext(context)};
            const shared=await roomRequest(room.server,`/rooms/${room.state.code}/battle`,{revision:context.revision,battle});
            room.state.battle=shared.battle;result=shared.battle.result;seenBattles.add(battle.id);
          }catch(error){
            panel.append(element('p','roll-meta',error.message));confirm.disabled=false;return;
          }
        }
      }
      const stage = element('div', 'dice-stage');
      const die = element('span', 'die');
      const face = element('span', 'die-face');
      const resultText = element('p', 'roll-result', 'Rolando…');
      resultText.setAttribute('role', 'status');
      die.setAttribute('aria-hidden', 'true');
      die.append(face);
      stage.append(die);
      title.textContent = check.label;
      const view = opponent && combatStage(character, opponent, currentHealth(), maxHealth(),
        combatants.get(opponent.name)?.life ?? 8, combatants.get(opponent.name)?.maximum ?? 8, energy, element, opponent.supporters.map(name => opponent.incoming ? (formation.find(item=>item.name===name) || {name,height:180}) : partyProfiles().find(p=>p.name===name)).filter(Boolean));
      if (view) {
        view.center.append(stage, resultText);
        const position = element('p', 'roll-meta', opponent.position || opponent.name);
        panel.replaceChildren(title, position, view.stage);
        await new Promise(done => setTimeout(done, die.animate && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 1900 : 0));
      } else panel.replaceChildren(title, stage, resultText);
      reveal(panel);

      const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced && die.animate) {
        const tumble = die.animate([
          { transform: 'translate(-42px,-140px) rotate(-460deg) scale(.66)', opacity: 0, offset: 0 },
          { transform: 'translate(-12px,21px) rotate(-150deg) scale(1.06)', opacity: 1, offset: .46 },
          { transform: 'translate(13px,-24px) rotate(-67deg)', offset: .65 },
          { transform: 'translate(-5px,7px) rotate(-14deg)', offset: .82 },
          { transform: 'none', offset: 1 },
        ], { duration: 1230, easing: 'ease-out' });
        await tumble.finished.catch(() => {});
      }

      face.textContent = result.die;
      panel.dataset.result = result.success ? 'success' : 'failure';
      const label = result.success ? 'Sucesso' : 'Falha';
      const equation = `${result.die} + ${check.bonus} = ${result.total} · CD ${check.dc}`;
      resultText.replaceChildren(element('strong', '', label), element('span', '', equation));
      if (view) {

        await showImpact(view, result.combat, element);
        if (!result.combat.damage && !reduced && die.animate) await new Promise(done => setTimeout(done, 480));
        const summary = element('p', 'combat-summary', result.combat.damage
          ? `${result.combat.damage} de dano · ${result.combat.incoming && !result.combat.counterHit ? character.name : opponent.name}: ${result.combat.incoming && !result.combat.counterHit ? result.combat.playerLife : result.combat.enemyLife} de vida`
          : 'Nenhum dano causado.');
        const acknowledge = element('button', 'roll-confirm combat-continue', 'Continuar');
        acknowledge.type = 'button';
        panel.append(summary, acknowledge);
        reveal(acknowledge);
        acknowledge.focus({ preventScroll: true });
        await new Promise(done => acknowledge.addEventListener('click', done, { once: true }));
        acknowledge.disabled = true;
        await exitCombat(view);
        panel.replaceChildren(title, resultText, summary);
      } else if (!reduced && die.animate) await new Promise(done => setTimeout(done, 480));
      resolve(result);
    });
  });
}

function avatar(name, receiver = false, portraitId = "") {
  const face = element('span', receiver ? 'portrait recipient' : 'portrait');
  const profile = [character, ...(room?.state.players || [])].find(player => player?.name === name);
  if (profile) {
    face.classList.add('class-portrait');
    setArt(face, profile);
  } else if (['Lia', 'Teo', 'Nara'].includes(name)) face.dataset.portrait = name.toLowerCase();
  else {
    const portrait = monsterPortrait(name)||portraitFor(portraitId || name);
    if (portrait) face.style.backgroundImage = `url("${portrait}")`;
    else face.textContent = Array.from(name)[0];
  }
  if (receiver) face.title = name;
  face.setAttribute('aria-hidden', 'true');
  return face;
}

function characterCard(speaker, kind, badgeText = '', recipient = '', portraitId = '') {
  const card = element('div', `character-card ${kind}`);
  const body = element('div', 'card-body');
  const header = element('div', 'card-head');
  const badge = element('span', 'badge', badgeText);
  const name = element('strong', '', kind==='npc'?enemyLabel(speaker):speaker);
  if (recipient) name.append(element('small', 'recipient-name', ` → ${recipient}`));
  const gesture = element('span', 'card-gesture');
  const lead = element('div', 'card-lead');
  lead.append(name, gesture);
  header.append(lead, badge);
  body.append(header);
  card.append(avatar(speaker,false,portraitId), body);
  if (recipient) {
    card.classList.add('addressed');
    card.append(avatar(recipient, true));
  }
  return { card, body, badge, gesture };
}

function renderTargets() {
  const current = target.value;
  const names = new Set([...knownNpcs, ...(room?.state.players.map(player => player.name) || [])]);
  names.delete(character?.name);
  target.replaceChildren(new Option('Todos', ''));
  for (const name of names) target.add(new Option(name, name));
  if (names.has(current)) target.value = current;
  else if (names.size === 1) target.value = names.values().next().value;
}

function renderResource() {
  byId('resource-count').textContent = `Vida ${currentHealth()}/${maxHealth()} · ${character.resource} ${energy}/${character.max}`;
  const abilities = classAbilities(character);
  byId('power-name').textContent = abilities.length > 1 ? `Usar prece · ${cost}` : `${abilities[0].name} · ${cost}`;
  powerChoice.disabled = busy || Boolean(pending) || !canAct() || energy < cost;
  usePower.disabled = busy || Boolean(pending) || !canAct() || energy < cost;
  const selected = abilities[powerChoice.selectedIndex] || abilities[0];
  byId('power-effect').textContent = selected.effect;
  byId('power-selected').textContent = usePower.checked ? '· ' + selected.name : '';
  byId('sheet-open').disabled = false;
  byId('diary-open').disabled = false;
}

function typeText(node, value) {
  if (!globalThis.requestAnimationFrame || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    node.textContent = value;
    return Promise.resolve();
  }
  const chars = Array.from(value);
  const visual = element('span', 'typing');
  visual.setAttribute('aria-hidden', 'true');
  node.append(element('span', 'sr-only', value), visual);
  const duration = Math.min(4400, Math.max(340, chars.length * 16));
  return new Promise(resolve => {
    let started;
    const frame = time => {
      const follow = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 96;
      started ??= time;
      const progress = Math.min(1, (time - started) / duration);
      visual.textContent = chars.slice(0, Math.ceil(progress * chars.length)).join('');
      if (follow) feed.scrollTop = feed.scrollHeight;
      if (progress < 1) requestAnimationFrame(frame);
      else {
        visual.classList.remove('typing');
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}

function writePlayer(card, mode, intent) {
  if (mode === 'fala') {
    card.body.append(element('p', 'card-speech', quote(intent)));
    return;
  }
  const fragments = intent.split(/“([^”]+)”|"([^"]+)"/u);
  card.gesture.textContent = fragments.filter((part, index) => index % 3 === 0 && part?.trim()).join(' ').trim();
  for (let index = 1; index < fragments.length; index += 3) {
    card.body.append(element('p', 'card-speech', quote(fragments[index] || fragments[index + 1])));
  }
}

function quote(value) {
  return `“${value.trim().replace(/^[“"«]|[”"»]$/gu, '').trim()}”`;
}

function npcGesture(speaker, action) {
  const trimmed = action.trim();
  const prefix = trimmed.slice(0, speaker.length);
  const rest = trimmed.slice(speaker.length);
  const phrase = prefix.toLocaleLowerCase('pt-BR') === speaker.toLocaleLowerCase('pt-BR') && /^\s/.test(rest)
    ? rest.trimStart() : trimmed;
  return phrase.charAt(0).toLocaleLowerCase('pt-BR') + phrase.slice(1);
}

async function renderResolution(turn, { events }, animate = true) {
  for (const { kind, speaker, speakerId, recipient, action, line } of events) {
    if (kind === 'npc') {
      knownNpcs.add(speaker);
      const { card, body, gesture } = characterCard(speaker, 'npc', '', line ? recipient : '', speakerId);
      turn.append(card);
      reveal(card);
      if (action) {
        const value = npcGesture(speaker, action);
        if (animate) await typeText(gesture, value);
        else gesture.textContent = value;
      }
      if (line) {
        const speech = element('p', 'card-speech');
        body.append(speech);
        if (animate) await typeText(speech, quote(line));
        else speech.textContent = quote(line);
      }

    } else {
      const section = element('div', 'narration');
      const paragraph = element('p');
      section.append(element('strong', 'narrator-label', 'Narrador'), paragraph);
      turn.append(section);
      reveal(section);
      if (animate) await typeText(paragraph, action);
      else paragraph.textContent = action;
    }
  }
}

function renderMasterStatus() {
  const node=byId('master-status');
  const info=room && !openingPending ? masterStatus(room.state,character?.name) : null;
  node.hidden=!info;
  if(node.dataset.message===(info?.text||''))return;
  node.dataset.message=info?.text||'';
  node.replaceChildren();
  if(info?.error){
    const summary=element('span','',info.text.includes('Groq')?'Mestre interrompido. '+(room.state.turnOwner===character.name?'Retome a narração.':'Aguardando '+room.state.turnOwner+' retomar.'):info.text);
    const detail=element('details','master-error-detail');
    detail.append(element('summary','','Detalhes técnicos'),element('p','',info.text));
    node.append(summary,detail);
  }else node.textContent=info?.text||'';
  node.dataset.error=String(Boolean(info?.error));
}
function updateControls() {
  for (const control of form.elements) control.disabled = busy || Boolean(pending) || !canAct();
  if (character) renderResource();
  keyInput.disabled = busy;
  confirmKey.disabled = busy;
  reset.disabled = busy;
  backHome.disabled = busy;
  retry.disabled = busy;
  retry.hidden = !pending && !turnError;
  renderInitiative();
  renderParty();
  renderMasterStatus();
  announceTurn();
  if (waitingForReaders() && !openingPending && !busy) {
    const node = byId('initiative');
    node.hidden = false;
    node.textContent = 'Aguardando a leitura dos demais jogadores…';
  }
}

function showHome(visible) {
  byId('setup').hidden = true;
  home.hidden = !visible;
  feed.hidden = gameFooter.hidden = settings.hidden = visible;
  settings.open = false;
  if (visible) renderSavedCampaigns();
}

function updateKeyStatus(message) {
  forgetKey.hidden = !confirmedKey;
  keyInput.placeholder = confirmedKey ? 'Cole outra chave para trocar' : '';
  keyStatus.textContent = message;
}

keyForm.addEventListener('submit', event => {
  event.preventDefault();
  const value = keyInput.value.trim();
  if (!value) {
    updateKeyStatus(confirmedKey ? 'A chave atual está pronta para uso.' : 'Cole sua chave da Groq antes de confirmar.');
    keyInput.focus();
    return;
  }
  confirmedKey = value;
  keyInput.value = '';
  try {
    globalThis.localStorage.setItem(storageKey, value);
    updateKeyStatus('Chave salva neste navegador.');
  } catch {
    updateKeyStatus('Chave recebida. Este navegador só permitiu usá-la nesta sessão.');
  }
});

forgetKey.addEventListener('click', () => {
  try {
    globalThis.localStorage.removeItem(storageKey);
  } catch {
    updateKeyStatus('O navegador bloqueou a remoção. Verifique as configurações de armazenamento do site.');
    return;
  }
  confirmedKey = '';
  keyInput.value = '';
  updateKeyStatus('Chave esquecida.');
  keyInput.focus();
});

function needKey() {
  if (confirmedKey && !keyInput.value.trim()) return confirmedKey;
  showHome(true);
  const hasDraft = Boolean(keyInput.value.trim());
  keyStatus.textContent = hasDraft ? 'Toque em OK para confirmar sua chave da Groq.' : 'Cole sua chave da Groq e toque em OK.';
  (hasDraft ? confirmKey : keyInput).focus();
  return '';
}

enterGame.addEventListener('click', () => {
  showHome(true);
  home.hidden = true;
  openSetup();
});
backHome.addEventListener('click', () => {
  clearInterval(roomTimer);
  clearInterval(aiTimer);
  clearInterval(presenceTimer);
  showHome(true);
  enterGame.focus();
});
updateKeyStatus(confirmedKey ? 'Chave salva neste navegador.' : '');

async function askMaster(kind, context, key) {
  const action = kind === 'adjudicate' ? adjudicate : narrateRoll;
  if (!room) return action(key, context);
  const session = room;
  if (!confirmedKey && !session.state.isHost && !session.state.players.find(p=>p.name===session.state.host)?.online) throw new Error('O anfitrião está offline. Aguarde seu retorno para retomar o mestre.');
  const id = crypto.randomUUID();
  const path = `/rooms/${session.state.code}`;
  const queued=await roomRequest(session.server, path + '/ai-request', {id, kind, context:compactContext(context), revision:context.revision,useOwnKey:Boolean(confirmedKey)});
  if(room===session){session.state.ai=queued.ai;renderMasterStatus();}
  status.textContent = 'Aguardando a interpretação do mestre…';
  if(queued.ai?.canExecute)void serveRoomAI();
  const deadline = Date.now() + 130000;
  while (Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    const state = await roomRequest(session.server, path);
    if(room!==session || feed.hidden)throw new Error('Partida fechada.');
    if (state.revision !== context.revision) throw Object.assign(new Error('A cena avançou.'), {roomStatus:409});
    session.state.ai=state.ai;renderMasterStatus();
    if (state.ai?.id !== id || !state.ai.done) continue;
    if (state.ai.error) throw new Error(state.ai.error);
    return state.ai.result;
  }
  throw new Error('O anfitrião não respondeu. Verifique se está com o jogo aberto e tente novamente.');
}
async function serveRoomAI() {
  if (!room || servingAI || feed.hidden) return;
  const session = room;
  servingAI = true;
  try {
    const state = await roomRequest(session.server, `/rooms/${session.state.code}`);
    const job = state.ai;
    if (!job || !job.canExecute || job.done || Date.now() - job.created > 120000) return;
    let result, error;
    try {
      if(!confirmedKey)throw new Error('O executor do mestre precisa confirmar a chave Groq na tela inicial.');
      result = await (job.kind === 'adjudicate' ? adjudicate : narrateRoll)(confirmedKey, job.context);
    }
    catch (reason) { error = reason.message; }
    const completed=await roomRequest(session.server, `/rooms/${session.state.code}/ai-result`, {id:job.id,result,error});
    if(room===session && completed.revision===session.state.revision){session.state.ai=completed.ai;renderMasterStatus();}
  } catch { /* polling resumes on the next cycle */ }
  finally { servingAI = false; }
}
function closeDeletedRoom(session,message) {
  if(room!==session)return;
  forgetRoom(session.state.code);
  clearInterval(roomTimer);clearInterval(aiTimer);clearInterval(presenceTimer);
  room=null;pending=null;
  showHome(true);
  byId('saved-campaigns').hidden=false;
  byId('saved-room-status').textContent=message;
}
async function syncRoom() {
  const session = room;
  if (!session || busy || pending || feed.hidden) return;
  try {
    const state = await roomRequest(session.server, `/rooms/${session.state.code}`);
    if (room !== session || busy || pending) return;
    if(state.revision>revision)turnError=false;
    busy = true;
    updateControls();
    try {
      await readRoom(state);
      const battle=state.battle;
      if(battle && battle.actor!==character.name && !seenBattles.has(battle.id) && battle.result?.combat){
        seenBattles.add(battle.id);
        const node=element('article','turn');node.dataset.liveBattle=battle.id;
        turns.append(node);
        await replayCombat(node,{actor:battle.actor,result:battle.result});
      }
    } finally { busy = false; }
    updateControls();
    void driveTurn();
  } catch (error) {
    if(room===session && [404,410].includes(error.roomStatus)) closeDeletedRoom(session,error.message);
    else if (room === session && !busy) status.textContent = error.message;
  }
}

function updateCampaignCover() {
  const current = scenes[sceneId];
  const fighting = !openingPending && sceneId === startScene && scarecrowsLeft > 0;
  byId('campaign-title').textContent = current.title;
  byId('campaign-location').textContent = `Ato ${current.act} · ${current.place}`;
  byId('campaign-objective').textContent = fighting ? `Espantalhos ativos: ${scarecrowsLeft}/${formation.length}`
    : sceneId === fairAftermath ? 'Convite de Gregoras · Castelo de Mhoried' : '';
  const art = fighting ? fairAttackArt : current.image;
  if (art) byId('campaign-cover').style.setProperty('--scene-art', `url("${campaignAsset(art)}")`);
  else byId('campaign-cover').style.removeProperty('--scene-art');
}

async function enterCampaignScene(id, turn, pause = true) {
  if (sceneId === id) {
    updateCampaignCover();
    return;
  }
  const firstVisit = !visited.has(id);
  knownNpcs.clear();
  sceneId = id;
  visited.add(id);
  updateCampaignCover();
  const current = scenes[id];
  const arrival = element('section', 'scene-arrival');
  arrival.append(element('h2', 'scene-marker', current.title));
  if (firstVisit && current.intro) arrival.append(element('p', 'scene-intro', sceneAtmosphere(id)));
  turn.append(arrival);
  reveal(arrival);
  if (firstVisit && pause) await eventPause(turn);
  if (id === fairAftermath && firstVisit) {
    const { card, body } = characterCard('Gregoras Pellos', 'npc');
    body.append(element('p', 'card-speech', quote(gregorasInvitation)));
    knownNpcs.add('Gregoras Pellos');
    turn.append(card);
  }
}

function resetCampaign() {
  npcMemory = {};
  canon = newCanon();
  initiative = null;
  lastTurnNotice = "";
  openingPending = true;
  masterCheck = null;
  spotlight = null;
  turnError = false;
  combatants.clear();
  injuries.clear();
  visited.clear();
  visited.add('prologo');
  visited.add(startScene);
  sceneId = startScene;
  formation = fairFormationFor(character ? partyProfiles().length : 1,room?.state.initialInitiative);
  scarecrowsLeft = formation.length;
  updateCampaignCover();
  byId('campaign-intro').textContent = fairSetting;
  byId('opening-warning').textContent = fairWarning;
  const previous = byId('opening-reaction').previousElementSibling;
  if (previous?.classList.contains('battle-heading')) previous.remove();
  byId('opening-reaction').textContent = '';
  byId('opening-reaction').hidden = true;
  byId('opening-continue').hidden = false;
  byId('opening-continue').disabled = false;
  scene = fairSetting;
  knownNpcs.clear();
}

async function replayCombat(node, entry) {
  const combat=entry.result?.combat;
  const profile=partyProfiles().find(p=>p.name===entry.actor);
  if (!combat || !profile) return;
  const hero=characterSheet(profile);
  const supporters=(combat.supporters||[]).map(name=>combat.incoming
    ? formation.find(item=>item.name===name)||{name,height:180} : partyProfiles().find(p=>p.name===name)).filter(Boolean);
  const view=combatStage(hero,combat,combat.health,combat.maxHealth,combat.before,combat.maximum,profile.energy??hero.max,element,supporters);
  const panel=element('section','roll-panel');
  const face=element('span','die-face','?');
  const die=element('span','die');die.append(face);
  const replayResult=element('p','roll-result','Rolando…');
  view.center.append(die,replayResult);
  panel.append(element('h2','',entry.result.label||'Combate'),view.stage);
  node.append(panel);
  reveal(panel);
  if (view.stage.animate && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) await new Promise(resolve=>setTimeout(resolve,1900));
  if(die.animate && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    await die.animate([{transform:'translateY(-80px) rotate(-360deg)',opacity:0},{transform:'translateY(9px) rotate(-35deg)'},{transform:'none',opacity:1}],{duration:850,easing:'ease-out'}).finished.catch(()=>{});
  }
  face.textContent=String(entry.result.die);
  replayResult.textContent=`${entry.result.die} + ${entry.result.bonus} = ${entry.result.total} · ${entry.result.success?'Sucesso':'Falha'}`;
  await showImpact(view,combat,element);
  await eventPause(panel);
  await exitCombat(view);
  panel.replaceChildren(element('h2','',entry.result.label||'Combate'),element('p','roll-result',`${entry.result.total} · ${combat.damage} de dano`));
}

async function readRoom(state, alreadyRead = 0) {
  if (state.revision < revision) return;
  room.state = state;
  if (openingPending) return;
  let entries=state.turns;
  if(state.archiveStart && entries[0]?.id>revision+1 && state.archiveStart<=revision+1){
    const archived=await roomRequest(room.server,`/rooms/${state.code}/archive`);
    // The archive response can include a newer revision; keep it as a consistent snapshot.
    state=archived;
    room.state=state;
    entries=[...(state.archivedTurns||[]),...state.turns];
  } else if (state.archiveStart && revision===0 && entries[0]?.id>state.archiveStart) {
    const archived=await roomRequest(room.server,`/rooms/${state.code}/archive`);
    state=archived;room.state=state;
    entries=[...(state.archivedTurns||[]),...state.turns];
  }
  energy = state.energy ?? energy;
  renderResource();
  for (const entry of entries.filter(turn => turn.id > revision)) {
    if (!Object.hasOwn(scenes, entry.sceneId)) continue;
    const node = element('article', 'turn');
    const result = entry.result;
    recordCombat(entry.actor, result?.combat);
    if (Object.hasOwn(entry, "initiative")) initiative = entry.initiative;
    if (Object.hasOwn(entry, "masterCheck")) masterCheck = entry.masterCheck;
    if (Object.hasOwn(entry, "spotlight")) spotlight = entry.spotlight;
    const badge = result ? `${result.die} + ${result.bonus} = ${result.total} · ${result.success ? 'Sucesso' : 'Falha'}${result.combat?.damage ? ' · Dano '+result.combat.damage : ''}` : '';
    if (entry.masterTurn) node.append(element('div', 'narration', entry.privateTo && entry.privateTo !== character.name ? 'Teste individual do mestre' : `Turno de ${enemyLabel(entry.masterTurn.name)} · ${badge}`));
    else {
      const presentation = characterCard(entry.actor, 'player', badge, entry.recipient);
      writePlayer(presentation, entry.mode, entry.intent);
      node.append(presentation.card);
    }
    turns.append(node);
    if (Number.isInteger(entry.scarecrowsLeft)) scarecrowsLeft = entry.scarecrowsLeft;
    const visible = !entry.privateTo || entry.privateTo === character.name;
    const changedScene = entry.sceneId !== sceneId;
    const unread = visible && entry.id > alreadyRead;
    if (unread && entry.readGate && result?.combat && !seenBattles.has(entry.requestId)) await replayCombat(node,entry);
    if(entry.requestId){
      const previous=[...turns.querySelectorAll('[data-live-battle]')].find(n=>n.dataset.liveBattle===entry.requestId);
      previous?.remove();
    }
    await enterCampaignScene(entry.sceneId, node, unread);
    if (unread && (entry.revealGate || entry.perceptionReveal) && !changedScene) await eventPause(node);
    if (visible && entry.revealGate) node.append(element('h2','battle-heading','Encontro hostil'));
    if (visible) await renderResolution(node, { events: entry.events }, false);
    else node.append(element('p', 'narration', 'O mestre concluiu um teste individual.'));
    if (unread && entry.testGate) await eventPause(node);

    scene = entry.scene;
    npcMemory = mergeNpcContinuity(npcMemory, entry.npcContinuity);
    if (Array.isArray(entry.visited)) for (const id of entry.visited) if (Object.hasOwn(scenes, id)) visited.add(id);
    history.push(entry);
    canon=applyCanon(canon,entry,partyProfiles());
    revision = entry.id;
    saveRoomProgress();
  }
  revision = state.revision;
  for(const name of legacyNeutralized(history,formation))if(!combatants.has(name))combatants.set(name,{name,maximum:8,life:0});
  for (const [name, life] of Object.entries(state.injuries || {})) injuries.set(name, life);
  for (const item of Object.values(state.combatants || {})) combatants.set(item.name, item);
  if (state.npcMemory) npcMemory={...npcMemory,...state.npcMemory};
  if (state.canon) canon=state.canon;
  saveRoomProgress();
  renderTargets();
  if (room.state.readBarrier?.waiting.includes(character.name)) await acknowledgeRoom();
}

async function remember(turn, context, result, resolution) {
  const clash = result?.combat;
  const defeated = clash ? Number(clash.fair && clash.before > 0 && clash.enemyLife === 0) : 0;
  const encounter = fairProgress(sceneId, scarecrowsLeft, result, defeated);
  const next = encounter.resolved ? fairAftermath
    : availableScenes(sceneId, visited).includes(resolution.nextScene) ? resolution.nextScene : sceneId;
  const proposal = !initiative && encounterProposal(resolution.encounter, partyProfiles(),next);
  const nextInitiative = next !== sceneId || (sceneId !== startScene && resolution.encounterEnd)
    ? null : initiative ? advanceInitiative(initiative, entry => alive(entry, clash, context.actor))
    : proposal && partyProfiles().some(p => alive({kind:'player',name:p.name}, clash, context.actor))
      ? startInitiative(partyProfiles().filter(p => alive({kind:'player',name:p.name}, clash, context.actor)), Math.random, proposal) : null;
  const noticed = !nextInitiative && context.masterTurn?.kind === 'check' && result?.skill === 'percepcao' && result.success;
  const nextSpotlight = noticed ? context.actor : null;
  const nextCheck = nextInitiative || noticed ? null : validMasterCheck(resolution.nextTurn);
  const perceptionReveal = context.masterTurn?.kind === "check" && result?.skill === "percepcao";
  const source=context.masterTurn?.kind==='enemy'?context.masterTurn.name:context.actor;
  const proposedHelp=resolution.assistance;
  const allies=context.masterTurn?.kind==='enemy' ? (initiative?.order||[]).filter(e=>e.kind==='enemy').map(e=>e.name) : partyProfiles().map(p=>p.name);
  const foes=context.masterTurn?.kind==='enemy' ? partyProfiles().map(p=>p.name) : (initiative?.order||[]).filter(e=>e.kind==='enemy').map(e=>e.name);
  const assistance=!result && next===sceneId && initiative && proposedHelp && proposedHelp.ally!==source && allies.includes(proposedHelp.ally) && foes.includes(proposedHelp.target)
    ? {source,ally:proposedHelp.ally,target:proposedHelp.target,round:initiative.round} : null;
  const entry = { reaction:context.reaction, ability:context.power, sceneBefore:sceneId, arrival: next!==sceneId ? [sceneAtmosphere(next), ...(next===fairAftermath?[gregorasInvitation]:[])] : [], facts:resolution.facts, relations:resolution.relations, assistance, perceptionReveal, revealGate: Boolean(proposal), testGate: Boolean(nextCheck), readGate: Boolean(clash || proposal || perceptionReveal || nextCheck || next !== sceneId), spotlight: nextSpotlight, privateTo: context.masterTurn?.kind === "check" && result?.skill === "percepcao" && result.success ? context.actor : undefined, initiative: nextInitiative, masterCheck: nextCheck, masterTurn: context.masterTurn, actor: context.actor, mode: context.mode, intent: context.intent, recipient: context.recipient,
    requestId: context.requestId, power: Boolean(context.power), result, events: resolution.events, scene: resolution.scene, sceneId: next, scarecrowsLeft: encounter.remaining, npcContinuity: resolution.npcContinuity, visited: [...new Set([...visited, next])] };
  if (room) {
    const state = await roomRequest(room.server, `/rooms/${room.state.code}/turn`, { revision: context.revision, turn: entry });
    room.state = state;
    revision = state.turns.find(item => item.requestId === context.requestId)?.id ?? state.revision;
    energy = state.energy ?? energy;
    entry.id=revision;
  } else {
    entry.id=history.length+1;
    if(context.power) energy-=cost;
  }
  recordCombat(context.actor, clash);
  initiative = nextInitiative;
  masterCheck = nextCheck;
  spotlight = nextSpotlight;
  scene = resolution.scene;
  npcMemory = mergeNpcContinuity(npcMemory, resolution.npcContinuity);
  scarecrowsLeft = encounter.remaining;
  history.push(entry);
  canon=room?.state.canon || applyCanon(canon,entry,partyProfiles());
  if (context.power) usePower.checked = false;
  const changedScene = next !== sceneId;
  await enterCampaignScene(next, turn);
  if ((proposal || perceptionReveal) && !changedScene) await eventPause(turn);
  if (proposal) turn.append(element('h2', 'battle-heading', 'Encontro hostil'));
  await renderResolution(turn, resolution);
  if (nextCheck) await eventPause(turn);
  if (entry.readGate) {
    try { await acknowledgeRoom(); } catch (error) { status.textContent = error.message; }
  }
  renderTargets();
  saveRoomProgress();
  status.textContent = '';
}

async function finishRoll(key) {
  status.textContent = 'A Groq está narrando a consequência…';
  const { turn, context, result } = pending;
  if(result?.combat && !validBattleTarget(result.combat,partyProfiles(),sceneId===startScene?formation:[],initiative)){
    pending=null;turn.remove();input.value=context.intent;
    throw new Error('Resultado anterior inválido: alvo não pertence aos inimigos. Reenvie a ação.');
  }
  pending.resolution ||= await askMaster('narrateRoll', { ...context, result }, key);
  await remember(turn, context, result, pending.resolution);
  pending = null;
}

form.addEventListener('change', () => { updateMode(); if (character) renderResource(); });
usePower.addEventListener('change', () => { if (usePower.checked) byId('abilities-menu').open = false; });
byId('sheet-open').addEventListener('click', () => {
  if (!character) return;
  byId('sheet-title').textContent = character.name;
  const content = byId('sheet-content');
  content.replaceChildren(element('p', 'sheet-class', `${character.className} · ${character.height} cm`),
    element('p', '', `Vida ${currentHealth()}/${maxHealth()} · ${character.resource} ${energy}/${character.max}`));
  const art = element('img', 'full-art sheet-art');
  art.alt = character.className;
  setArt(art, character);
  const grid = element('div','sheet-main');
  const attributes = element('table','sheet-attribute-table');
  const header = element('tr');
  for (const title of ['Atributo','Base','Bônus','Total']) header.append(element('th','',title));
  attributes.append(header);
  for (const [key,value] of Object.entries(character.attributes)) {
    const row = element('tr');
    for (const item of [attributeLabels[key],value.base,`+${value.bonus}`,value.total]) row.append(element('td','',String(item)));
    attributes.append(row);
  }
  grid.append(art,attributes);
  content.append(grid, element('p','sheet-note','Testes: d20 + modificador do atributo (total − 10, dividido por 2).'), element('h3','','Equipamento inicial'));
  const gear = element('ul');
  for (const item of equipmentFor(character)) gear.append(element('li','',item));
  content.append(gear, element('h3','','Habilidades'));
  for (const ability of classAbilities(character)) content.append(element('strong','',`${ability.name} · ${cost} ${character.resource}`), element('p','',ability.effect));
  const values = Object.entries(character.attributes).map(([key,value])=>[key,value.total]);
  const labels = attributeLabels;
  content.append(element('h3','','Vantagens e limitações'),
    element('p','',`Maior aptidão: ${values.filter(([,v]) => v === Math.max(...values.map(([,n]) => n))).map(([k])=>labels[k]).join(', ')}.`),
    element('p','',`Menor aptidão: ${values.filter(([,v]) => v === Math.min(...values.map(([,n]) => n))).map(([k])=>labels[k]).join(', ')}.`));
  byId('character-sheet').showModal();
});
byId('sheet-close').addEventListener('click', () => byId('character-sheet').close());
function renderDiary() {
  const list=byId('diary-content');
  list.replaceChildren();
  const query=byId('diary-search').value.trim().toLocaleLowerCase('pt-BR');
  const visible=history.filter(entry=>!entry.privateTo||entry.privateTo===character.name);
  const found=visible.filter(entry=>!query||JSON.stringify([entry.actor,entry.intent,entry.reaction,entry.ability,entry.events,entry.sceneId,entry.arrival]).toLocaleLowerCase('pt-BR').includes(query));
  byId('diary-count').textContent=`${found.length} acontecimentos disponíveis`;
  for(const entry of [...found].reverse()){
    const card=element('article','diary-entry');
    card.append(element('strong','',`#${entry.id} · ${entry.masterTurn?.name||entry.actor} · ${scenes[entry.sceneId]?.title||entry.sceneId}`));
    if(!entry.masterTurn&&entry.intent)card.append(element('p','card-gesture',entry.intent));
    if(entry.reaction)card.append(element('p','card-gesture','Reação: '+entry.reaction));
    if(entry.ability)card.append(element('p','roll-meta','Habilidade: '+entry.ability.name));
    for(const line of entry.arrival||[])card.append(element('p','',line));
    if(entry.result)card.append(element('p','roll-meta',`d20 ${entry.result.die} · Total ${entry.result.total} · ${entry.result.success?'Sucesso':'Falha'}`));
    for(const event of entry.events||[]) card.append(element('p','', [event.speaker,event.action,event.line].filter(Boolean).join(' ')));
    list.append(card);
  }
  if(!query && !openingPending){
    const opening=element('article','diary-entry');
    opening.append(element('strong','','Abertura · Feira de St. Phanourios'),element('p','',fairSetting),element('p','',fairWarning),element('p','',fairReveal(formation)));
    list.append(opening);
  }
  const relations=byId('diary-relations');
  relations.replaceChildren();
  for(const relation of visibleRelations(canon,character,partyProfiles())){
    const item=element('article','diary-entry');
    item.append(element('strong','',`${relation.fromName} → ${relation.toName}`),
      element('p','',`${relation.bond} · Confiança ${relation.trust} · Afinidade ${relation.affinity}`),
      element('small','',relation.reason));
    relations.append(item);
  }
  if(!relations.children.length)relations.append(element('p','', 'Nenhuma relação descoberta ainda.'));
}
byId('diary-open').addEventListener('click',()=>{if(!character)return;renderDiary();byId('campaign-diary').showModal();});
byId('diary-search').addEventListener('input',renderDiary);
byId('diary-close').addEventListener('click',()=>byId('campaign-diary').close());
form.addEventListener('submit', async event => {
  event.preventDefault();
  const intent = input.value.trim();
  if (busy || pending || !intent || !canAct()) return;
  const key = room && !room.state.isHost ? confirmedKey : needKey();
  if (!key && (!room || room.state.isHost)) return;
  const mode = form.elements.mode.value;
  if (!character) return;
  const actor = character.name;
  const recipient = mode === 'fala' ? target.value : '';
  const power = usePower.checked && energy >= cost ? classAbilities(character)[powerChoice.selectedIndex] : null;
  const context = gameContext(actor, intent, mode, recipient, power);

  busy = true;
  updateControls();
  status.textContent = 'A Groq está interpretando a jogada…';
  const turn = element('article', 'turn');
  const label = mode === 'fala' ? 'Fala' : 'Ação';
  const presentation = characterCard(actor, 'player', label, recipient);
  const { card, badge } = presentation;
  writePlayer(presentation, mode, intent);
  turn.append(card);
  turns.append(turn);
  reveal(card);

  try {
    const decision = await askMaster('adjudicate', context, key);
    const opponent = encounterOpponent(decision.check?.combat);
    if (opponent) opponent.supporters = combatSupporters(opponent,context);
    const check = decision.check ? checkFor(character, decision.check, power, opponent?.supporters.length ? 2 : 0) : null;
    if (check) {
      status.textContent = '';
      if (initiative && opponent?.incoming) throw new Error('Aguarde o turno do inimigo para defender.');
      const result = await requestRoll(check, turn, opponent, false, context);
      if (!result) {
        turn.remove();
        return;
      }
      input.value = '';
      badge.textContent = label + (result.success ? ' · Sucesso' : ' · Falha');
      pending = { turn, context, result };
      await finishRoll(key);
    } else {
      input.value = '';
      badge.textContent = label + ' · Sem rolagem';
      await remember(turn, context, null, decision.resolution);
    }
  } catch (error) {
    if (!pending) {
      turn.remove();
      input.value = intent;
    }
    if (error.roomStatus === 409) {
      pending = null;
      turn.remove();
      input.value = intent;
    }
    status.textContent = pending ? error.message + ' Seu resultado foi guardado.' : error.message;
  } finally {
    busy = false;
    updateControls();
    if (room) void syncRoom();
    void driveTurn();
  }
});

retry.addEventListener('click', async () => {
  if (busy) return;
  if (!pending && turnError) { turnError = false; void driveTurn(); return; }
  if (!pending) return;
  const key = room && !room.state.isHost ? confirmedKey : needKey();
  if (!key && (!room || room.state.isHost)) return;
  busy = true;
  updateControls();
  try {
    await finishRoll(key);
    turnError = false;
  } catch (error) {
    if (error.roomStatus === 409) {
      input.value = pending.context.intent;
      pending.turn.remove();
      pending = null;
      status.textContent = error.message;
    } else status.textContent = error.message + ' Seu resultado foi guardado.';
  } finally {
    busy = false;
    updateControls();
    if (room) void syncRoom();
    void driveTurn();
  }
});

reset.addEventListener('click', () => {
  if (busy || room) return;
  energy = character.max;
  history.length = 0;
  scene = openingScene;
  resetCampaign();
  renderTargets();
  pending = null;
  turns.replaceChildren();
  status.textContent = '';
  input.value = '';
  form.elements.mode.value = 'acao';
  settings.open = false;
  feed.scrollTop = 0;
  updateMode();
  updateControls();
  void driveTurn();
});

function eventPause(container) {
  const pause = element('div', 'event-pause');
  const button = element('button', 'event-continue', 'Continuar');
  button.type = 'button';
  pause.append(element('span', 'event-ellipsis', '…'), button);
  container.append(pause);
  reveal(pause);
  button.focus({ preventScroll: true });
  return new Promise(resolve => button.addEventListener('click', () => { pause.remove(); resolve(); }, {once:true}));
}

async function openCampaign(animate = true) {
  if (!openingPending || busy || !character) return;
  busy = true;
  byId('opening-continue').hidden = true;
  const reaction = byId('opening-reaction');
  reaction.hidden = false;
  formation = fairFormationFor(partyProfiles().length,room?.state.initialInitiative);
  scarecrowsLeft = formation.length;
  if (animate) await typeText(reaction, fairReveal(formation));
  else reaction.textContent=fairReveal(formation);
  reaction.before(element('h2', 'battle-heading', 'Início do combate'));
  if (animate) reveal(reaction);
  openingPending = false;
  scene = `${fairSetting} ${fairWarning} ${fairReveal(formation)}`;
  initializeInitiative();
  updateCampaignCover();
  try {
    if (room) {
      const record=savedRoom(room.state.code);
      const alreadyRead=Math.max(record?.seenRevision??0, room.state.readRevision??0);
      if (!room.state.revision && room.state.readRevision<0) await acknowledgeRoom();
      saveRoomProgress();
      await readRoom(room.state,alreadyRead);
      const battle=room.state.battle;
      if(battle?.actor===character.name && battle.context && battle.result?.combat){
        const node=element('article','turn');turns.append(node);
        node.append(element('p','narration',`Rolagem recuperada: ${battle.result.die} · ${battle.result.success?'Sucesso':'Falha'} · ${battle.result.combat.name}`));
        pending={turn:node,context:battle.context,result:battle.result};
        seenBattles.add(battle.id);
        status.textContent='Rolagem salva. Retome a narração para continuar.';
      }
    }
  } catch (error) { status.textContent = error.message; }
  busy = false;
  updateControls();
  if (!animate) feed.scrollTop=feed.scrollHeight;
  void driveTurn();
}
byId('opening-continue').addEventListener('click', () => void openCampaign(true));

byId('campaign-prologue').textContent = prologue;
resetCampaign();
initSetup({
  onHome: () => showHome(true),
  hasKey: () => Boolean(confirmedKey),
  onPlay: (profile, session) => {
    if (!session && !needKey()) return;
    clearInterval(roomTimer);
    clearInterval(aiTimer);
    clearInterval(presenceTimer);
    character = characterSheet(profile);
    const abilities = classAbilities(character);
    powerChoice.replaceChildren(...abilities.map(({name}) => new Option(name, name)));
    byId('power-choice-label').hidden = abilities.length < 2;
    energy = character.max;
    room = session;
    revision = 0;
    pending = null;
    scene = openingScene;
    history.length = 0;
    turns.replaceChildren();
    resetCampaign();
    seenBattles.clear();
    input.value = '';
    usePower.checked = false;
    status.textContent = '';
    reset.hidden = Boolean(room);
    setArt(byId('active-portrait'), profile);
    byId('active-portrait').classList.add('class-portrait');
    byId('active-name').textContent = character.name;
    showHome(false);
    renderTargets();
    updateControls();
    if (room) {
      const record=rememberRoom(room.state,profile);
      if (record?.opened) void openCampaign(false);
      presenceTimer = setInterval(updatePresence, 5000);
      void updatePresence();
      if (!busy) void syncRoom();
      roomTimer = setInterval(syncRoom, 1800);
      aiTimer = setInterval(serveRoomAI, 1600);
    }
    feed.focus();
    if (!room) void driveTurn();
  },
});
