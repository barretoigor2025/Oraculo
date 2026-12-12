import { characterSheet, classAbilities, classes, cost, attributeLabels, readSlots, resolveClassId, validProfile } from './characters.js';
import { roomRequest } from './rooms.js';
import { savedRooms, rememberRoom, forgetRoom } from './saved-rooms.js';
import { scenes } from './mhoried.js';

const byId = id => document.getElementById(id);
const viewIds = ['roster', 'editor', 'world', 'lobby'];
let storage;
try { storage = globalThis.localStorage; } catch {}
const slots = readSlots(storage);
let selected = slots.findIndex(Boolean);
let editing = -1;
let room;
let roomProfile;
let navigating;
let resumeHandler;

function show(id) {
  for (const view of viewIds) byId(view).hidden = view !== id;
  byId('setup').scrollTop = 0;
}

function button(label, handler) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.addEventListener('click', handler);
  return node;
}

export function setArt(node, profile) {
  const classId = resolveClassId(profile.classId);
  node.dataset.class = classId;
  node.dataset.gender = profile.gender;
  if (node.classList.contains('full-art')) {
    const art = new URL(`../assets/adultos/${classId}-${profile.gender}.webp`, import.meta.url);
    node.src = art.href;
  }
}

function renderSlots() {
  const list = byId('slots');
  list.replaceChildren();
  slots.forEach((profile, index) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    if (!profile) slot.append(button(`+ Criar personagem · Vaga ${index + 1}`, () => edit(index)));
    else {
      const sheet = characterSheet(profile);
      const choose = button(`${profile.name} · ${sheet.className}`, () => { selected = index; renderSlots(); });
      choose.setAttribute('aria-pressed', String(selected === index));
      const portrait = document.createElement('span');
      portrait.className = 'portrait class-portrait';
      portrait.setAttribute('aria-hidden', 'true');
      setArt(portrait, profile);
      choose.prepend(portrait);
      slot.append(choose, button('Editar', () => edit(index)));
    }
    list.append(slot);
  });
  byId('continue-roster').disabled = selected < 0;
}

function readForm() {
  const form = byId('profile-form').elements;
  return { name: form.profileName.value.trim(), classId: form.classId.value, gender: form.gender.value, age: 'adulto' };
}

function preview() {
  const profile = readForm();
  const sheet = characterSheet(profile);
  setArt(byId('full-art'), profile);
  const stats = byId('sheet-stats');
  stats.replaceChildren();
  for (const line of [
    ['Altura', `${sheet.height} cm`],
    ['Atributos', Object.entries(sheet.attributes).map(([key,value])=>`${attributeLabels[key]} ${value.total}`).join(' · ')],
    [sheet.resource, String(sheet.max)],
    ...classAbilities(sheet).map(({name, effect}) => [`${name} · ${cost} ${sheet.resource.toLowerCase()}`, effect]),
  ]) {
    const group = document.createElement('p');
    const label = document.createElement('strong');
    label.textContent = line[0];
    group.append(label, document.createElement('br'), document.createTextNode(line[1]));
    stats.append(group);
  }
}

function edit(index) {
  editing = index;
  const profile = slots[index] || { name: '', classId: 'guerreiro', gender: 'homem', age: 'adulto' };
  const form = byId('profile-form').elements;
  form.profileName.value = profile.name;
  form.classId.value = profile.classId;
  form.gender.value = profile.gender;
  preview();
  show('editor');
}

export function openSetup() {
  byId('setup').hidden = false;
  renderSlots();
  show('roster');
}

function renderMembers(state) {
  const memberList = byId('room-members');
  memberList.replaceChildren();
  for (const profile of state.players) {
    const item = document.createElement('li');
    item.className = 'lobby-character';
    const art = document.createElement('img');
    art.className = 'full-art lobby-art';
    art.alt = '';
    setArt(art, profile);
    const name = document.createElement('strong');
    name.textContent = profile.name;
    const details = document.createElement('small');
    details.textContent = `${characterSheet(profile).className} · Nível ${profile.level || 1}`;
    const presence = document.createElement('span');
    presence.className = 'lobby-presence';
    presence.textContent = (profile.online ? '● Online' : '● Offline') + (state.host === profile.name ? ' · Anfitrião' : '');
    presence.dataset.online = String(Boolean(profile.online));
    item.append(art, name, details, presence);
    memberList.append(item);
  }
  for(let i=state.players.length;i<4;i++){
    const item=document.createElement('li');
    item.className='lobby-character lobby-empty';
    const icon=document.createElement('span');icon.textContent='+';
    const label=document.createElement('small');label.textContent='Vaga disponível';
    item.append(icon,label);memberList.append(item);
  }
}

