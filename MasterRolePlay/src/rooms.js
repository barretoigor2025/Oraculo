import {rollContest,confirmContest} from './contests.js?v=20261229-5';
// Transporte cooperativo opcional. O Firestore legado recebe apenas o envelope cifrado.
// O convite é a chave compartilhada: não é autenticação individual.
import {createCharacter,newGame,reduce,activeHero,validSave} from './engine.js?v=20261229-5';
import {shouldNarrate,appendNarration,isGroqUnavailable,groqRetryMessage} from './ai.js?v=20261229-5';
import {usesLiveDirector,rollNextStage,tacticalAction} from './director.js?v=20261229-5';
const base='https://firestore.googleapis.com/v1/projects/oraculo-rpg-dadfe/databases/(default)/documents/rooms/';
const bytesToHex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const hexToBytes=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const randomHex=n=>bytesToHex(crypto.getRandomValues(new Uint8Array(n)));
const enc=new TextEncoder(),dec=new TextDecoder();
export function parseInvite(invite){const m=invite.trim().match(/^MRP-([a-f0-9]{24})-([a-f0-9]{64})$/i);if(!m)throw Error('Convite inválido. Cole o código completo MRP.');return {id:m[1].toLowerCase(),secret:m[2].toLowerCase()};}
async function keyOf(secret){return crypto.subtle.importKey('raw',hexToBytes(secret),'AES-GCM',false,['encrypt','decrypt'])}
async function encrypt(data,secret){const iv=crypto.getRandomValues(new Uint8Array(12));const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(secret),enc.encode(JSON.stringify(data)));return bytesToHex(iv)+':'+bytesToHex(new Uint8Array(bytes))}
async function decrypt(data,secret){const [iv,cipher]=data.split(':');try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:hexToBytes(iv)},await keyOf(secret),hexToBytes(cipher))))}catch{throw Error('Chave inválida ou dados da sala alterados.')}}

