import { validBattleTarget } from './combat-policy.js';
import { characterSheet, cost, validProfile } from './characters.js';
import { startInitiative, activeTurn } from './initiative.js';
import { fairFormationFor } from './mhoried.js';
import { applyCanon, newCanon } from './canon.js';

const project = import.meta.env?.VITE_FIREBASE_PROJECT_ID || 'oraculo-rpg-dadfe';
const database = `projects/${project}/databases/(default)/documents`;
const base = `https://firestore.googleapis.com/v1/${database}/rooms`;
const codePattern = /^(?:[0-9]{5}|[A-F0-9]{8})$/;
const online = player => Date.now() - (player.lastSeen || 0) < 16000;
const tokenKey = 'rollMaster.roomToken.v1';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let token;

function identity() {
  if (!token) {
    try { token = localStorage.getItem(tokenKey); } catch {}
    token ||= crypto.randomUUID();
    try { localStorage.setItem(tokenKey, token); } catch {}
  }
  return token;
}
function failure(message, status = 400) {
  const error = new Error(message);
  error.roomStatus = status;
  return error;
}
async function request(method, url, body, fetcher) {
  const response = await fetcher(url, {
    method, headers: body ? {'Content-Type':'application/json'} : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw failure(detail.error?.message || 'Falha na conexão com o Firebase.', response.status);
  }
  return response.json();
}
function roomUrl(code) { return `${base}/rollmaster_${code}`; }
function logPath(code,id) { return `rollmaster_${code}_canon_${String(id).padStart(10,'0')}`; }
function documentWrite(path, value, condition) {
  return {update:{name:`${database}/rooms/${path}`,...encode(value)},currentDocument:condition};
}
async function archiveTurns(game, fetcher) {
  if (!game.archiveStart) return [];
  const firstLive=game.turns[0]?.id??game.revision+1;
  const archived=[];
  if (game.legacyThrough && firstLive>game.archiveStart) {
    const document=await request('GET',`${base}/${logPath(game.code,'legacy')}`,null,fetcher);
    archived.push(...decode(document).turns.filter(t=>t.id<firstLive));
  }
  const start=Math.max(game.archiveStart,(game.legacyThrough||0)+1);
  for(let id=start;id<firstLive;id+=12){
    const batch=Array.from({length:Math.min(12,firstLive-id)},(_,index)=>id+index);
    const documents=await Promise.all(batch.map(n=>request('GET',`${base}/${logPath(game.code,n)}`,null,fetcher)));
    archived.push(...documents.map(decode));
  }
  return archived.sort((a,b)=>a.id-b.id);
}
function decode(document) {
  return JSON.parse(document.fields?.rollMasterState?.stringValue || '{}');
}
function encode(game) { return {fields:{rollMasterState:{stringValue: JSON.stringify(game)}}}; }
function waiting(game) {
  return game.players.filter(player => online(player) && player.readRevision < game.readRevision).map(player => player.profile.name);
}
function living(game) {
  return game.players.filter(player => (game.injuries?.[player.profile.name] ?? 1) > 0);
}
function owner(game) {
  const last = game.turns.at(-1);
  if (last?.masterCheck) return last.masterCheck.actor;
  if (last?.spotlight) return last.spotlight;
  const state = last ? last.initiative : game.initialInitiative;
  const active = activeTurn(state);
  if (active?.kind === 'player') return active.name;
  const alive = living(game);
  if (active?.kind === 'enemy') return alive[(state.round + state.cursor) % alive.length]?.profile.name;
  return game.narrativeTurn;
}
export function lobbyReady(players) {
  return players.length >= 2 && players.every(online);
}
export function masterStatus(state, viewer, now=Date.now()) {
  const job=state?.ai;
  const owner=state?.turnOwner;
  if(job?.done && job.error)return {error:true,text:'Mestre interrompido · '+job.error+(owner===viewer?' · Retome a narração.':' · '+(owner||'O jogador do turno')+' pode retomar a narração.')};
  if(job && !job.done){
    if(now-job.created>120000)return {error:true,text:'Mestre demorou demais. '+(owner||'O jogador do turno')+' pode retomar a narração.'};
    return {text:'Mestre interpretando o turno de '+(job.context?.actor||owner||'jogador')+'…'};
  }
  if(owner && owner!==viewer)return {text:'Aguardando '+owner+' concluir o turno ou a defesa.'};
  return null;
}
function stateFor(game, member) {
  return { code:game.code, started:game.started, canStart:lobbyReady(game.players), host:game.players[0].profile.name, isHost:game.players[0].id === member.id,
    players:game.players.map(p=>({...p.profile,level:1,energy:p.energy,online:online(p),lastSeen:p.lastSeen||0})), revision:game.revision, turns:game.turns,
    energy:member.energy, profile:member.profile, readRevision:member.readRevision, turnOwner:owner(game), initialInitiative:game.initialInitiative, injuries:game.injuries, combatants:game.combatants, npcMemory:game.npcMemory, canon:game.canon,archiveStart:game.archiveStart,
    readBarrier:{revision:game.readRevision,waiting:waiting(game)}, battle:game.battle||null, ai:game.ai ? {...game.ai,canExecute:(game.ai.executorId||game.players[0].id)===member.id} : null };
}
function initialOrder(game) {
  let seed = parseInt(game.code,16) >>> 0;
  return startInitiative(game.players.map(p=>p.profile),()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  },null,fairFormationFor(game.players.length));
}
function profileRecord(profile, id) {
  if (!validProfile(profile)) throw failure('Ficha inválida.');
  const {name,classId,gender} = profile;
  return {id,profile:{name:name.trim(),classId,gender},energy:characterSheet(profile).max,readRevision:-1,lastSeen:Date.now()};
}