function renderLobby(state) {
  byId('room-form').hidden=true;
  byId('room-waiting').hidden=false;
  byId('room-invite-code').textContent=state.code;
  byId('room-progress').textContent=state.players.length+'/4 jogadores · '+state.players.filter(p=>p.online).length+' online';
  byId('room-start').hidden=!state.isHost || state.started;
  byId('room-start').disabled=!state.canStart || state.started;
  byId('room-hint').textContent=state.started?'A aventura começou.':state.isHost?(state.canStart?'Todos online. Você já pode iniciar.':'Aguardando pelo menos mais um jogador. Todos os inscritos precisam estar online.'):'Aguardando o anfitrião iniciar a aventura…';
  renderMembers(state);
}

function resetLobby() {
  room=null;
  byId('room-form').hidden=false;
  byId('room-waiting').hidden=true;
  byId('room-status').textContent='';
  byId('room-code').value='';
}

async function refreshLobby(onPlay) {
  const current = room;
  if (!current || navigating || byId('setup').hidden || byId('lobby').hidden) return;
  navigating = true;
  try {
    const state = await roomRequest(current.server, `/rooms/${current.state.code}/presence`, {});
    if (room === current) {
      current.state = state;
      rememberRoom(state,roomProfile);
      renderLobby(state);
      byId('room-status').textContent='';
      if (state.started) onPlay(roomProfile, room);
    }
  } catch(error) {
    if(room===current){
      if(error.roomStatus===410 || error.roomStatus===404){
        forgetRoom(current.state.code,storage);resetLobby();renderSavedCampaigns(onPlay);
        byId('room-status').textContent=error.message;
      }else{
        byId('room-start').disabled=true;
        byId('room-status').textContent='Reconectando à sala…';
      }
    }
  } finally { navigating = false; }
}

