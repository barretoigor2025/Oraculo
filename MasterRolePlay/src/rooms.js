// Transporte cooperativo opcional. O Firestore legado recebe apenas o envelope cifrado.
// O convite é a chave compartilhada: não é autenticação individual.
import {createCharacter,newGame,reduce,activeHero,validSave} from './engine.js';
const base='https://firestore.googleapis.com/v1/projects/oraculo-rpg-dadfe/databases/(default)/documents/rooms/';
const bytesToHex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const hexToBytes=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const randomHex=n=>bytesToHex(crypto.getRandomValues(new Uint8Array(n)));
const enc=new TextEncoder(),dec=new TextDecoder();
export function parseInvite(invite){const m=invite.trim().match(/^MRP-([a-f0-9]{24})-([a-f0-9]{64})$/i);if(!m)throw Error('Convite inválido. Cole o código completo MRP.');return {id:m[1].toLowerCase(),secret:m[2].toLowerCase()};}
async function keyOf(secret){return crypto.subtle.importKey('raw',hexToBytes(secret),'AES-GCM',false,['encrypt','decrypt'])}
async function encrypt(data,secret){const iv=crypto.getRandomValues(new Uint8Array(12));const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(secret),enc.encode(JSON.stringify(data)));return bytesToHex(iv)+':'+bytesToHex(new Uint8Array(bytes))}
async function decrypt(data,secret){const [iv,cipher]=data.split(':');try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:hexToBytes(iv)},await keyOf(secret),hexToBytes(cipher))))}catch{throw Error('Chave inválida ou dados da sala alterados.')}}
export const roomAddress=room=>base+'masterroleplay_'+room.id;
async function req(url,method='GET',body){
 const response=await fetch(url,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error(response.status===404?'Sala não encontrada.':response.status===409||response.status===412?'A sala mudou. Atualize e tente novamente.':'Não foi possível acessar a sala ('+response.status+').');return response.json();
}
export async function sealRoom(data,secret){return {fields:{masterRolePlay:{stringValue:await encrypt(data,secret)}}}}
export async function openRoom(room){
 const doc=await req(roomAddress(room));const payload=doc.fields?.masterRolePlay?.stringValue;if(!payload)throw Error('Sala inválida.');
 const data=await decrypt(payload,room.secret);if(data.schema!==1||!validSave(data.game)||!Array.isArray(data.members))throw Error('Versão da sala incompatível.');return {data,updateTime:doc.updateTime};
}
async function write(room,data,updateTime){
 const suffix=updateTime?'?currentDocument.updateTime='+encodeURIComponent(updateTime):'?currentDocument.exists=false';
 return req(roomAddress(room)+suffix,'PATCH',await sealRoom(data,room.secret));
}
export async function createRoom(name,classId,appearance='masculine'){
 const room={id:randomHex(12),secret:randomHex(32),player:randomHex(16)};
 const hero=createCharacter(name,classId,room.player,appearance);const data={schema:1,host:room.player,started:false,members:[room.player],game:newGame(hero)};
 await write(room,data);return {room,data};
}
export const inviteFor=room=>'MRP-'+room.id+'-'+room.secret;
export async function joinRoom(invite,name,classId,savedRoom=null,appearance='masculine'){
 const room={...parseInvite(invite),player:randomHex(16)};
 if(savedRoom?.id===room.id&&savedRoom?.secret===room.secret)room.player=savedRoom.player;
 const {data,updateTime}=await openRoom(room);
 if(data.members.includes(room.player))return {room,data};
 if(data.started)throw Error('A aventura já iniciou. Use o mesmo navegador para voltar.');
 if(data.members.length>=4)throw Error('Sala cheia (máximo 4).');
 if(data.game.party.some(p=>p.name.toLowerCase()===name.trim().toLowerCase()))throw Error('Nome de personagem já usado nesta sala.');
 data.game=reduce(data.game,{type:'addHero',hero:createCharacter(name,classId,room.player,appearance)});data.members.push(room.player);await write(room,data,updateTime);return {room,data};
}
export async function roomAction(room,action){
 const {data,updateTime}=await openRoom(room);if(!data.members.includes(room.player))throw Error('Participante não reconhecido.');
 if(action.type==='start'){if(data.host!==room.player||data.started)throw Error('Somente o anfitrião inicia.');data.started=true;}
 else{
  if(!data.started)throw Error('Aguarde o anfitrião.');
  if(activeHero(data.game).id!==room.player)throw Error('Aguarde seu turno.');
  if(action.type==='addHero')throw Error('Entre pela sala de espera.');
  data.game=reduce(data.game,action);
 }
 await write(room,data,updateTime);return data;
}