export function createRoomClient(id = identity(), fetcher = fetch) {
  return async function roomRequest(_server, path, body) {
    const match = path.match(/^\/rooms(?:\/([0-9]{5}|[A-F0-9]{8})(?:\/(join|start|ack|turn|ai-request|ai-result|battle|presence|archive|delete))?)?$/);
    if (!match) throw failure('Código da sala inválido.');
    const [,code,operation] = match;
    if (!code) {
      const player=profileRecord(body?.profile,id);
      for (let attempt=0;attempt<12;attempt++) {
        const newCode=String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000);
        const game={code:newCode,started:false,players:[player],revision:0,readRevision:0,turns:[],injuries:{},combatants:{},canon:newCanon()};
        try {
          await request('PATCH',roomUrl(newCode)+'?currentDocument.exists=false',encode(game),fetcher);
          return stateFor(game,player);
        } catch(error) {
          if (![409,412,400].includes(error.roomStatus) || attempt===11) throw error;
        }
      }
    }
    if (!codePattern.test(code)) throw failure('Código inválido.');
    for (let attempt=0;attempt<6;attempt++) {
      let document;
      try { document=await request('GET',roomUrl(code),null,fetcher); }
      catch(error) { if(error.roomStatus===404) throw failure('Sala não encontrada. Confira o código.',404); throw error; }
      const game=decode(document);
      if (game.deleted) throw failure('Esta campanha foi excluída pelo anfitrião.',410);
      if (game.code!==code || !Array.isArray(game.players)) throw failure('Sala inválida.');
      let member=game.players.find(p=>p.id===id);
      const archiveWrites=[];
      if (operation==='join') {
        const player=profileRecord(body?.profile,id);
        if (member) {
          if (JSON.stringify(member.profile)!==JSON.stringify(player.profile)) throw failure('Entre com a ficha original desta sala.',409);
          member.lastSeen=Date.now();
        } else {
        if (game.started) throw failure('A aventura já começou.',409);
        if (game.players.length>=4) throw failure('A sala está cheia.',409);
        if (game.players.some(p=>p.profile.name.toLowerCase()===player.profile.name.toLowerCase())) throw failure('Já existe um personagem com esse nome.',409);
        game.players.push(player); member=player;
        }
      } else {
        if (!member) throw failure('Entre na sala com seu personagem.',403);
        if (!operation) return stateFor(game,member);
        if (operation==='archive') return {...stateFor(game,member),archivedTurns:await archiveTurns(game,fetcher)};
        if (operation==='delete') {
          if(game.players[0].id!==id) throw failure('Apenas o anfitrião pode excluir a campanha.',403);
          try {
            await request('PATCH',roomUrl(code)+'?currentDocument.updateTime='+encodeURIComponent(document.updateTime),encode({code,deleted:true,deletedAt:Date.now()}),fetcher);
            return {code,deleted:true};
          } catch(error) {
            if (![409,412,400].includes(error.roomStatus) || attempt===5) throw error;
            await delay(100*(attempt+1));
            continue;
          }
        } else if (operation==='presence') {
          if (Date.now()-(member.lastSeen||0)<4500) return stateFor(game,member);
          member.lastSeen=Date.now();
        } else if (operation==='start') {
          if (game.players[0].id!==id) throw failure('Apenas o anfitrião inicia a aventura.',403);
          if (game.started) return stateFor(game,member);
          if (!lobbyReady(game.players)) throw failure('Aguarde pelo menos dois jogadores; todos precisam estar online.',409);
          game.started=true;
          game.initialInitiative=initialOrder(game);
          game.narrativeTurn=game.players[0].profile.name;
        } else if (operation==='ack') {
          if (!game.started || body?.revision!==game.revision) throw failure('A cena avançou. Leia o novo acontecimento.',409);
          member.readRevision=Math.max(member.readRevision,game.revision);
        } else if(operation==='battle'){
          const battle=body?.battle, active=game.turns.at(-1)?.initiative||game.initialInitiative;
          if(!game.started||body.revision!==game.revision||owner(game)!==member.profile.name||battle?.actor!==member.profile.name||typeof battle.id!=='string'||battle.context?.requestId!==battle.id)throw failure('Batalha fora do turno.',409);
          const fair=(!game.turns.length||game.turns.at(-1)?.sceneId==='mhoried_market')?fairFormationFor(game.players.length,game.initialInitiative):[];
          if(!validBattleTarget(battle.result?.combat,game.players.map(p=>p.profile),fair,active))throw failure('Alvo de batalha inválido.');
          if(game.battle){if(game.battle.id===battle.id)return stateFor(game,member);throw failure('Já existe uma rolagem aguardando narração.',409);}
          game.battle=battle;
        } else if (operation==='turn') {
          const turn=body?.turn;
          if (typeof turn?.requestId!=='string') throw failure('Jogada inválida.');
          if (game.turns.some(t=>t.requestId===turn.requestId && t.actor===member.profile.name)) return stateFor(game,member);
          if (!game.started || body.revision!==game.revision || member.readRevision<game.readRevision || waiting(game).length) throw failure('Aguarde a confirmação da cena atual.',409);
          if (owner(game) && owner(game)!==member.profile.name) throw failure('Aguarde seu turno.',409);
          if (turn.actor!==member.profile.name || !Array.isArray(turn.events) || turn.events.length>8 || typeof turn.scene!=='string' || !['acao','fala'].includes(turn.mode)) throw failure('Jogada inválida.');
          if (turn.power && member.energy<cost) throw failure('Recurso insuficiente.');
          if (turn.power) member.energy-=cost;
          if (turn.result?.combat) {
            const fair=(!game.turns.length||game.turns.at(-1)?.sceneId==='mhoried_market')?fairFormationFor(game.players.length,game.initialInitiative):[];
            if(!validBattleTarget(turn.result.combat,game.players.map(p=>p.profile),fair,game.turns.at(-1)?.initiative||game.initialInitiative))throw failure('Alvo de combate inválido.');
            if(game.battle && (game.battle.id!==turn.requestId||JSON.stringify(game.battle.result)!==JSON.stringify(turn.result)))throw failure('Rolagem não corresponde ao registro da batalha.',409);
            const combat=turn.result.combat;
            game.injuries[member.profile.name]=combat.playerLife;
            game.combatants??={};
            game.combatants[combat.name]={name:combat.name,maximum:combat.maximum,life:combat.enemyLife};
          }
          game.npcMemory ??= {};
          for (const item of turn.npcContinuity || []) {
            if (typeof item?.id === 'string' && typeof item.state === 'string') game.npcMemory[item.id] = item.state;
          }
          if (!game.archiveStart) {
            game.archiveStart=game.turns[0]?.id || game.revision+1;
            game.legacyThrough=game.revision;
            if(game.turns.length)archiveWrites.push(documentWrite(logPath(code,'legacy'),{turns:game.turns.slice()},{exists:false}));
            game.canon=game.turns.reduce((memory,entry)=>applyCanon(memory,entry,game.players.map(p=>p.profile)),game.canon||newCanon());
          }
          const committed={...turn,id:++game.revision};
          game.canon=applyCanon(game.canon,committed,game.players.map(p=>p.profile));
          game.turns.push(committed);
          archiveWrites.push(documentWrite(logPath(code,committed.id),committed,{exists:false}));
          const alive=living(game);
          const index=alive.findIndex(p=>p.id===id);
          game.narrativeTurn=alive[(index+1)%alive.length]?.profile.name || null;
          if (turn.readGate) game.readRevision=game.revision;
          game.ai=null;game.battle=null;
          // Keep the complete log until nearing Firestore's document size limit.
          while (JSON.stringify(game).length>650000 && game.turns.length>1) game.turns.shift();
        } else if (operation==='ai-request') {
          if (!game.started || body.revision!==game.revision || member.readRevision<game.readRevision || waiting(game).length || (owner(game) && owner(game)!==member.profile.name)) throw failure('Aguarde seu turno.',409);
          if (!['adjudicate','narrateRoll'].includes(body.kind) || body.context?.actor!==member.profile.name || typeof body.id!=='string') throw failure('Pedido do mestre inválido.');
          if (game.ai?.id===body.id) return stateFor(game,member);
          if (game.ai && !game.ai.done && Date.now()-game.ai.created<120000) throw failure('O mestre está atendendo outra solicitação.',409);
          const executor=body.useOwnKey===true?member:game.players[0];
          game.ai={id:body.id,kind:body.kind,context:body.context,executorId:executor.id,executor:executor.profile.name,created:Date.now(),done:false};
        } else if (operation==='ai-result') {
          if (game.ai && (game.ai.executorId||game.players[0].id)!==id) throw failure('Apenas o executor designado pode responder pelo mestre.',403);
          if (game.ai?.id!==body.id || game.ai.done) return stateFor(game,member);
          game.ai={...game.ai,done:true,result:body.result??null,error:body.error??null};
        } else throw failure('Operação inválida.');
      }
      member.lastSeen=Date.now();
      try {
        if(archiveWrites.length){
          await request('POST',`https://firestore.googleapis.com/v1/${database}:commit`,{writes:[documentWrite(`rollmaster_${code}`,game,{updateTime:document.updateTime}),...archiveWrites]},fetcher);
        }else await request('PATCH',roomUrl(code)+'?currentDocument.updateTime='+encodeURIComponent(document.updateTime),encode(game),fetcher);
        return stateFor(game,member);
      } catch(error) {
        if (![409,412,400].includes(error.roomStatus) || attempt===5) throw error;
        await delay(100*(attempt+1));
      }
    }
  };
}
export const roomRequest = (...args) => createRoomClient()(...args);
export function isRoomHost(session) { return Boolean(session?.state.isHost); }