export function renderSavedCampaigns(onPlay = resumeHandler) {
  const section=byId('saved-campaigns');
  const list=byId('saved-room-list');
  const records=savedRooms(storage);
  section.hidden=!records.length;
  list.replaceChildren();
  for (const record of records) {
    const card=document.createElement('article');
    card.className='saved-room-card';
    const info=document.createElement('div');
    const title=document.createElement('strong');
    title.textContent='Sala '+record.code;
    const detail=document.createElement('p');
    detail.textContent=`${record.profile.name} · ${scenes[record.sceneId]?.title || 'Mhoried'}`;
    const state=document.createElement('small');
    state.textContent=record.started ? (record.turnOwner ? 'Último turno: '+record.turnOwner : 'Aventura em andamento') : 'Aguardando início';
    info.append(title,detail,state);
    const resume=button('Continuar',async()=>{
      if(navigating)return;
      navigating=true;
      resume.disabled=true;
      const message=byId('saved-room-status');
      message.textContent='Recuperando a campanha…';
      try{
        const server='firebase';
        const current=await roomRequest(server,`/rooms/${record.code}/presence`,{});
        room={server,state:current};
        roomProfile=current.profile||record.profile;
        rememberRoom(current,roomProfile);
        message.textContent='';
        if(current.started)onPlay(roomProfile,room);
        else {
          byId('home').hidden=true;
          byId('setup').hidden=false;
          show('lobby');
          byId('room-code').value=current.code;
          byId('room-status').textContent='';
          renderLobby(current);
        }
      }catch(error){if([404,410].includes(error.roomStatus)){forgetRoom(record.code,storage);renderSavedCampaigns(onPlay);}message.textContent=error.message;}
      finally{resume.disabled=false;navigating=false;}
    });
    const remove=button(record.isHost?'Excluir':'Remover',async()=>{
      if(navigating)return;
      const confirmed=window.confirm(record.isHost
        ? 'Excluir a sala '+record.code+' para todos? A campanha não poderá ser retomada.'
        : 'Remover a sala '+record.code+' apenas da sua lista? A campanha dos outros jogadores continuará.');
      if(!confirmed)return;
      navigating=true;resume.disabled=true;remove.disabled=true;
      const message=byId('saved-room-status');
      try{
        if(record.isHost){
          try{await roomRequest('firebase',`/rooms/${record.code}/delete`,{});}
          catch(error){if(![404,410].includes(error.roomStatus))throw error;}
        }
        if(!forgetRoom(record.code,storage))throw new Error('Não foi possível atualizar a lista neste navegador.');
        if(room?.state.code===record.code)resetLobby();
        renderSavedCampaigns(onPlay);
        message.textContent='Campanha removida.';
      }catch(error){message.textContent=error.message;}
      finally{navigating=false;resume.disabled=false;remove.disabled=false;}
    });
    remove.className='saved-remove';
    const actions=document.createElement('div');actions.className='saved-actions';actions.append(resume,remove);
    card.append(info,actions);
    list.append(card);
  }
}
export function initSetup({ onHome, onPlay, hasKey }) {
  resumeHandler=onPlay;
  renderSavedCampaigns(onPlay);
  const options = byId('class-options');
  for (const [key, value] of Object.entries(classes)) options.add(new Option(value.name, key));
  byId('back-start').addEventListener('click', () => { renderSavedCampaigns(onPlay); onHome(); });
  byId('profile-form').addEventListener('change', preview);
  byId('profile-form').addEventListener('submit', event => {
    event.preventDefault();
    const profile = readForm();
    if (!validProfile(profile)) return;
    slots[editing] = profile;
    selected = editing;
    try { localStorage.setItem('rollMaster.characters.v1', JSON.stringify(slots)); } catch {}
    renderSlots();
    show('roster');
  });
  byId('cancel-profile').addEventListener('click', () => show('roster'));
  byId('continue-roster').addEventListener('click', () => show('world'));
  byId('back-roster').addEventListener('click', () => show('roster'));
  byId('play-solo').addEventListener('click', () => onPlay(slots[selected], null));
  byId('open-room').addEventListener('click', () => {resetLobby();show('lobby');});
  byId('room-return').addEventListener('click',()=>{renderSavedCampaigns(onPlay);onHome();});
  byId('back-world').addEventListener('click', () => show('world'));

  byId('room-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (navigating) return;
    const status = byId('room-status');
    const server = 'firebase';
    const code = byId('room-code').value.trim();
    const create = event.submitter?.value === 'create';
    if (!create && !/^[0-9]{5}$/.test(code)) {
      status.textContent = 'Informe o código de cinco números.';
      return;
    }
    if (create && !hasKey()) { status.textContent = 'O anfitrião precisa confirmar sua chave Groq na tela inicial.'; return; }
    navigating = true;
    room = null;
    byId('room-start').hidden = true;
    byId('room-waiting').hidden = true;
    byId('room-members').replaceChildren();
    status.textContent = 'Conectando à sala…';
    try {
      const state = await roomRequest(server, create ? '/rooms' : `/rooms/${code}/join`, { profile: slots[selected] });
      room = { server, state };
      roomProfile = state.profile || slots[selected];
      rememberRoom(state, roomProfile);
      renderSavedCampaigns(onPlay);
      byId('room-code').value = state.code;
      renderLobby(state);
      byId('room-status').textContent='';
      if (state.started) onPlay(roomProfile, room);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      navigating = false;
    }
  });
  setInterval(() => refreshLobby(onPlay), 5000);
  byId('room-share').addEventListener('click', async () => {
    if (!room) return;
    try { await navigator.clipboard.writeText(room.state.code); byId('room-status').textContent = 'Código copiado: ' + room.state.code; }
    catch { const range=document.createRange();range.selectNodeContents(byId('room-invite-code'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);byId('room-status').textContent='Selecione e copie o código acima.'; }
  });
  byId('room-start').addEventListener('click', async () => {
    if (!room || navigating || !room.state.isHost || !room.state.canStart) return;
    if (!hasKey()) { byId('room-status').textContent = 'Confirme sua chave Groq na tela inicial.'; return; }
    navigating = true;
    try {
      room.state = await roomRequest(room.server, `/rooms/${room.state.code}/start`, {});
      rememberRoom(room.state, roomProfile);
      onPlay(roomProfile, room);
    } catch(error) { byId('room-status').textContent = error.message; }
    finally { navigating = false; }
  });
}