// Additional envelope for unresolved intentions. A room invite alone cannot
// decrypt new-room action text or dice; only the declaring device and the
// trusted host's local private keys can open the entry.
const rsa={name:'RSA-OAEP',hash:'SHA-256'};
async function makeRoundKeys(){
 const pair=await crypto.subtle.generateKey({...rsa,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt']);
 return {privateRoundKey:await crypto.subtle.exportKey('jwk',pair.privateKey),publicRoundKey:await crypto.subtle.exportKey('jwk',pair.publicKey)};
}
async function packRound(data){
 if(!data.round||!data.roundKeys)return data;
 const packed={...data,round:{...data.round,entries:{}}};
 for(const [id,entry] of Object.entries(data.round.entries)){
  if(entry.sealed&&!entry.action){packed.round.entries[id]=entry;continue;}
  const recipients=[...new Set([id,data.host])];
  if(recipients.some(p=>!data.roundKeys[p]))throw Error('Chave privada da rodada ausente. Reabra a sala.');
  const secret=randomHex(32),wrapped={};
  for(const player of recipients){
   const pub=await crypto.subtle.importKey('jwk',data.roundKeys[player],rsa,false,['encrypt']);
   wrapped[player]=bytesToHex(new Uint8Array(await crypto.subtle.encrypt({name:'RSA-OAEP'},pub,hexToBytes(secret))));
  }
  packed.round.entries[id]={hero:id,revision:entry.revision,phase:entry.phase,sealed:await encrypt(entry,secret),wrapped};
 }
 return packed;
}
async function unpackRound(data,room){
 if(!data.round||!data.roundKeys)return data;
 for(const [id,entry] of Object.entries(data.round.entries)){
  if(!entry.sealed||!entry.wrapped?.[room.player]||!room.privateRoundKey)continue;
  try{
   const key=await crypto.subtle.importKey('jwk',room.privateRoundKey,rsa,false,['decrypt']);
   const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},key,hexToBytes(entry.wrapped[room.player]));
   const decoded=await decrypt(entry.sealed,bytesToHex(new Uint8Array(raw)));
   if(decoded.hero!==id||decoded.revision!==entry.revision||decoded.phase!==entry.phase)throw Error('Envelope inconsistente.');
   data.round.entries[id]=decoded;
  }catch{throw Error('Não foi possível abrir sua ação privada. Use o navegador original.');}
 }
 return data;
}
export const roomAddress=room=>base+'masterroleplay_'+room.id;
async function req(url,method='GET',body){
 const response=await fetch(url,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error(response.status===404?'Sala não encontrada.':response.status===409||response.status===412?'A sala mudou. Atualize e tente novamente.':'Não foi possível acessar a sala ('+response.status+').');return response.json();
}
export async function sealRoom(data,secret){return {fields:{masterRolePlay:{stringValue:await encrypt(data,secret)}}}}
export async function openRoom(room){
 const doc=await req(roomAddress(room));const payload=doc.fields?.masterRolePlay?.stringValue;if(!payload)throw Error('Sala inválida.');
 const data=await decrypt(payload,room.secret);if(data.schema!==1||!validSave(data.game)||!Array.isArray(data.members))throw Error('Versão da sala incompatível.');
 if(data.started&&(!data.frame||data.frame.revision!==data.game.revision))data.frame={revision:data.game.revision,lines:data.game.log.slice(-1),roll:null,seen:[]};
 return {data:await unpackRound(data,room),updateTime:doc.updateTime};
}
async function write(room,data,updateTime){
 const suffix=updateTime?'?currentDocument.updateTime='+encodeURIComponent(updateTime):'?currentDocument.exists=false';
 return req(roomAddress(room)+suffix,'PATCH',await sealRoom(await packRound(data),room.secret));
}
export async function createRoom(name,classId,appearance='masculine',build=null,masterEnabled=false){
 const room={id:randomHex(12),secret:randomHex(32),player:randomHex(16),...await makeRoundKeys()};
 const hero=createCharacter(name,classId,room.player,appearance,build);const data={schema:1,host:room.player,masterEnabled:!!masterEnabled,started:false,members:[room.player],roundKeys:{[room.player]:room.publicRoundKey},game:newGame(hero)};
 await write(room,data);return {room,data};
}
export const inviteFor=room=>'MRP-'+room.id+'-'+room.secret;
export async function joinRoom(invite,name,classId,savedRoom=null,appearance='masculine',build=null){
 const room={...parseInvite(invite),player:randomHex(16)};
 if(savedRoom?.id===room.id&&savedRoom?.secret===room.secret){room.player=savedRoom.player;room.privateRoundKey=savedRoom.privateRoundKey;room.publicRoundKey=savedRoom.publicRoundKey;}
 const {data,updateTime}=await openRoom(room);
 if(data.members.includes(room.player))return {room,data};
 if(data.started)throw Error('A aventura já iniciou. Use o mesmo navegador para voltar.');
 if(data.members.length>=4)throw Error('Sala cheia (máximo 4).');
 if(data.game.party.some(p=>p.name.toLowerCase()===name.trim().toLowerCase()))throw Error('Nome de personagem já usado nesta sala.');
 if(data.roundKeys){Object.assign(room,await makeRoundKeys());data.roundKeys[room.player]=room.publicRoundKey;}
 data.game=reduce(data.game,{type:'addHero',hero:createCharacter(name,classId,room.player,appearance,build)});data.members.push(room.player);await write(room,data,updateTime);return {room,data};
}
export const everyoneSeen=data=>!data.started||!!data.frame&&!data.sequence&&!data.round&&!data.frame.narrationPending&&data.members.every(id=>data.frame.seen.includes(id));
export const seenCount=data=>data.frame?.seen?.filter(id=>data.members.includes(id)).length||0;
export async function roomAction(room,action,{narrator=null,director=null,liveDirector=false}={}){
 // The barrier uses Firestore update-time CAS; simultaneous confirmations retry
 // against the fresh same frame without overwriting other participants' receipts.
 for(let attempt=0;attempt<5;attempt++){
  try{return await applyRoomAction(room,action,narrator,director,liveDirector);}
  catch(e){if(action.type!=='ack'||!e.message.includes('A sala mudou')||attempt===4)throw e;}
 }
}
async function applyRoomAction(room,action,narrator,director,liveDirector){
 const {data,updateTime}=await openRoom(room);if(!data.members.includes(room.player))throw Error('Participante não reconhecido.');
 if(action.type==='start'){if(data.host!==room.player||data.started)throw Error('Somente o anfitrião inicia.');data.started=true;data.frame={revision:data.game.revision,lines:data.game.log.some(l=>l.intro)?data.game.log.filter(l=>l.intro||l.openingIncident):data.game.log.filter(l=>l.kind==='narrador'||l.kind==='sistema'),roll:null,seen:[]};}
 else if(action.type==='ack'){
  if(!data.started||action.revision!==data.frame?.revision)throw Error('A cena mudou; leia a atualização.');
  if(data.frame.narrationPending)throw Error('Aguarde a narração do mestre.');
  if(data.frame.seen.includes(room.player))return data;
  data.frame.seen.push(room.player);
 }
 else{
  if(!data.started)throw Error('Aguarde o anfitrião.');
  if(activeHero(data.game).id!==room.player)throw Error('Aguarde seu turno.');
  if(!everyoneSeen(data))throw Error('Aguarde todos os jogadores confirmarem a leitura.');
  if(action.revision!==undefined&&action.revision!==data.game.revision)throw Error('A cena mudou; releia antes de jogar.');
  if(action.type==='addHero')throw Error('Entre pela sala de espera.');
  if(liveDirector&&usesLiveDirector(action)){
   if(director){data.game=await director(data.game,action);data.frame=turnFrame(data.game);}
   else {data.frame.narrationPending={action,live:true,until:Date.now()+150000};delete data.frame.narrationFallback;delete data.frame.narrationError;}
   await write(room,data,updateTime);return data;
  }
  const old=data.game.revision;data.game=reduce(data.game,action);
  const lines=data.game.log.filter(l=>l.revision===old+1);
  data.frame={revision:data.game.revision,lines:lines.length?lines:data.game.log.slice(-1),roll:['quest','free','attack'].includes(action.type)?data.game.lastRoll:null,seen:[]};
  if(shouldNarrate(action)&&!tacticalAction(action)){
   if(narrator){try{const text=await narrator(data.game,action,data.frame.lines);const line=appendNarration(data.game,action,data.frame.lines,text);if(line)data.frame.lines.push(line);else data.frame.narrationFallback=true;}catch{data.frame.narrationFallback=true;}}
   else if(data.masterEnabled)data.frame.narrationPending={action,until:Date.now()+32000};
  }
 }
 await write(room,data,updateTime);return data;
}

// A guest without a key can request one narration from the host. A CAS write
// commits exactly one finalized frame; all readers are blocked until it is ready.
function turnFrame(game){
 const lines=game.log.filter(l=>l.revision===game.revision);
 return {revision:game.revision,lines:lines.length?lines:game.log.slice(-1),roll:lines.find(l=>l.kind==='dado')?.roll||null,seen:[]};
}
export async function finalizeNarration(room,revision,narrator=null,{director=null}={}){
 const {data,updateTime}=await openRoom(room);
 const pending=data.frame?.narrationPending;
 if(!pending||data.frame.revision!==revision||!data.members.includes(room.player))return data;
 if(pending.live){
  if(Date.now()<pending.until&&!(data.host===room.player&&director))return data;
  try{
   if(Date.now()>=pending.until||!director)throw Error('O mestre não conseguiu responder a tempo.');
   data.game=await director(data.game,pending.action);data.frame=turnFrame(data.game);
  }catch(e){delete data.frame.narrationPending;data.frame.narrationError={message:String(e.message||'O mestre não respondeu.').slice(0,220),action:pending.action,actor:activeHero(data.game).id};}
  try{await write(room,data,updateTime);return data;}catch(e){if(e.message.includes('A sala mudou'))return (await openRoom(room)).data;throw e;}
 }
 if(Date.now()<pending.until&&!(data.host===room.player&&narrator))return data;
 if(Date.now()<pending.until&&narrator&&data.host===room.player){
  try{const text=await narrator(data.game,pending.action,data.frame.lines);const line=appendNarration(data.game,pending.action,data.frame.lines,text);if(line)data.frame.lines.push(line);else data.frame.narrationFallback=true;}catch{data.frame.narrationFallback=true;}
 }else data.frame.narrationFallback=true;
 delete data.frame.narrationPending;
 try{await write(room,data,updateTime);return data;}catch(e){if(e.message.includes('A sala mudou'))return (await openRoom(room)).data;throw e;}
}


// Shared staged turn. The active player alone confirms dice, and every result
// is persisted with update-time CAS before being revealed; host can supply Groq.
export async function roomSequenceAction(room,command,options={}){
 const {data,updateTime}=await openRoom(room),game=data.game;
 if(!data.started||!data.members.includes(room.player)||activeHero(game).id!==room.player)throw Error('Aguarde seu turno.');
 const seq=data.sequence;
 if(command.type==='begin'){
  if(!everyoneSeen(data)||command.revision!==game.revision)throw Error('Leia a cena antes de agir.');
  delete data.frame.narrationError;
  data.sequence={phase:'planning',hero:room.player,revision:game.revision,action:command.action,retryOwner:!!options.prepare};
  // Persist the intention before calling Groq, including the host's own action.
  await write(room,data,updateTime);
  return options.prepare?roomSequenceAction(room,{type:'retry'},options):data;
 }else{
  if(!seq||seq.revision!==game.revision||seq.hero!==room.player)throw Error('Tentativa não encontrada.');
  if(command.type==='cancel'){
   if(!['ready','planning'].includes(seq.phase)||seq.results?.length)throw Error('Um resultado já lançado não pode ser desfeito.');
   delete data.sequence;
  }else if(command.type==='retry'){
   if(seq.phase!=='planning'||!seq.retryOwner||!options.prepare)throw Error('Aguarde o mestre.');
   if(seq.retryAt>Date.now())return data;
   try{applySequenceResult(data,await options.prepare(game,seq.action,seq.preparedPlan));}
   catch(e){
    if(isGroqUnavailable(e))Object.assign(seq,retryFields(e));
    else{delete data.sequence;data.frame.narrationError={message:e.message,action:seq.action,actor:seq.hero};}
   }
  }else if(command.type==='roll'){rollNextStage(game,seq,options.rng);}
  else if(command.type==='advance'){
   if(!['rolled','complete'].includes(seq.phase))throw Error('Aguarde o resultado do mestre.');
   if(seq.retryAt>Date.now())return data;
   if(options.advance){
    try{applySequenceResult(data,await options.advance(game,seq));}
    catch(e){if(isGroqUnavailable(e))Object.assign(seq,retryFields(e));else throw e;}
   }
   else {seq.requestedPhase=seq.phase;seq.phase='narrating';delete seq.error;delete seq.retryAt;delete seq.retryKind;}
  }else throw Error('Comando de teste inválido.');
 }
 await write(room,data,updateTime);return data;
}
function retryFields(e){return {error:groqRetryMessage(e),retryAt:e.retryAt,retryKind:e.kind,...(e.preparedPlan?{preparedPlan:e.preparedPlan}:{})};}
function applySequenceResult(data,r){
 if(r.game){data.game=r.game;data.frame=turnFrame(r.game);delete data.sequence;}
 else {data.sequence=r.sequence;if(r.error){data.sequence.error=r.retryAt?groqRetryMessage({kind:r.retryKind}):r.error;if(r.retryAt){data.sequence.retryAt=r.retryAt;data.sequence.retryKind=r.retryKind;}}else{delete data.sequence.error;delete data.sequence.retryAt;delete data.sequence.retryKind;}}
}
export async function serviceRoomSequence(room,{prepare,advance}={}){
 const {data,updateTime}=await openRoom(room),seq=data.sequence;
 if(data.host!==room.player||!seq||!['planning','narrating'].includes(seq.phase)||seq.retryAt>Date.now()||seq.phase==='planning'&&seq.retryOwner)return data;
 try{
  if(seq.phase==='planning'&&prepare)applySequenceResult(data,await prepare(data.game,seq.action,seq.preparedPlan));
  else if(seq.phase==='narrating'&&advance){const original={...seq,phase:seq.requestedPhase};delete original.requestedPhase;applySequenceResult(data,await advance(data.game,original));}
  else return data;
 }catch(e){
  if(isGroqUnavailable(e)){Object.assign(seq,retryFields(e));}
  else if(seq.phase==='planning'){delete data.sequence;data.frame.narrationError={message:e.message,action:seq.action,actor:seq.hero};}
  else{seq.phase=seq.requestedPhase;delete seq.requestedPhase;seq.error=e.message;}
 }
 try{await write(room,data,updateTime);return data;}catch(e){if(e.message.includes('A sala mudou'))return (await openRoom(room)).data;throw e;}
}



// Cooperative narrative rounds. New rooms additionally encrypt each pending
// entry for its author and the trusted host; older rooms retain transport
// compatibility and hide other entries in the presentation layer.
export const cooperativeMode=data=>!!(data?.started&&data.members.length>1&&!data.game.combat&&!data.game.ending&&!data.sequence);
export const roundEntry=(data,id)=>data?.round?.entries?.[id]||null;
export const roundStatus=(data,id)=>roundEntry(data,id)?.phase==='submitted'?'submitted':roundEntry(data,id)?'declared':'waiting';
export const roundParticipants=data=>data.game.party.filter(h=>h.hp>0&&data.members.includes(h.id)).map(h=>h.id);
export const canDeclare=(data,id)=>cooperativeMode(data)&&roundParticipants(data).includes(id)&&data.members.every(p=>data.frame?.seen?.includes(p))&&!data.frame?.narrationPending&&!roundEntry(data,id);
export const allSubmitted=data=>!!data.round&&roundParticipants(data).every(id=>roundStatus(data,id)==='submitted');
const forHero=(game,id)=>({...game,turn:game.party.findIndex(h=>h.id===id)});

// Never render the literal intent or someone else's roll in the public scene.
export function visibleRoundLines(lines,viewer){
 return lines.flatMap(l=>{
  if(!l.roundResolved)return [l];
  if(l.privateFor&&l.privateFor!==viewer&&l.alsoFor!==viewer)return [];
  if(l.kind==='dado'&&l.privateFor!==viewer)return [];
  if(l.actor?.kind==='hero'&&l.actor.id!==viewer){
   const copy={...l};delete copy.roll;delete copy.adjudication;delete copy.intent;
   if(l.kind==='acao'){
    copy.kind='narrador';copy.text=copy.body=l.publicOutcome||'Uma ação altera a situação.';delete copy.resultText;
   }
   return [copy];
  }
  return [l];
 });
}
export async function roomRoundAction(room,command,{rng=Math.random}={}){
 for(let attempt=0;attempt<6;attempt++){
  try{
   const {data,updateTime}=await openRoom(room),game=data.game,actor=forHero(game,room.player);
   if(!cooperativeMode(data)||!roundParticipants(data).includes(room.player))throw Error('Rodada narrativa indisponível.');
   if(data.roundKeys&&!room.privateRoundKey)throw Error('Use o navegador original para recuperar suas ações privadas.');
   if(command.type==='begin'||command.type==='pass'){
    if(command.revision!==game.revision||!canDeclare(data,room.player))throw Error('Leia a cena ou aguarde a próxima rodada.');
    if(command.type==='begin'&&(!['free','speak'].includes(command.action?.type)||typeof command.action.text!=='string'||!command.action.text.trim()||command.action.text.length>500))throw Error('Intenção inválida.');
    data.round??={revision:game.revision,entries:{}};
    data.round.entries[room.player]=command.type==='pass'?{hero:room.player,revision:game.revision,action:{type:'pass'},phase:'submitted',results:[],plan:{mode:'automatic',steps:[]}}:{hero:room.player,revision:game.revision,action:command.action,phase:'planning',retryOwner:false};
   }else{
    const seq=roundEntry(data,room.player);
    if(!seq||seq.revision!==game.revision)throw Error('Tentativa não encontrada.');
    if(command.type==='cancel'){
     if(!['planning','ready'].includes(seq.phase)||seq.results?.length)throw Error('Um resultado já lançado não pode ser desfeito.');
     delete data.round.entries[room.player];if(!Object.keys(data.round.entries).length)delete data.round;
    }else if(command.type==='roll'){if(seq.phase==='contest-ready')rollContest(actor,seq,rng);else rollNextStage(actor,seq,rng);}
    else if(command.type==='advance'){
     if(seq.phase==='contest-rolled'){confirmContest(seq);}
     else {if(seq.phase!=='rolled')throw Error('Aguarde o resultado.');
     const {submitRoundStage}=await import('./director.js?v=20261229-5');
     data.round.entries[room.player]=submitRoundStage(actor,seq).sequence;}
    }else if(command.type==='retry'){
     if(seq.phase!=='planning')throw Error('Aguarde a rodada.');
     delete seq.retryAt;delete seq.error;
    }else throw Error('Comando de rodada inválido.');
   }
   await write(room,data,updateTime);return data;
  }catch(e){if(!e.message.includes('A sala mudou')||attempt===5)throw e;}
 }
}
export async function serviceCooperativeRound(room,{prepareRound,planConflicts,resolveRound}={}){
 const {data,updateTime}=await openRoom(room);
 if(!data.round||!cooperativeMode(data))return data;
 const host=data.host===room.player;
 const entry=Object.values(data.round.entries).find(e=>e.action&&e.phase==='planning'&&(!e.retryAt||e.retryAt<=Date.now())&&(host||e.hero===room.player));
 if(entry&&prepareRound){
  try{
   const r=await prepareRound(forHero(data.game,entry.hero),entry.action,entry.preparedPlan);
   data.round.entries[entry.hero]=r.sequence;
  }catch(e){
   if(isGroqUnavailable(e))Object.assign(entry,retryFields(e));
   else {entry.error='O mestre não conseguiu avaliar a tentativa. Tente novamente.';entry.retryAt=Date.now()+5000;}
  }
 }else if(host&&allSubmitted(data)&&Object.values(data.round.entries).every(e=>e.action)&&resolveRound&&!(data.round.retryAt>Date.now())){
  try{
   if(!data.round.conflictPlanned&&planConflicts){
    data.round.entries=await planConflicts(data.game,data.round.entries);
    data.round.conflictPlanned=true;delete data.round.error;delete data.round.retryAt;
    // Save all private test requests BEFORE any narration or state changes.
    // A later poll resolves only after each affected player confirms.
   }else{
   const game=await resolveRound(data.game,data.round.entries);
   const revision=data.round.revision;
   data.game=game;data.frame={revision:game.revision,lines:game.log.filter(l=>l.revision>revision),roll:null,seen:[]};
   delete data.round;}
  }catch(e){
   data.round.retryAt=isGroqUnavailable(e)?e.retryAt:Date.now()+5000;
   data.round.error='O mestre está retomando a resolução. As ações e dados continuam guardados.';
  }
 }else return data;
 try{await write(room,data,updateTime);return data;}catch(e){if(e.message.includes('A sala mudou'))return (await openRoom(room)).data;throw e;}
}

// Separate live voice queue: never updates game revision, private intentions,
// or the mestre's action documents. The invitation key encrypts the payload.
export const VOICE_MAX_BYTES=40000, VOICE_MAX_MS=5000, VOICE_MAX_CLIPS=8, VOICE_TTL_MS=120000;
export const voiceAddress=room=>base+'masterroleplay_voice_'+room.id;
const voiceMime=m=>typeof m==='string'&&/^audio\/(?:webm|ogg|mp4|aac|mpeg|wav)(?:;\s*codecs=[a-zA-Z0-9.,_-]+)?$/i.test(m);
export function validateVoiceClip(clip){
 if(!clip||!voiceMime(clip.mime)||!Number.isFinite(clip.duration)||clip.duration<100||clip.duration>VOICE_MAX_MS+250||typeof clip.data!=='string'||clip.data.length>Math.ceil(VOICE_MAX_BYTES/3)*4||!/^[a-zA-Z0-9+/]+={0,2}$/.test(clip.data))throw Error('Áudio inválido. Grave uma mensagem de até 5 segundos.');
 try{if(atob(clip.data).length>VOICE_MAX_BYTES)throw Error('too large');}catch{throw Error('Áudio inválido ou muito grande.');}
 return {mime:clip.mime,duration:Math.min(VOICE_MAX_MS,Math.round(clip.duration)),data:clip.data};
}
export async function readRoomVoice(room){
 let doc;
 try{doc=await req(voiceAddress(room));}catch(e){if(e.message==='Sala não encontrada.')return {data:{schema:1,next:1,clips:[]},updateTime:null};throw e;}
 const payload=doc.fields?.masterRolePlay?.stringValue;
 if(!payload)throw Error('Fila de voz inválida.');
 const data=await decrypt(payload,room.secret);
 if(data.schema!==1||!Number.isSafeInteger(data.next)||data.next<1||!Array.isArray(data.clips)||data.clips.length>VOICE_MAX_CLIPS)throw Error('Fila de voz inválida.');
 return {data,updateTime:doc.updateTime};
}
export async function sendRoomVoice(room,clip,{id=randomHex(16),now=()=>Date.now()}={}){
 const audio=validateVoiceClip(clip);
 if(!/^[a-f0-9]{32}$/i.test(id))throw Error('Identificador de áudio inválido.');
 for(let attempt=0;attempt<6;attempt++){
  const {data,updateTime}=await readRoomVoice(room);
  const duplicate=data.clips.find(c=>c.id===id);if(duplicate)return duplicate;
  const time=now(),message={...audio,id,author:room.player,seq:data.next,at:time};
  const next={schema:1,next:data.next+1,clips:[...data.clips.filter(c=>Number.isFinite(c.at)&&c.at>=time-VOICE_TTL_MS),message].slice(-VOICE_MAX_CLIPS)};
  try{
   const suffix=updateTime?'?currentDocument.updateTime='+encodeURIComponent(updateTime):'?currentDocument.exists=false';
   await req(voiceAddress(room)+suffix,'PATCH',await sealRoom(next,room.secret));return message;
  }catch(e){if(!e.message.includes('A sala mudou')||attempt===5)throw e;}
 }
 throw Error('Não foi possível enviar o áudio.');
}
export function newVoiceMessages(data,after,player,members,now=Date.now()){
 if(!Number.isSafeInteger(after)||!Array.isArray(data?.clips))return [];
 return data.clips.filter(c=>Number.isSafeInteger(c.seq)&&c.seq>after&&c.author!==player&&members.includes(c.author)&&Number.isFinite(c.at)&&c.at>=now-VOICE_TTL_MS).sort((a,b)=>a.seq-b.seq).flatMap(c=>{
  try{return [{...validateVoiceClip(c),id:c.id,author:c.author,seq:c.seq,at:c.at}];}catch{return [];}
 });
}
