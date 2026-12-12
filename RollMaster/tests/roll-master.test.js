import test from 'node:test';
import assert from 'node:assert/strict';
import { characterSheet, classAbilities, classes, cost, readSlots } from '../src/characters.js';
import { checkFor, roll } from '../src/rules.js';
import { adjudicate, narrateRoll } from '../src/groq.js';

const verdict = {
  events: [{ kind: 'npc', speaker: 'Nara', recipient: 'Lia', action: 'Tira um pedaço de pão do bolso.', line: 'Agora que você perguntou, estou sim.' }],
  scene: 'Nara tem pão e a lanterna segue apagada.',
};
const response = payload => async () => ({
  ok: true,
  json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }),
});

test('questions are sent verbatim to Groq and return the Groq narration', async () => {
  const context = { mode: 'fala', intent: 'Nara, você está com fome?', scene: 'Posto da ponte' };
  const answer = await adjudicate('mock', context, (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(options.body);
    assert.equal(body.model, 'openai/gpt-oss-120b');
    assert.deepEqual(JSON.parse(body.messages[1].content), context);
    return response({ check: null, resolution: verdict })();
  });
  assert.deepEqual(answer.resolution, verdict);
});

test('the game calculates the roll and sends its exact result back for narration', async () => {
  const proposal = { skill: 'agilidade', dc: 14, stakes: 'Acender a lanterna entre rajadas.', difficulties: ['As rajadas apagam o pavio.'] };
  const answer = await adjudicate('mock', {}, response({ check: proposal, resolution: null }));
  const result = roll(checkFor(characterSheet({ name: 'Lia', classId: 'ladrao', gender: 'mulher', age: 'adulto' }), answer.check), () => 0.45);
  assert.equal(result.total, 14);
  assert.equal(result.success, true);
  assert.throws(() => checkFor(characterSheet({ name: 'Lia', classId: 'ladrao', gender: 'mulher', age: 'adulto' }), { ...proposal, dc: -1 }));
  await narrateRoll('mock', { result }, (url, options) => {
    assert.deepEqual(JSON.parse(JSON.parse(options.body).messages[1].content).result, result);
    return response(verdict)();
  });
});

test('API errors and malformed narratives surface instead of filling the scene', async () => {
  await assert.rejects(adjudicate('mock', {}, async () => ({ ok: false, status: 401 })), /recusou a chave/);
  await assert.rejects(narrateRoll('mock', {}, response({ narration: '' })), /incompleta/);
});

test('the game drops player dialogue and exact echoes from Groq', async () => {
  const intent = 'Tá com fome, Nara?';
  const reply = await adjudicate('mock', { actor: 'Lia', intent }, response({
    check: null,
    resolution: {
      ...verdict,
      events: [
        { kind: 'narrador', speaker: '', recipient: '', action: '“Tá com fome, Nara?”', line: '' },
        { kind: 'npc', speaker: 'Lia (jogadora)', recipient: '', action: '', line: intent },
        { kind: 'npc', speaker: 'Nara', recipient: 'Lia', action: '', line: intent },
        ...verdict.events,
      ],
    },
  }));
  assert.deepEqual(reply.resolution, verdict);
});

test('the consequences retain the order returned by the game master', async () => {
  const ordered = {
    ...verdict,
    events: [
      { kind: 'narrador', speaker: '', recipient: '', action: 'A pedra cai no rio.', line: '' },
      { kind: 'npc', speaker: 'Nara', recipient: 'Lia', action: 'Olha para as ondas.', line: 'Que barulho foi esse?' },
    ],
  };
  assert.deepEqual(await narrateRoll('mock', {}, response(ordered)), ordered);
});

test('saved paladin profiles become the novice support class without losing their identity', () => {
  const saved = { name: 'Seren', gender: 'mulher', classId: 'paladino' };
  const slots = readSlots({ getItem: () => JSON.stringify([saved]) });
  assert.equal(slots.length, 4);
  assert.deepEqual(slots[0], { ...saved, classId: 'novico' });
  assert.equal(Object.hasOwn(classes, 'paladino'), false);
  const sheet = characterSheet(saved);
  assert.equal(sheet.className, 'Noviça');
  assert.equal(sheet.resource, 'Mana');
  assert.deepEqual(classAbilities(sheet).map(({name}) => name), ['Cura', 'Bênção']);
  assert.equal(cost, 2);
});

test('Mhoried starts at the fair and protects later campaign routes', async () => {
  const { opening, startScene, scenes, availableScenes, campaignContext, fairAftermath, fairProgress } = await import('../src/mhoried.js');
  const visited = new Set(['prologo', startScene]);
  assert.match(opening.title, /St\. Phanourios/);
  assert.ok(!campaignContext(startScene, visited).cast.some(npc => /Pellos/.test(npc.name)));
  assert.deepEqual(availableScenes(startScene, visited), []);
  assert.deepEqual(fairProgress(startScene, 4, { success: false }, 4), { remaining: 4, resolved: false });
  assert.deepEqual(fairProgress(startScene, 4, { success: true }, 1), { remaining: 3, resolved: false });
  assert.deepEqual(fairProgress(startScene, 1, { success: true }, 2), { remaining: 0, resolved: true });
  visited.add(fairAftermath);
  assert.ok(availableScenes(fairAftermath, visited).includes('castelo_mhoried'));
  assert.ok(!availableScenes(startScene, visited).includes('torre_limm'));
  assert.ok(!availableScenes('choupana_mutter', visited).includes('gloamreach'));
  visited.add('kobold_town');
  assert.ok(availableScenes('choupana_mutter', visited).includes('gloamreach'));
  assert.equal(Object.keys(scenes).length, 25);
});

test('Mhoried keeps canonical NPC knowledge and continuity separate across visits', async () => {
  const { campaignContext, mergeNpcContinuity, startScene } = await import('../src/mhoried.js');
  const visited = new Set(['prologo', startScene]);
  const memory = mergeNpcContinuity({}, [
    { id: 'npc_gregoras_pellos', state: 'Prometeu apresentar o grupo à Duquesa.' },
    { id: 'inventado', state: 'Não deve ser registrado.' },
  ]);
  const context = campaignContext(startScene, visited, memory);
  assert.match(context.current.direction, /Hobbleboot Sam/);
  const gregoras = campaignContext('conversa_gregoras_feira', visited, memory, 0).cast.find(npc => npc.id === 'npc_gregoras_pellos');
  assert.match(gregoras.continuity, /apresentar o grupo/);
  assert.ok(gregoras.knowledge && gregoras.voice && gregoras.direction);
  assert.equal(Object.hasOwn(memory, 'inventado'), false);
  assert.equal(mergeNpcContinuity(memory, []).npc_gregoras_pellos, gregoras.continuity);
});

test('combat applies damage to the right participant and caps it at remaining life', async () => {
  const { combatResult } = await import('../src/combat.js');
  const { fairFormation } = await import('../src/mhoried.js');
  const opponent = fairFormation[0];
  const roster = new Map([[opponent.name, { life: 3, maximum: 8 }]]);
  const hit = combatResult(opponent, { success: true }, 12, 12, roster);
  assert.equal(hit.damage, 3);
  assert.equal(hit.enemyLife, 0);
  assert.equal(hit.playerLife, 12);
  const incoming = { ...opponent, incoming: true };
  assert.equal(combatResult(incoming, { success: true }, 12, 12, roster).damage, 0);
  const failedDodge = combatResult(incoming, { success: false }, 2, 12, roster);
  assert.equal(failedDodge.playerLife, 0);
  assert.equal(failedDodge.enemyLife, 3);
});

test('initiative rolls for both sides, rotates, and skips incapacitated participants', async () => {
  const { startInitiative, advanceInitiative, activeTurn } = await import('../src/initiative.js');
  const profile = { name: 'Brutus', classId: 'barbaro', gender: 'homem' };
  const dice = [0, .95, .5, .4, .1];
  let state = startInitiative([profile], () => dice.shift());
  assert.equal(activeTurn(state).name, 'Espantalho do tablado');
  const alive = entry => entry.name !== 'Espantalho das maçãs';
  const played = [];
  while (state.round === 1) {
    played.push(activeTurn(state).name);
    state = advanceInitiative(state, alive);
  }
  assert.equal(played.length, 4);
  assert.ok(played.includes('Brutus'));
  assert.equal(advanceInitiative(state, entry => entry.kind === 'player'), null);
});

test('surprise applies situational initiative bonuses and perception uses investigation', async () => {
  const { encounterProposal, startInitiative, activeTurn } = await import('../src/initiative.js');
  const profile = { name: 'Brutus', classId: 'barbaro', gender: 'homem' };
  const proposal = encounterProposal({enemies:[{name:'Fera',bonus:4,reason:'Emboscada'}],players:[{name:'Brutus',bonus:-3,reason:'Surpresa'}]}, [profile]);
  const state = startInitiative([profile], () => .5, proposal);
  assert.equal(activeTurn(state).name, 'Fera');
  assert.equal(state.order[1].bonus, 0);
  assert.equal(checkFor(characterSheet(profile), {skill:'percepcao',dc:10,stakes:'Observar',difficulties:['Escuridão']}).bonus, 1);
});

test('Groq quota errors retry once with the alternate model and retain the exact context', async () => {
  const models = [];
  const context = { actor: 'Brutus', intent: 'Ataco o mais próximo.' };
  const answer = await adjudicate('mock', context, async (_, options) => {
    const payload = JSON.parse(options.body);
    models.push(payload.model);
    assert.deepEqual(JSON.parse(payload.messages[1].content), context);
    return models.length === 1 ? { ok: false, status: 429 } : response({check:null,resolution:verdict})();
  });
  assert.deepEqual(models, ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
  assert.deepEqual(answer.resolution, verdict);
});

test('fair scales to solo and scene atmosphere does not reveal hidden occupants', async () => {
  const { fairFormationFor, fairReveal, fairSetting, fairWarning, sceneAtmosphere } = await import('../src/mhoried.js');
  assert.equal(fairFormationFor(1).length,2);
  assert.equal(fairFormationFor(3).length,4);
  assert.match(fairSetting,/pilares/);
  assert.match(fairWarning,/gritos/);
  assert.doesNotMatch(fairWarning,/espantalho/i);
  assert.doesNotMatch(fairReveal(fairFormationFor(1)), /outras duas figuras/);
  assert.doesNotMatch(sceneAtmosphere('acampamento_elfico'), /Kalos|Valmorien|Ysoria/);
  assert.doesNotMatch(sceneAtmosphere('encruzilhada'), /javali/);
});

test('character attributes show actual base, class bonus and total, with ability modifiers', async () => {
  const sheet=characterSheet({name:'Brutus',classId:'barbaro',gender:'homem'});
  assert.equal(sheet.attributes.forca.base+sheet.attributes.forca.bonus,sheet.attributes.forca.total);
  assert.equal(sheet.attributes.forca.modifier,sheet.modifiers.forca);
  const check=checkFor(sheet,{skill:'forca',dc:12,stakes:'Golpe',difficulties:['Terreno'],powerModifier:2},{name:'Arranque feroz'},2);
  assert.equal(check.bonus,sheet.modifiers.forca+4);
});

test('combined blows and counterattacks calculate damage on the correct side', async () => {
  const {combatResult}=await import('../src/combat.js');
  const roster=new Map();
  const combined=combatResult({name:'Espantalho',incoming:false,supporters:['Leroy']},{success:true},20,20,roster);
  assert.equal(combined.enemyLife,2);
  const counter=combatResult({name:'Espantalho',incoming:true,counter:true,supporters:[]},{success:true},20,20,roster);
  assert.equal(counter.playerLife,20);
  assert.equal(counter.enemyLife,4);
  assert.equal(counter.counterHit,true);
  const failed=combatResult({name:'Espantalho',incoming:true,counter:true,supporters:['Outro']},{success:false},20,20,roster);
  assert.equal(failed.playerLife,15);
});

test('saved rooms retain character, room code and reading checkpoint across refreshes', async () => {
  const {rememberRoom,savedRoom,savedRooms}=await import('../src/saved-rooms.js');
  const data=new Map();
  const storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
  const profile={name:'Leroy',classId:'arqueiro',gender:'homem'};
  rememberRoom({code:'12345',started:true,revision:4,readRevision:3,turns:[{sceneId:'castelo_mhoried'}]},profile,{seenRevision:4},storage);
  rememberRoom({code:'12345',started:true,revision:5,readRevision:3,turns:[{sceneId:'blackwoods_entrada'}]},profile,{},storage);
  const record=savedRoom('12345',storage);
  assert.equal(record.seenRevision,4);
  assert.equal(record.revision,5);
  assert.equal(record.opened,true);
  assert.equal(record.sceneId,'blackwoods_entrada');
  assert.deepEqual(record.profile,profile);
  assert.equal(savedRooms(storage).length,1);
});

test('canonical relationships are directional, persist reasons and are not assigned to another player', async () => {
  const {newCanon,applyCanon,visibleRelations}=await import('../src/canon.js');
  const party=[{name:'Brutus'},{name:'Leroy'}];
  let memory=applyCanon(newCanon(),{id:1,actor:'Brutus',relations:[
    {from:'Gregoras',to:'Brutus',trustDelta:-20,affinityDelta:-10,bond:'Desconfiança',reason:'Insulto',knownTo:['Brutus']},
    {from:'Leroy',to:'Gregoras',trustDelta:30,reason:'Não declarado',knownTo:['Brutus']},
  ],facts:[{key:'ofensa',detail:'Brutus insultou Gregoras',entities:['Brutus','Gregoras'],knownTo:['Brutus']}]},party);
  assert.equal(memory.relations['npc_gregoras_pellos→player:brutus'].trust,-20);
  assert.equal(memory.relations['player:leroy→npc_gregoras_pellos'],undefined);
  assert.equal(memory.relations['player:brutus→npc_gregoras_pellos'],undefined);
  assert.equal(visibleRelations(memory,party[1],party).length,0);
  memory=applyCanon(memory,{id:2,actor:'Brutus',relations:[{from:'npc_gregoras_pellos',to:'Brutus',trustDelta:8,affinityDelta:4,bond:'',reason:'Desculpas',knownTo:['Brutus']}]},party);
  assert.equal(memory.relations['npc_gregoras_pellos→player:brutus'].trust,-12);
  assert.equal(memory.facts.ofensa.detail,'Brutus insultou Gregoras');
  assert.equal(visibleRelations(memory,party[0],party).length,1);
});

test('canonical recall includes old relevant events outside the last four turns', async () => {
  const {newCanon,canonicalRecall}=await import('../src/canon.js');
  const history=Array.from({length:12},(_,i)=>({id:i+1,actor:'Brutus',intent:i===0?'Prometo devolver a espada de Gregoras':'Ando pela floresta',events:[],sceneId:'mhoried_market'}));
  const recalled=canonicalRecall(newCanon(),history,{actor:'Brutus',recipient:'Gregoras',intent:'Devolvo a espada',cast:[]});
  assert.equal(recalled.recordedTurns,12);
  assert.ok(recalled.recalledEvents.some(e=>e.id===1));
  assert.equal(recalled.chronology.length,12);
});

test('Groq retries a short quota reset and keeps the requested action', async () => {
  const calls=[];
  const context={actor:'Brutus',intent:'Abro a porta.'};
  const answer=await adjudicate('mock',context,async(_,options)=>{
    const body=JSON.parse(options.body);
    calls.push(body.model);
    assert.deepEqual(JSON.parse(body.messages[1].content),context);
    if(calls.length<3)return {ok:false,status:429,headers:{get:()=>'.001'}};
    return response({check:null,resolution:verdict})();
  });
  assert.equal(calls.length,3);
  assert.deepEqual(answer.resolution,verdict);
});

test('five adapted NPC portraits resolve by canonical ID and names', async () => {
  const {portraitFor,campaignContext}=await import('../src/mhoried.js');
  for(const [id,name] of [['npc_catherine_laskaris','Catherine'],['npc_hobbleboot_sam','Sam'],['npc_finn_willowheel','Finn'],['npc_bishop_methodios','Methodios'],['npc_aelar_eisenli','Aelar']]){
    assert.match(portraitFor(id),/assets\/npcs\/.*\.webp$/);
    assert.equal(portraitFor(name),portraitFor(id));
  }
  const current=campaignContext('castelo_mhoried',new Set(['prologo','mhoried_market']),{},0);
  assert.match(current.cast.find(n=>n.id==='npc_catherine_laskaris').direction,/culpa privada/);
});

test('five NPCs have separate full body assets and canonical heights', async () => {
  const {fullBodyFor,portraitFor,npcHeightFor}=await import('../src/mhoried.js');
  const {existsSync}=await import('node:fs');
  for(const [name,height] of [['Catherine',168],['Sam',171],['Finn',162],['Methodios',180],['Aelar',177]]){
    const portrait=portraitFor(name);
    const full=fullBodyFor(name);
    assert.notEqual(portrait,full);
    assert.match(full,/full-body\/.*\.webp$/);
    assert.equal(npcHeightFor(name),height);
    assert.ok(existsSync(new URL(full)));
    assert.ok(existsSync(new URL(portrait)));
  }
});

test('physical sprite scale excludes transparent padding and respects Finn and Brutus height ratio', async () => {
  const {commonScale,spriteLayout}=await import('../art-direction/scale.js');
  const figures=[{key:'barbaro-homem',heightCm:200,availableWidth:95},{key:'npc_finn_willowheel',heightCm:162,availableWidth:95}];
  const scale=commonScale(figures,220);
  const brutus=spriteLayout(figures[0].key,200,scale);
  const finn=spriteLayout(figures[1].key,162,scale,true);
  assert.equal(Math.round(finn.visibleHeight/brutus.visibleHeight*100),81);
  assert.equal(Math.round(brutus.visibleHeight),Math.round(200*scale));
  assert.ok(brutus.width>0&&finn.width>0);
});

test('multiplayer lobby requires two online members and closed campaigns cannot be rejoined', async () => {
  const {createRoomClient}=await import('../src/rooms.js');
  let state, version=0;
  const fetcher=async(url,options)=>{
    if(options.method==='PATCH'){
      state=JSON.parse(JSON.parse(options.body).fields.rollMasterState.stringValue);
      version++;
    }
    return {ok:true,json:async()=>({fields:{rollMasterState:{stringValue:JSON.stringify(state)}},updateTime:String(version)})};
  };
  const host=createRoomClient('host',fetcher), guest=createRoomClient('guest',fetcher);
  const profile={name:'Brutus',classId:'barbaro',gender:'homem'};
  const room=await host('firebase','/rooms',{profile});
  const path='/rooms/'+room.code;
  assert.match(room.code,/^\d{5}$/);
  assert.equal(room.canStart,false);
  await assert.rejects(host('firebase',path+'/start',{}),e=>e.roomStatus===409);
  await guest('firebase',path+'/join',{profile:{name:'Leroy',classId:'arqueiro',gender:'homem'}});
  assert.equal((await host('firebase',path)).canStart,true);
  await assert.rejects(guest('firebase',path+'/delete',{}),e=>e.roomStatus===403);
  state.players[1].lastSeen=Date.now()-20000;
  await assert.rejects(host('firebase',path+'/start',{}),e=>e.roomStatus===409);
  await guest('firebase',path+'/presence',{});
  assert.equal((await host('firebase',path+'/start',{})).started,true);
  assert.deepEqual(await host('firebase',path+'/delete',{}),{code:room.code,deleted:true});
  await assert.rejects(guest('firebase',path+'/presence',{}),e=>e.roomStatus===410);
  await assert.rejects(guest('firebase',path+'/join',{profile}),e=>e.roomStatus===410);
});
test('removing a saved campaign leaves the other saved rooms intact',async()=>{
  const {rememberRoom,forgetRoom,savedRooms}=await import('../src/saved-rooms.js');
  const data=new Map(), storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const profile={name:'Brutus',classId:'barbaro',gender:'homem'};
  rememberRoom({code:'12345'},profile,{},storage);
  rememberRoom({code:'54321'},profile,{},storage);
  assert.equal(forgetRoom('12345',storage),true);
  assert.deepEqual(savedRooms(storage).map(r=>r.code),['54321']);
});

test('Groq 400 receives a compact alternate-model retry and preserves the turn and roll',async()=>{
  const {compactContext}=await import('../src/groq.js');
  const context={actor:'Leroy',intent:'Turno autônomo de Espantalho das tendas',revision:0,
    masterTurn:{kind:'enemy',name:'Espantalho das tendas'},initiative:{round:1,cursor:0,order:[{kind:'enemy',name:'Espantalho das tendas'}]},
    result:{die:17,total:20,success:true},scene:'feira '.repeat(200),
    campaign:{title:'Mhoried',setting:'história '.repeat(1500),themes:'tema '.repeat(800),current:{id:'mhoried_market',intro:'feira '.repeat(500)},fairEncounter:{remaining:4,formation:[{name:'Espantalho das tendas'}]},routes:[{id:'later',title:'Castelo',arrivalNotes:'posterior '.repeat(300)}],cast:[]},
    canonical:{opening:'feira '.repeat(200),facts:[{key:'debt',detail:'Dívida com Finn'}],relations:[],chronology:[],recalledEvents:[]}};
  const original=JSON.stringify(context), calls=[];
  const combatVerdict={...verdict,events:[{kind:'narrador',speaker:'',recipient:'',action:'O espantalho avança entre as barracas, arrastando a lâmina sobre as pedras. O ruído ecoa pela feira, enquanto os mercadores se afastam do corredor estreito.',line:''}]};
  const answer=await adjudicate('mock',context,async(_,options)=>{
    const payload=JSON.parse(options.body), sent=JSON.parse(payload.messages[1].content);
    calls.push({model:payload.model,size:payload.messages[1].content.length});
    assert.equal(sent.intent,context.intent);
    assert.deepEqual(sent.result,context.result);
    assert.deepEqual(sent.initiative,context.initiative);
    assert.deepEqual(sent.campaign.fairEncounter,context.campaign.fairEncounter);
    assert.deepEqual(sent.canonical.facts,context.canonical.facts);
    return calls.length===1?{ok:false,status:400,json:async()=>({error:{code:'json_validate_failed',message:'invalid structured output'}})}:response({check:null,resolution:combatVerdict})();
  });
  assert.equal(calls.length,2);
  assert.equal(calls[1].model,'openai/gpt-oss-20b');
  assert.ok(calls[0].size<original.length/2);
  assert.equal(JSON.stringify(context),original);
  assert.deepEqual(answer.resolution,combatVerdict);
  assert.ok(JSON.stringify(compactContext(context,true)).length<=6000);
});
test('Groq final failure preserves API detail without exposing the key',async()=>{
  await assert.rejects(adjudicate('gsk_test_secret',{actor:'Leroy'},async()=>({ok:false,status:400,json:async()=>({error:{code:'invalid_request',message:'bad parameter gsk_test_secret'}})})),e=>e.message.includes('invalid_request')&&e.message.includes('bad parameter')&&!e.message.includes('gsk_test_secret'));
});
test('shared master status explains failures and waiting to all players',async()=>{
  const {masterStatus}=await import('../src/rooms.js');
  const state={turnOwner:'Leroy',ai:{done:true,error:'Groq HTTP 400'}};
  assert.match(masterStatus(state,'Brutus').text,/Leroy pode retomar/);
  assert.equal(masterStatus(state,'Leroy').error,true);
  assert.match(masterStatus({turnOwner:'Leroy',ai:{created:1000,context:{actor:'Leroy'}}},'Brutus',2000).text,/interpretando/);
  assert.match(masterStatus({turnOwner:'Leroy',ai:{created:1000}},'Brutus',122000).text,/demorou demais/);
});

test('the two actual schema failures recover using JSON mode and normalized envelope',async()=>{
  const models=[];
  const ctx={actor:'Leroy',intent:'Turno inimigo'};
  const result=await adjudicate('mock',ctx,async(_,options)=>{
    const p=JSON.parse(options.body);models.push(p.response_format.type);
    if(models.length===1)return {ok:false,status:400,json:async()=>({error:{code:'json_validate_failed',message:'expected boolean, but got null'}})};
    return response({check:null,resolution:{...verdict,encounterEnd:null},facts:[{key:'f',detail:'teste'}],nextScene:'',relations:[],nextTurn:null})();
  });
  assert.deepEqual(models,['json_schema','json_object']);
  assert.equal(result.resolution.encounterEnd,undefined);
  assert.equal(result.resolution.facts[0].key,'f');
  assert.deepEqual(result.resolution.events,verdict.events);
  const flat=await adjudicate('mock',ctx,response({...verdict,encounterEnd:null}));
  assert.deepEqual(flat.resolution,verdict);
});
test('shared master request is assigned to the turn owner with key or to the host',async()=>{
  const {createRoomClient}=await import('../src/rooms.js');
  let state,version=0;
  const fetcher=async(url,options)=>{
    if(options.method==='PATCH'){state=JSON.parse(JSON.parse(options.body).fields.rollMasterState.stringValue);version++;}
    return {ok:true,json:async()=>({fields:{rollMasterState:{stringValue:JSON.stringify(state)}},updateTime:String(version)})};
  };
  const host=createRoomClient('host',fetcher),guest=createRoomClient('guest',fetcher);
  const room=await host('firebase','/rooms',{profile:{name:'Brutus',classId:'barbaro',gender:'homem'}});
  const path='/rooms/'+room.code;
  await guest('firebase',path+'/join',{profile:{name:'Leroy',classId:'arqueiro',gender:'homem'}});
  await host('firebase',path+'/start',{});
  state.initialInitiative=null;state.narrativeTurn='Leroy';
  await host('firebase',path+'/ack',{revision:0});await guest('firebase',path+'/ack',{revision:0});
  const context={actor:'Leroy',intent:'Teste'};
  const own=await guest('firebase',path+'/ai-request',{id:'j1',kind:'adjudicate',context,revision:0,useOwnKey:true});
  assert.equal(own.ai.canExecute,true);
  assert.equal((await host('firebase',path)).ai.canExecute,false);
  await assert.rejects(host('firebase',path+'/ai-result',{id:'j1',result:{x:2}}),e=>e.roomStatus===403);
  await guest('firebase',path+'/ai-result',{id:'j1',result:{x:1}});
  assert.deepEqual((await host('firebase',path)).ai.result,{x:1});
  const fallback=await guest('firebase',path+'/ai-request',{id:'j2',kind:'adjudicate',context,revision:0,useOwnKey:false});
  assert.equal(fallback.ai.canExecute,false);
  assert.equal((await host('firebase',path)).ai.canExecute,true);
  await host('firebase',path+'/ai-result',{id:'j2',result:{x:3}});
  assert.deepEqual((await guest('firebase',path)).ai.result,{x:3});
});

test('room 27475 attack check restores named combat target and prevents missing combat scene',async()=>{
  const {combatDecision,requireNarrative,legacyNeutralized}=await import('../src/combat-policy.js');
  const {fairFormation}=await import('../src/mhoried.js');
  const context={actor:'Brutus',mode:'acao',intent:'Tento dar uma ombrada nele!',initiative:{order:[]},campaign:{fairEncounter:{formation:fairFormation}},combatants:[]};
  const checked=combatDecision({check:{skill:'forca',stakes:'Tentar acertar uma ombrada no Espantalho das tendas',combat:null}},context);
  assert.equal(checked.check.combat.name,'Espantalho das tendas');
  assert.equal(checked.check.combat.incoming,false);
  assert.throws(()=>combatDecision({resolution:{events:[]}},context),/exige teste/);
  assert.throws(()=>requireNarrative({events:[{action:'neutralized'}]},context),/etiqueta/);
  assert.deepEqual(legacyNeutralized([{scarecrowsLeft:4},{scarecrowsLeft:3,result:{success:true,stakes:'Ataca Espantalho das tendas'}},{scarecrowsLeft:2,result:{success:true,stakes:'Flecha Espantalho das maçãs'}}],fairFormation),['Espantalho das tendas','Espantalho das maçãs']);
});
test('placeholder narration triggers a new AI request before a turn is committed',async()=>{
  const {narrateRoll}=await import('../src/groq.js');
  let calls=0;
  const context={actor:'Brutus',result:{success:true,combat:{name:'Espantalho',enemyLife:4,damage:4}}};
  const good={...verdict,events:[{kind:'narrador',speaker:'',recipient:'',action:'O ombro do bárbaro bate contra as tábuas e espalha palha pelo chão. A criatura cambaleia para trás, mas recupera o equilíbrio entre os caixotes e ergue a lâmina.',line:''}]};
  const answer=await narrateRoll('mock',context,async()=>response(calls++===0?{...verdict,events:[{kind:'narrador',speaker:'',recipient:'',action:'neutralized',line:''}]}:good)());
  assert.equal(calls,2);
  assert.deepEqual(answer.events,good.events);
});

test('Gengar cannot be his own opponent: canonical target from stakes replaces invalid AI target',async()=>{
  const {combatDecision,validBattleTarget}=await import('../src/combat-policy.js');
  const {fairFormation}=await import('../src/mhoried.js');
  const ctx={actor:'Gengar',party:['Gengar','Leroy'],intent:'Tento lançar a centelha num dos espantalhos mais próximos',mode:'acao',initiative:{order:[]},campaign:{fairEncounter:{formation:fairFormation}}};
  const result=combatDecision({check:{stakes:'Espantalho das maçãs',combat:{name:'Gengar',incoming:false}}},ctx);
  assert.equal(result.check.combat.name,'Espantalho das maçãs');
  assert.equal(result.check.combat.height,177);
  assert.equal(validBattleTarget({name:'Gengar'},[{name:'Gengar'}],fairFormation),false);
  assert.throws(()=>combatDecision({check:{stakes:'Atacar alguém',combat:{name:'Leroy',incoming:false}}},ctx),/Alvo inválido/);
});
test('shared battle roll is visible to guest before narrative and cannot be replaced',async()=>{
  const {createRoomClient}=await import('../src/rooms.js');
  let state,version=0;
  const fetcher=async(url,options)=>{
    if(options.method==='PATCH'){state=JSON.parse(JSON.parse(options.body).fields.rollMasterState.stringValue);version++;}
    return {ok:true,json:async()=>({fields:{rollMasterState:{stringValue:JSON.stringify(state)}},updateTime:String(version)})};
  };
  const host=createRoomClient('host',fetcher),guest=createRoomClient('guest',fetcher);
  const room=await host('firebase','/rooms',{profile:{name:'Gengar',classId:'mago',gender:'homem'}});
  const path='/rooms/'+room.code;
  await guest('firebase',path+'/join',{profile:{name:'Leroy',classId:'arqueiro',gender:'homem'}});
  await host('firebase',path+'/start',{});
  state.initialInitiative=null;state.narrativeTurn='Gengar';
  const battle={id:'r1',actor:'Gengar',context:{requestId:'r1'},result:{die:15,combat:{name:'Espantalho 2'}}};
  await assert.rejects(host('firebase',path+'/battle',{revision:0,battle:{...battle,result:{combat:{name:'Gengar'}}}}),/Alvo de batalha inválido/);
  await host('firebase',path+'/battle',{revision:0,battle});
  assert.deepEqual((await guest('firebase',path)).battle,battle);
  await assert.rejects(host('firebase',path+'/battle',{revision:0,battle:{...battle,id:'r2',context:{requestId:'r2'}}}),/rolagem aguardando/);
  const same=await host('firebase',path+'/battle',{revision:0,battle:{...battle,result:{...battle.result,die:20}}});
  assert.equal(same.battle.result.die,15);
});

test('bestiary species and instance identities are independent of location',async()=>{
  const {fairFormationFor}=await import('../src/mhoried.js');
  const {speciesFor,enemyLabel,fixedEnemyRoster,speciesForScene}=await import('../src/bestiary.js');
  const formation=fairFormationFor(2);
  assert.deepEqual(formation.map(e=>e.name),['Espantalho 1','Espantalho 2','Espantalho 3','Espantalho 4']);
  assert.equal(new Set(formation.map(e=>e.instanceId)).size,4);
  assert.equal(new Set(formation.map(e=>e.speciesId)).size,1);
  assert.equal(speciesFor('Espantalho das maçãs').id,'espantalho_assombrado');
  assert.equal(enemyLabel('Espantalho das maçãs'),'Espantalho 2');
  const legacy=fairFormationFor(2,{order:[{kind:'enemy',name:'Espantalho das maçãs'}]});
  assert.equal(legacy[1].name,'Espantalho das maçãs');
  assert.equal(legacy[1].instanceId,formation[1].instanceId);
  assert.equal(speciesForScene('encruzilhada')[0].id,'javali_ensandecido');
  assert.deepEqual(fixedEnemyRoster([{name:'Javali Ensandecido'},{name:'Javali Ensandecido'},{name:'dragão inventado'}],'encruzilhada').map(e=>e.name),['Javali Ensandecido']);
});

test('a two-meter-wide crab uses the same physical width scale as Brutus height',async()=>{
  const {commonScale,spriteLayout}=await import('../art-direction/scale.js');
  const figures=[{key:'barbaro-homem',heightCm:200,availableWidth:120},{key:'caranguejo_gigante',heightCm:115,availableWidth:120}];
  const scale=commonScale(figures,220);
  const hero=spriteLayout('barbaro-homem',200,scale),crab=spriteLayout('caranguejo_gigante',115,scale);
  assert.ok(Math.abs(crab.visibleWidth-hero.visibleHeight)<.01);
  assert.ok(crab.visibleWidth<=120.001);
});

test('boar shoulder height excludes the shaft protruding above its back',async()=>{
  const {spriteLayout}=await import('../art-direction/scale.js');
  const {spriteMetrics}=await import('../art-direction/metrics.js');
  const m=spriteMetrics.javali_ensandecido;
  const scale=.5;
  const layout=spriteLayout('javali_ensandecido',150,scale);
  assert.ok(Math.abs(layout.height*m.referenceHeightPx/m.height-75)<.01);
});

test('adapted monsters have separate battle sprite and face avatar',async()=>{
  const {monsterFor,monsterArt,monsterPortrait}=await import('../src/bestiary.js');
  const {existsSync}=await import('node:fs');
  for(const id of ['espantalho_assombrado','javali_ensandecido','quay_grabber','caranguejo_gigante']){
    assert.equal(monsterFor(id).adapted,true);
    assert.ok(existsSync(new URL(monsterArt(id))));
    assert.ok(existsSync(new URL(monsterPortrait(id))));
    assert.notEqual(monsterArt(id),monsterPortrait(id));
  }
});
