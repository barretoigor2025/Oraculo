import {culturalClassName,culturalClassIcon,culturalEquipment,culturalAbilities,culturalTalentTree} from './cultures.js?v=20270103-1';
import {leadKnown,huntKey} from './leads.js?v=20261229-7';
import {nextContest} from './contests.js?v=20270103-1';
import {campaign,questsById} from './campaign.js?v=20270103-2';
import {classes,skills,createCharacter,characterStats,newGame,reduce,activeHero,status,accessible,stage,validSave,battleRollSpec} from './engine.js?v=20270103-1';
import {mapArt,tileStyle} from './art.js';
import {createRoom,joinRoom,openRoom,roomAction,inviteFor,everyoneSeen,seenCount,finalizeNarration,roomSequenceAction,serviceRoomSequence,cooperativeMode,roundEntry,roundStatus,canDeclare,roomRoundAction,serviceCooperativeRound,allSubmitted,visibleRoundLines,readRoomVoice,sendRoomVoice,newVoiceMessages} from './rooms.js?v=20270103-1';
import {archetypes,attributeNames,attributesFor,abilityAvailable,races,classIdsForRace,classAllowedForRace,compatibleClassForRace,ATTRIBUTE_MIN,ATTRIBUTE_MAX,pointsLeft,modifier,recommendedBuild,validBuild,talentTrees,talentPoints,canLearn} from './rules.js?v=20261229-8';
import {spriteSrc,heightFor,displayMetrics,creationScale,battlePortraitSrc,avatarSrc,racialSpriteFiles,racialBattlePortraitFiles,raceArtKey} from './sprites.js?v=20270103-1';
import {testGroq,narrate,isGroqUnavailable,groqRetryMessage} from './ai.js?v=20270103-1';
import {resolveLiveTurn,usesLiveDirector,prepareStagedTurn,advanceStagedTurn,rollNextStage,sequenceMatches,resolveCooperativeRound,planCooperativeConflicts} from './director.js?v=20270103-1';
import {battlePair,paginateParts,graphemes,cardMotion,mirrorCard,sceneEntrance} from './presentation.js?v=20261229-7';
import {describeLine,resolveParticipant,speechTargets,participant,npcPublicName,npcNameRecord,maskNpcNames,legacyUntrustedNarration} from './dialogue.js?v=20261229-7';

import {playerIntent,attemptText,ordinaryOutcome,instrumentAction,instrumentState} from './actions.js?v=20261229-7';
import {skillModifier,skillBonus} from './adjudication.js?v=20261229-7';
import {animateD20,settledD20} from './dice-overlay.js?v=20261222-5';
import {createOpeningMusic} from './opening-music.js?v=20261229-4';
import {createVoiceRecorder,createVoicePlayback,microphoneAvailable} from './voice.js?v=20261229-7';
const root=document.getElementById('app');
const LOCAL='masterroleplay.save.v1',ROOM='masterroleplay.room.v1',KEY='masterroleplay.groqKey',PROFILES='masterroleplay.profiles.v1',SEQUENCE='masterroleplay.sequence.v1';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
// The new default is music ON; subsequent deliberate mute changes are saved.
const MUSIC='masterroleplay.openingMusic.v2';
const openingMusic=createOpeningMusic({enabled:read(MUSIC)!==false,onPreference:v=>save(MUSIC,v)});
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=read(LOCAL);if(!validSave(state))state=null;
else if(state.revision===0&&!state.log.some(l=>l.intro)){const fresh=newGame(state.party[0]);state.log=fresh.log;state.npcNames??={};save(LOCAL,state);}
let profiles=Array.from({length:4},(_,i)=>{const p=read(PROFILES)?.[i];return p&&typeof p.name==='string'&&classes[p.classId]?p:null});
let room=null,remote=null,screen='home',overlay=null,selectedSlot=0,editingSlot=0,selectedClass='guerreiro',selectedAppearance='masculine',profileName='',joinCode='',mode='action',draft='',selectedNPC='',selectedTarget='',pending=null,busy=false,rolling=false,notice='',aiText='',storyOffset=0,polling=false,rollResult=null,frameLines=null,frameRoll=null,storyIndex=0,dialogueCollapsed=false;
let keyDraft=null,typingTimer=null,typingKey='',typingChars=[],typingCount=0,typingNode=null,cardKey='',motionUntil=0,readKeys=new Set(),castEntrance=null;
const current=()=>room?remote?.game:state;
const inRound=()=>!!(room&&cooperativeMode(remote));
const myHero=s=>inRound()?s.party.find(h=>h.id===room.player)||activeHero(s):activeHero(s);
const myTurn=()=>!room||remote?.started&&(inRound()?myHero(remote.game).hp>0:activeHero(remote.game).id===room.player);
let soloSequence=read(SEQUENCE);
const currentSequence=()=>room?(inRound()?(roundEntry(remote,room.player)?.phase==='submitted'?null:roundEntry(remote,room.player)):(remote?.sequence?.hero===room.player?remote.sequence:null)):state&&sequenceMatches(state,soloSequence)?soloSequence:null;
const mine=()=>myTurn()&&!currentSequence()&&(!room||(inRound()?canDeclare(remote,room.player):everyoneSeen(remote)));
const canStructured=()=>mine()&&(!room||!remote.round&&activeHero(remote.game).id===room.player);
const groqKey=()=>{const own=read(KEY);if(typeof own==='string'&&own.trim())return own.trim();try{return (localStorage.getItem('oraculo.groqKey')||'').trim();}catch{return '';}};
const master=()=>{const key=groqKey();return key?(s,a)=>resolveLiveTurn(key,s,a):null;};
const stageOptions=()=>{const key=groqKey();return key?{prepare:(s,a,preparedPlan)=>prepareStagedTurn(key,s,a,{preparedPlan}),advance:(s,seq)=>advanceStagedTurn(key,s,seq),prepareRound:(s,a,preparedPlan)=>prepareStagedTurn(key,s,a,{preparedPlan,defer:true}),planConflicts:(s,entries)=>planCooperativeConflicts(key,s,entries),resolveRound:(s,entries)=>resolveCooperativeRound(key,s,entries)}:{};};
const legacyMaster=()=>{const key=groqKey();return key?(s,a,l)=>narrate(key,s,a,l):null;};
const narratorPending=()=>!!(room&&remote?.frame?.narrationPending);
const act=(label,kind,args='',disabled=false,style='')=>'<button type="button" class="'+style+'" data-action="'+kind+'" '+args+(disabled?' disabled':'')+'>'+label+'</button>';
const img=(kind,id,extra='',label='',appearance,race='humano')=>{const src=['hero','enemy','npc'].includes(kind)?avatarSrc(kind,id,appearance,race):null;return src?'<span role="img" aria-label="'+esc(label||id)+'" class="art '+extra+' sprite-avatar '+(kind==='enemy'?'enemy-avatar':'')+'"><img src="'+src+'" alt="" draggable="false"></span>':kind==='hero'&&race!=='humano'?'<span role="img" aria-label="Arte racial ainda em produção" class="art '+extra+'"></span>':'<span role="img" aria-label="'+esc(label||id)+'" class="art '+extra+'" style=\''+tileStyle(kind,id,appearance)+'\'></span>';};
const sprite=(kind,id,label,appearance,pose='dialogue',extra='',race='humano')=>{const src=spriteSrc(kind,id,appearance,pose,race);return src?'<img class="standee '+extra+'" src="'+src+'" alt="'+esc(label)+'" draggable="false" style="--person-height:'+heightFor(kind,id,race)+';--render-height:'+displayMetrics(kind,id,appearance,race).height+'">':img(kind,id,'standee fallback '+extra,label,appearance,race)};
const meter=(v,max,style)=>'<span class="meter '+style+'"><i style="width:'+Math.max(0,Math.min(100,v/max*100))+'%"></i></span>';
const category={narrador:'Narrador',dado:'Teste',fala:'Diálogo',missao:'Missão',combate:'Combate',sistema:'Sistema',acao:'Ação'};
const countDone=s=>Object.values(s.quests).filter(q=>q.status==='done').length;
// Hide a discovered lead until the actual narrative page that conveys it
// has been read. Future missions are not visible simply because prerequisites
// are mechanically satisfied.
const leadVisible=(s,key)=>{
 if(!leadKnown(s,key))return false;
 const pages=storyPages(s),at=pages.findLastIndex(p=>p.lastEventPage&&p.storyLeads?.includes(key));
 return at<0||storyIndex>at||storyIndex===at&&readPage(s);
};
const questsHere=s=>campaign.quests.filter(q=>q.loc===s.location&&status(s,q)==='available'&&leadVisible(s,q.id));
const profile=()=>profiles[selectedSlot];
let buildDraft=recommendedBuild(selectedClass);
const profileBuild=p=>validBuild(p.classId,p.build)?p.build:recommendedBuild(p.classId);
const className=(id,race='humano')=>culturalClassName(id,race,classes[id]?.name||id);
const classIcon=(id,race='humano')=>culturalClassIcon(id,race,classes[id]?.icon||'');
const classOptions=(race,preferred)=>classIdsForRace(race).map(id=>'<option value="'+id+'" '+(id===preferred?'selected':'')+'>'+esc(className(id,race))+'</option>').join('');
const raceName=h=>races[h.race||h.build?.race]?.name||'Humano';
// Voice state is separate from the game and never re-renders the action
// composer while the player is typing or holding the microphone.
let voiceRoom=null,voiceSession=0,voiceCursor=null,voicePollingSession=null,voiceCaptureRoom=null,voicePointer=null,voicePhase='idle',voiceFeedback='',voiceFeedbackTimer=null,voiceDeferredRender=false;
const micIcon='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg>';
const speakerIcon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>';
function voiceLabel(){
 const p=voicePlayback.state;
 if(voicePhase==='permission')return 'Permitir mic';
 if(voicePhase==='recording')return 'Gravando…';
 if(voicePhase==='finishing')return 'Enviando…';
 if(p.blocked)return 'Ouvir áudio';
 if(p.current){const name=remote?.game?.party?.find(h=>h.id===p.current.author)?.name||'Jogador';return name+(p.waiting?' +'+p.waiting:'');}
 return '';
}
function voiceControls(){
 if(!room)return '';
 return '<div class="voice-controls"><span class="voice-status" role="status" aria-live="polite">'+esc(voiceLabel())+'</span>'+act(speakerIcon,'voice-play','aria-label="Ouvir mensagens da sala" title="Ouvir mensagens da sala" '+(voicePlayback.state.blocked?'':'hidden'),false,'icon-button voice-play')+act(micIcon,'voice-hold','aria-label="Segure para falar na sala, até 5 segundos" title="'+(microphoneAvailable()?'Segure para falar · até 5 segundos':'Microfone indisponível neste navegador')+'" aria-pressed="'+(voicePhase==='recording')+'"',!microphoneAvailable(),'icon-button voice-hold '+(voicePhase==='recording'?'recording':''))+'</div><div class="voice-feedback" role="status" '+(voiceFeedback?'':'hidden')+'>'+esc(voiceFeedback)+'</div>';
}
function updateVoiceUI(){
 const label=root.querySelector('.voice-status'),button=root.querySelector('.voice-hold'),play=root.querySelector('.voice-play'),feedback=root.querySelector('.voice-feedback');
 if(label){label.textContent=voiceLabel();label.title=label.textContent;}
 if(button){button.classList.toggle('recording',voicePhase==='recording');button.setAttribute('aria-pressed',String(voicePhase==='recording'));}
 if(play)play.hidden=!voicePlayback.state.blocked;
 if(feedback){feedback.textContent=voiceFeedback;feedback.hidden=!voiceFeedback;}
}
function voiceNote(message){
 voiceFeedback=message;updateVoiceUI();clearTimeout(voiceFeedbackTimer);
 voiceFeedbackTimer=setTimeout(()=>{voiceFeedback='';updateVoiceUI()},4500);
}
const voicePlayback=createVoicePlayback({onState:p=>{openingMusic.duck(p.playing||voicePhase!=='idle');updateVoiceUI();},onError:voiceNote});
const voiceRecorder=createVoiceRecorder({
 onState:phase=>{voicePhase=phase;voicePlayback.suspend(phase!=='idle');openingMusic.duck(phase!=='idle'||voicePlayback.state.playing);updateVoiceUI();if(voiceDeferredRender&&phase!=='permission'&&phase!=='recording'){voiceDeferredRender=false;render();}},
 onError:voiceNote,
 onClip:async clip=>{
  const target=voiceCaptureRoom;
  if(!target||target!==room)return;
  await sendRoomVoice(target,clip);
  if(target===room)voiceNote('Áudio enviado.');
 }
});
function syncVoiceRoom(){
 if(room===voiceRoom)return;
 voiceSession++;voiceRoom=room;voiceCursor=null;voiceCaptureRoom=null;voicePointer=null;voiceDeferredRender=false;voicePlayback.reset();voiceRecorder.cancel();
 clearTimeout(voiceFeedbackTimer);voiceFeedback='';
 if(room)void pollVoice();
}
async function pollVoice(){
 const target=voiceRoom,token=voiceSession;
 if(!target||target!==room||voicePollingSession===token)return;
 voicePollingSession=token;
 try{
  const {data}=await readRoomVoice(target);
  if(token!==voiceSession||room!==target)return;
  if(voiceCursor!==null)voicePlayback.enqueue(newVoiceMessages(data,voiceCursor,target.player,remote?.members||[]));
  voiceCursor=Math.max(voiceCursor??0,data.next-1);
 }catch{/* Voice failures cannot interrupt the game. Keep the cursor for retry. */}
 finally{if(voicePollingSession===token)voicePollingSession=null;}
}
function voicePress(pointer){
 if(!room||voicePhase!=='idle'||!microphoneAvailable())return;
 voiceCaptureRoom=room;voicePointer=pointer;void voiceRecorder.press();
}
function voiceRelease(pointer,discard=false){
 if(voicePointer!==pointer)return;
 voicePointer=null;voiceRecorder.release(discard);
}
function musicButton(style='icon-button'){
 const label=openingMusic.enabled?'Desligar música':'Ligar música';
 return act(openingMusic.enabled?'♪':'♩','opening-music','aria-label="'+label+'" title="'+label+'" aria-pressed="'+openingMusic.enabled+'"',false,style+(openingMusic.enabled?' music-on':''));
}
const nav=()=>'<header class="top"><button type="button" class="brand" data-action="home" aria-label="Menu inicial"><span class="brand-mark">M</span><strong>Master<span>Role</span>Play</strong></button><div class="top-side">'+(screen==='game'?'<span class="mode-indicator"><i></i>'+(room?'Cooperativo':'Solo')+'</span>':'')+((screen!=='game')?musicButton():'')+voiceControls()+act('⚙','settings','',false,'icon-button')+'</div></header>';
function locationArt(id,extra=''){return '<div class="scene-visual '+extra+'"><div class="scene-paint" style=\''+tileStyle('scene',id)+'\'></div></div>'}
function home(){
 return '<main class="home-screen">'+locationArt('porto','home-art')+'<div class="home-shade"></div><section class="home-content"><div class="home-kicker">MASTERROLEPLAY</div><h1>Os Sinos<br><em>de Âmbar</em></h1><p>'+esc(campaign.premise)+'</p><div class="home-buttons">'+(state?act('Continuar aventura','resume-solo','',false,'primary'):'')+act(state?'Nova aventura':'Jogar','roster','',false,state?'secondary':'primary')+act('Criar personagem','new-profile','',false,'secondary')+act('Meus personagens','roster','',false,'quiet')+(read(ROOM)?act('Retomar sala online','resume-room','',busy,'secondary'):'')+'</div><span class="home-foot">Uma campanha de fantasia · 1–4 aventureiros</span></section></main>';
}
function roster(){
 return '<main class="setup-screen"><div class="setup-heading">'+act('←','home','',false,'back')+'<div><h1>Seus aventureiros</h1><p>Escolha um personagem ou crie um novo.</p></div></div><div class="roster-grid">'+profiles.map((p,i)=>'<div class="slot '+(selectedSlot===i?'selected':'')+'">'+(p?act(img('hero',p.classId,'slot-art',p.name,p.appearance,p.race||p.build?.race)+'<div class="slot-name"><b>'+esc(p.name)+'</b><small>'+className(p.classId,p.race||p.build?.race)+' · '+raceName(p)+'</small></div>','select-slot','data-slot="'+i+'"',false,'slot-pick')+'<div class="slot-actions">'+act('Editar','edit-slot','data-slot="'+i+'"',false,'edit-slot')+act('Excluir','delete-slot','data-slot="'+i+'" aria-label="Excluir '+esc(p.name)+'"',false,'delete-slot')+'</div>':act('<span class="plus">+</span><span>Novo personagem</span>','edit-slot','data-slot="'+i+'"',false,'empty-slot'))+'</div>').join('')+'</div><div class="setup-foot">'+act('Continuar','world','',!profile(),'primary')+'</div></main>';
}
function powersList(classId,race){return culturalAbilities(classId,race,archetypes[classId].abilities).map(p=>'<div class="power-line"><div><b>'+esc(p.name)+'</b><small>'+esc(p.type)+'</small></div><p>'+esc(p.desc)+'</p></div>').join('')}
function abilityStats(values){return '<div class="attribute-grid">'+attributeNames.map((n,i)=>'<div><span>'+n+'</span><b>'+values[i]+'</b><small>'+((values[i]-10)/2>=0?'+':'')+Math.floor((values[i]-10)/2)+'</small></div>').join('')+'</div>'}
const signed=v=>(v>=0?'+':'')+v;
function allocation(){
 const stats=characterStats(selectedClass,buildDraft),left=pointsLeft(buildDraft.base),bonus=races[buildDraft.race].bonus;
 return '<div class="allocation"><div class="allocation-head"><strong>Atributos</strong><span class="point-count '+(left===0?'spent':'')+'">'+left+' pontos livres</span></div><div class="allocation-rows">'+attributeNames.map((n,i)=>'<div class="allocation-row"><span>'+n+'<small>'+signed(modifier(stats.attributes[i]))+(bonus[i]?' · raça +'+bonus[i]:'')+'</small></span>'+act('−','attribute','data-id="'+i+'" data-delta="-1" aria-label="Diminuir '+n+'"',buildDraft.base[i]<=ATTRIBUTE_MIN,'attribute-step')+'<b>'+stats.attributes[i]+'</b>'+act('+','attribute','data-id="'+i+'" data-delta="1" aria-label="Aumentar '+n+'"',left<=0||buildDraft.base[i]>=ATTRIBUTE_MAX,'attribute-step')+'</div>').join('')+'</div><div class="allocation-actions">'+act('Recomendar','recommend-build','',false,'quiet')+act('Zerar','reset-attributes','',false,'quiet')+'</div></div>';
}
function edit(){
 const c=classes[selectedClass],a=archetypes[selectedClass],stats=characterStats(selectedClass,buildDraft),race=races[buildDraft.race];
 return '<main class="setup-screen character-creation"><div class="setup-heading">'+act('←','roster','',false,'back')+'<div><h1>Criar personagem</h1><p>Nível 1 · '+a.role+'</p></div></div><form id="profile" class="character-editor build-editor"><div class="creation-visual" style="--class-color:'+a.color+'">'+locationArt('porto','creation-art')+'<div class="creation-figure"><div class="creation-standing" style="--scale-height:'+creationScale.height+';--scale-width:'+creationScale.width+'">'+sprite('hero',selectedClass,className(selectedClass,buildDraft.race),selectedAppearance,'dialogue','creation-sprite',buildDraft.race)+'</div><div class="creation-caption"><b>'+className(selectedClass,buildDraft.race)+'</b><small>'+race.name+' · '+heightFor('hero',selectedClass,buildDraft.race).toFixed(2).replace('.',',')+' m</small><div class="creation-meters"><span>'+stats.hp+' PV</span><span>'+stats.energy+' '+c.resource+'</span></div>'+(buildDraft.race!=='humano'&&!racialSpriteFiles[raceArtKey(buildDraft.race,selectedClass,selectedAppearance)]?'<small class="race-art-note">Arte de corpo inteiro em produção</small>':'')+'</div></div>'+allocation()+'</div><div class="creation-fields"><div class="identity-fields"><label>Nome<input name="name" maxlength="32" placeholder="Nome do aventureiro" value="'+esc(profileName)+'" required></label><label>Raça<select name="race">'+Object.entries(races).filter(([id])=>classIdsForRace(id).length>0).map(([id,r])=>'<option value="'+id+'" '+(id===buildDraft.race?'selected':'')+'>'+r.name+'</option>').join('')+'</select></label></div><div class="appearance-picker">'+act('Masculino','appearance','data-id="masculine"',false,selectedAppearance==='masculine'?'selected':'')+act('Feminino','appearance','data-id="feminine"',false,selectedAppearance==='feminine'?'selected':'')+'</div><div class="compact-classes">'+classIdsForRace(buildDraft.race).map(id=>act('<span style="color:'+archetypes[id].color+'">'+classIcon(id,buildDraft.race)+'</span> '+className(id,buildDraft.race),'class','data-id="'+id+'"',false,'compact-class '+(id===selectedClass?'selected':''))).join('')+'</div><div class="creation-power">'+act('Perícias · '+buildDraft.trained.length+'/2','train-skills','',false,'secondary')+act('Habilidades e árvore','class-powers','',false,'secondary')+act('Ver card','preview-action-card','',false,'secondary')+'</div><button class="primary" type="submit" '+(!validBuild(selectedClass,buildDraft)?'disabled':'')+'>Salvar personagem</button></div></form></main>';
}
function trainingView(){const stats=characterStats(selectedClass,buildDraft);return '<p>Escolha duas perícias. Cada perícia treinada recebe +2 nos testes d20 correspondentes. Atletismo deriva de Vigor; Acrobacia e Furtividade derivam de Agilidade. O mesmo bônus de treinamento não é acumulado duas vezes.</p><div class="training-grid">'+Object.entries(skills).map(([id,n])=>{const chosen=buildDraft.trained.includes(id);return act('<span>'+esc(n)+'</span><b>'+signed(stats.modifiers[id])+'</b>','toggle-training','data-id="'+id+'"',!chosen&&buildDraft.trained.length>=2,'training-option '+(chosen?'selected':''))}).join('')+'</div><p class="hint">'+buildDraft.trained.length+'/2 treinadas</p>'+act('Concluir','close','',false,'primary');}
function treeView(h,creating=false,editable=false){
 const selected=creating?[buildDraft.talent]:h.talents||[],points=creating?1:talentPoints(h);
 return '<div class="tree-intro"><strong>'+(creating?'Escolha seu talento inicial':points+' pontos de talento disponíveis')+'</strong><p>Dois caminhos de especialização. Um ponto por nível; novos talentos exigem nível e pré-requisito.</p></div><div class="talent-tree">'+culturalTalentTree(h.classId,creating?buildDraft.race:h.race||h.build?.race,talentTrees[h.classId]).map(branch=>'<div class="talent-branch"><h3>'+esc(branch.name)+'</h3>'+branch.nodes.map(n=>{const learned=selected.includes(n.id),available=creating?n.level===1:editable&&canLearn(h,n.id);return '<div class="talent-node '+(learned?'learned':available?'available':'locked')+'"><small>Nível '+n.level+' · '+(learned?'Aprendido':available?'Disponível':'Bloqueado')+'</small><b>'+esc(n.name)+'</b><p>'+esc(n.description)+'</p>'+(available&&!learned?act(creating?'Escolher':'Aprender',creating?'choose-talent':'learn-talent','data-id="'+n.id+'"',false,'talent-action'):'')+'</div>'}).join('')+'</div>').join('')+'</div>';
}
function world(){
 const p=profile();return '<main class="world-screen">'+locationArt('porto','home-art')+'<div class="home-shade"></div><section class="world-card"><div class="world-portrait">'+img('hero',p.classId,'world-hero',p.name,p.appearance,p.race||p.build?.race)+'<div><b>'+esc(p.name)+'</b><small>'+className(p.classId,p.race||p.build?.race)+'</small></div></div><h1>Os Sinos de Âmbar</h1><p>'+esc(campaign.premise)+'</p><div class="world-actions">'+act('Jogar solo','start-solo','',busy,'primary')+act('Criar sala online','create-room','',busy)+act('Entrar em uma sala','join-menu','',busy)+act('← Personagens','roster','',false,'quiet')+'</div></section></main>';
}
function lobby(){
 const s=remote.game;return '<main class="setup-screen lobby"><div class="setup-heading">'+act('←','leave','',false,'back')+'<div><h1>Sala de espera</h1><p>'+s.party.length+'/4 aventureiros</p></div></div><section class="lobby-card"><label>Convite da sala<input readonly value="'+esc(inviteFor(room))+'"></label>'+act('Copiar convite','copy','',false,'primary')+'<div class="lobby-players">'+s.party.map(h=>'<div>'+img('hero',h.classId,'portrait',h.name,h.appearance,h.race)+'<b>'+esc(h.name)+'</b><small>'+className(h.classId,h.race)+'</small></div>').join('')+'</div>'+act(remote.host===room.player?'Iniciar aventura':'Aguardando anfitrião','start-room','',remote.host!==room.player||busy,'primary')+'</section></main>';
}
function storyPages(s){
 if(narratorPending())return [{text:'O mestre está preparando a próxima cena…',kind:'narrador',speaker:'Mestre',waiting:true}];
 const original=room&&remote?.frame?visibleRoundLines(remote.frame.lines,room.player):frameLines||s.log.slice(-1);
 const source=[];
 for(const line of original){
  if(legacyUntrustedNarration(line))continue;
  const prev=source.at(-1);
  if(prev?.kind==='acao'&&!prev.intent&&line.kind==='narrador'&&line.roll&&/^A tentativa (?:foi bem-sucedida no teste|não atingiu a dificuldade)/.test(line.text)){
   const intent=playerIntent(prev.body??prev.text.replace(/^[^:]+:\s*/,''));source[source.length-1]={...prev,roll:line.roll,resultText:ordinaryOutcome(intent,line.roll.success)};continue;
  }
  source.push(line);
 }
 const hasGroqSpeech=source.some(l=>l.source==='groq'&&l.kind==='fala');
 const firstBattle=source.findIndex(l=>l.kind==='combate');
 const pages=source.filter((l,i)=>!(firstBattle>=0&&i>firstBattle&&l.kind==='fala'&&l.source==='groq'&&!l.storyHook)&&l.kind!=='dado'&&!(hasGroqSpeech&&l.kind==='fala'&&l.actor?.kind==='npc'&&l.source!=='groq'&&!l.storyHook)).map((l,eventId)=>({...describeLine(s,l),eventId})).flatMap(p=>{
  if(p.intro){
   const beat=campaign.opening[p.intro.index];
   if(!beat)return [{...p,lastEventPage:true}];
   return [{...p,intro:{...p.intro,title:beat.title,scene:beat.scene,visual:beat.visual},speaker:campaign.npcs.maira.publicName,text:beat.text,parts:[{kind:'speech',text:beat.text}],lastEventPage:true}];
  }
  if(p.openingIncident)return campaign.incidentBeats.map((beat,index)=>({...p,eventId:p.eventId+':incident:'+index,text:beat.text,parts:[{kind:'reaction',text:beat.text}],cutscene:beat.visual!=='play'?{title:beat.title,visual:beat.visual,index}:null,openingPlay:beat.visual==='play',lastEventPage:true}));
  return paginateParts(p.parts,162).map((page,i,all)=>({...p,...page,roll:i===all.length-1?p.roll:null,resultText:i===all.length-1?p.resultText:null,lastEventPage:i===all.length-1}));
 });
 if(!pages.length)pages.push({text:campaign.locations[s.location].desc,kind:'narrador',speaker:'Narrador'});
 return pages;
}
const pageCurrent=s=>{const pages=storyPages(s);return pages[Math.min(storyIndex,pages.length-1)]};
// During the turn in which a name was introduced, don't show it in menus
// before the player has read the introduction itself.
function visibleNpcName(s,id){
 const record=npcNameRecord(s,id);
 if(record?.revision===s.revision){const pages=storyPages(s),reveal=pages.findLastIndex(p=>p.nameRevealed&&p.actor?.id===id&&p.lastEventPage);
  if(reveal>=0&&(storyIndex<reveal||storyIndex===reveal&&!readKeys.has(pageKey(s,pages[reveal],reveal))))return npcPublicName(s,id,s.revision);
 }
 return npcPublicName(s,id);
}
function visibleText(s,text){
 let result=maskNpcNames(s,text);
 for(const id of Object.keys(campaign.npcs)){const current=npcPublicName(s,id),visible=visibleNpcName(s,id);if(current!==visible)result=result.split(current).join(visible);}
 return result;
}
function pendingRead(s){return room&&!remote.frame?.seen?.includes(room.player);}
function participantAvatar(ref,role,kind=null){
 const speaker=role==='speaker';
 if(!ref)return '<span class="story-identity '+role+' empty"><span class="identity-name">'+(speaker?'Narrador':'Grupo')+'</span></span>';
 const avatar=img(ref.kind,ref.artId,'mini-speaker',ref.name,ref.appearance,ref.race),name='<span class="identity-name"><b>'+esc(ref.name)+'</b>'+(speaker&&kind?'<small class="bubble-label">'+esc(kind)+'</small>':'')+'</span>';
 return '<span class="story-identity '+role+'" aria-label="'+(speaker?'Falando: ':'Ouvindo: ')+esc(ref.name)+'" data-participant="'+esc(ref.id)+'">'+(speaker?avatar+name:name+avatar)+'</span>';
}
function dialogueListeners(s,p){
 return p.recipient?'<span class="dialogue-listeners">'+participantAvatar(p.recipient,'listener')+'</span>':'<span class="dialogue-listeners empty" aria-hidden="true"></span>';
}
function pageParts(p){return p.parts?.length?p.parts:[{kind:'reaction',text:p.text}];}
function storyText(p){return pageParts(p).map(run=>'<span data-story-part class="story-'+run.kind+'">'+esc(run.text)+'</span>').join('');}
function pageKey(s,p,i=storyIndex){return (room?.id||'solo')+':'+s.revision+':'+i+':'+p.text;}
function readPage(s){return !narratorPending()&&(!root.nodeType||readKeys.has(pageKey(s,pageCurrent(s)))&&Date.now()>=motionUntil);}
function refreshStory(){clearTimeout(typingTimer);const delay=Math.max(0,motionUntil-Date.now());if(delay>0){typingTimer=setTimeout(()=>{if(screen==='game'&&!overlay)render();},delay);}else render();}
function revealPage(){if(!typingNode||typingCount>=typingChars.length)return false;clearTimeout(typingTimer);typingCount=typingChars.length;paintTyping(pageCurrent(current()));readKeys.add(typingKey);refreshStory();return true;}
function paintTyping(p){
 if(!typingNode)return;
 const children=typingNode.querySelectorAll('[data-story-part]');let remaining=typingCount;
 for(const [i,part] of pageParts(p).entries()){
  const chars=graphemes(part.text);
  if(children[i])children[i].textContent=chars.slice(0,Math.max(0,remaining)).join('');
  remaining-=chars.length;
 }
 // Follow the newest line only when a short mobile viewport needs a scroll.
 if(typingCount>0&&typingCount<typingChars.length&&typingNode.scrollHeight>typingNode.clientHeight)typingNode.scrollTop=typingNode.scrollHeight;
}
function startTyping(){
 clearTimeout(typingTimer);typingNode=root.querySelector('[data-typewriter]');if(!typingNode||screen!=='game')return;
 const s=current(),p=pageCurrent(s),key=pageKey(s,p);
 if(key!==typingKey){typingKey=key;typingChars=graphemes(p.text);typingCount=readKeys.has(key)||p.waiting||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?typingChars.length:0;}
 paintTyping(p);
 if(typingCount>=typingChars.length){const newlyRead=!readKeys.has(key);readKeys.add(key);if(newlyRead&&!p.waiting&&!overlay)typingTimer=setTimeout(()=>{if(typingKey===key&&screen==='game')refreshStory();},0);return;}
 const tick=()=>{if(!typingNode||typingKey!==key)return;typingCount++;paintTyping(p);if(typingCount<typingChars.length)typingTimer=setTimeout(tick,18);else{readKeys.add(key);if(readKeys.size>240)readKeys=new Set([key]);if(!overlay)refreshStory();}};
 typingTimer=setTimeout(tick,18);
}
function story(s,card=false){
 const pages=storyPages(s),i=Math.min(storyIndex,pages.length-1),p=pages[i],r=p.roll||(!card&&i===pages.length-1&&!pages.some(page=>page.roll)?(room?remote.frame?.roll:frameRoll):null);
 const next=i<pages.length-1,ack=pendingRead(s),shown=readKeys.has(pageKey(s,p,i)),waiting=p.waiting;
 const rollMarkup=roll=>roll&&[roll.die,roll.bonus,roll.total,roll.dc].every(Number.isFinite)?'<div class="kage-roll '+(roll.success?'ok':'bad')+'" aria-label="Resultado do teste"><span class="kage-die-face" aria-hidden="true">'+roll.die+'</span><div class="kage-roll-detail"><b>d20 '+roll.die+' '+(roll.bonus>=0?'+':'')+roll.bonus+' = '+roll.total+'</b><small>ND '+roll.dc+' · <strong>'+(roll.success?'SUCESSO':'FALHA')+'</strong></small></div></div>':'';
 const roll=rollMarkup(r),joint=card&&Array.isArray(p.combatActions)&&p.combatActions.length>1?p.combatActions.map(a=>'<div class="joint-result"><b>'+esc(a.actor.name)+' → '+esc(a.recipient.name)+'</b><small>'+esc(a.text)+'</small>'+rollMarkup(a.roll)+'</div>').join(''):'';
 const controls='<div class="scene-pages">'+(i>0&&!pages[i-1].intro&&!pages[i-1].cutscene?act('‹','prev-story','aria-label="Página anterior"',false,'page-btn'):'')+(!next&&!ack&&!card&&shown?act(dialogueCollapsed?'▾':'−','toggle-dialogue','aria-label="'+(dialogueCollapsed?'Expandir diálogo':'Recolher diálogo')+'"',false,'page-btn'):'')+'</div>';
 const style=p.kind==='fala'&&p.parts?.some(part=>part.kind==='speech')?'dialogue':p.kind==='fala'||p.kind==='acao'||p.kind==='combate'||card?'action':'narrator';
 const header=card?'<div class="card-event-title">'+(joint?'Ação conjunta':p.roll?'Resultado':p.battleNarration?'Mestre':'Confronto')+controls+'</div>':p.actor&&['fala','acao'].includes(p.kind)?'<div class="dialogue-cast-header">'+participantAvatar(p.nameRevealed&&p.lastEventPage&&shown?{...p.actor,name:p.nameRevealed}:p.actor,'speaker',style==='action'?'Ação':'Diálogo')+controls+dialogueListeners(s,p)+'</div>':'<div class="dialogue-line"><div class="dialogue-name"><span class="story-seal">✦</span><b>'+esc(style==='narrator'?'Narrador':p.speaker)+'</b></div>'+controls+'</div>';
 return '<section aria-label="'+(style==='narrator'?'Narrador':style==='dialogue'?'Diálogo':'Ação')+'" class="scene-dialogue bubble-'+style+' '+(card?'card-story ':'')+(p.kind==='acao'?'action-story ':'')+(dialogueCollapsed&&!next&&!ack&&!card?'collapsed':'')+'">'+header+'<p class="scene-dialogue-text" data-typewriter aria-label="'+esc(p.text)+'">'+storyText(p)+'</p>'+(shown&&joint?'<div class="joint-results">'+joint+'</div>':roll&&shown?'<div class="dialogue-meta">'+roll+'</div>':'')+(shown&&p.resultText?'<p class="action-consequence">'+esc(p.resultText)+'</p>':'')+(waiting?'':next?act('Continuar ›','next-story','',false,'advance-story'):ack?act('Li · Continuar','ack','',busy,'advance-story primary'):!shown?act('Mostrar texto','reveal-story','',false,'advance-story'):'')+'</section>';
}
function battleCards(s,pair){
 const page=pageCurrent(s),key=(room?.id||'solo')+':'+s.revision+':'+page.eventId+':'+pair.attackers.map(a=>a.id).join(',')+':'+pair.targets.map(a=>a.id).join(','),animate=cardKey!==key;cardKey=key;
 const movement=animate&&pair.actions.some(a=>a.roll)&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(animate)motionUntil=movement?Date.now()+960:0;
 const renderCard=(ref,side)=>{const isHero=ref.kind==='hero',portrait=isHero?battlePortraitSrc(ref.artId,ref.appearance,ref.race):null,src=portrait||spriteSrc(ref.kind,ref.artId,ref.appearance,'dialogue',ref.race),motion=cardMotion(pair,ref,side);
  const entity=isHero?s.party.find(h=>h.id===ref.id):s.combat?.enemy.id===ref.id?s.combat.enemy:null;
  return '<figure class="battle-card '+side+'-card '+(portrait?'hero-combat-card':'monster-card')+(mirrorCard(ref,side)?' mirrored-card':'')+(animate?' enter-card '+motion+'-card':'')+'" data-participant="'+esc(ref.id)+'"><div class="card-fighter-art"><img src="'+src+'" alt="'+esc(ref.name)+'" draggable="false"></div><figcaption><small>'+(pair.action&&pair.actions.some(a=>a.roll)?(pair.actions.some(a=>a.actor.kind===ref.kind&&a.actor.id===ref.id)?'ATACANTE':'ALVO'):(isHero?'JOGADOR':'OPONENTE'))+'</small><b>'+esc(ref.name)+'</b><div class="card-hp">'+(entity?meter(entity.hp,entity.maxHp,'hp'):'<span class="meter hp"></span>')+'</div></figcaption></figure>';
 };
 const n=Math.max(1,pair.heroes.length,pair.enemies.length);
 return '<div class="battle-card-scene" style="--stack-count:'+n+'"><div class="card-lane left-lane">'+pair.heroes.map(ref=>renderCard(ref,'left')).join('')+'</div><div class="card-lane right-lane">'+pair.enemies.map(ref=>renderCard(ref,'right')).join('')+'</div>'+story(s,true)+'</div>';
}
function partyStrip(s){
 return '<div class="party-strip compact-party">'+s.party.map(h=>act(img('hero',h.classId,'party-portrait',h.name,h.appearance,h.race)+'<span class="party-info"><b>'+esc(h.name)+'</b>'+meter(h.hp,h.maxHp,'hp')+meter(h.energy,h.maxEnergy,'mana')+(inRound()?'<small class="round-state">'+(h.hp<=0?'Incap.':roundStatus(remote,h.id)==='submitted'?'✓ Pronto':roundStatus(remote,h.id)==='declared'?'Declarou':'Pendente')+'</small>':'')+'</span>','sheet','data-id="'+esc(h.id)+'"',false,'party-member '+(h.id===myHero(s).id?'active':''))).join('')+(!room&&s.party.length<4&&!s.combat&&!s.ending?act('+','add-hero','',false,'add-party'):'')+'</div>';
}
function npcStrip(s){
 return '<div class="npc-strip compact-npcs">'+campaign.locations[s.location].npcs.map(id=>act(img('npc',id,'npc-art',visibleNpcName(s,id))+'<span>'+esc(visibleNpcName(s,id))+'</span>','target','data-id="'+id+'"',!mine()||(storyIndex<storyPages(s).length-1||!readPage(s))||!!s.combat||!!s.ending,'npc-chip '+(selectedNPC===id?'selected':''))).join('')+'</div>';
}
function availableHunts(s){return Object.entries(campaign.hunts).filter(([id,h])=>h.loc===s.location&&!s.hunts?.[id]&&leadVisible(s,huntKey(id)));}
function hud(s){
 const q=questsHere(s),h=availableHunts(s),label=s.ending?'Campanha concluída':s.quests.q10?.status==='done'?'Desfecho':q.length?q[0].name:'';
 return '<div class="scene-hud"><div><span class="act-label">Dia '+s.day+'</span><h1>'+esc(campaign.locations[s.location].name)+'</h1></div></div><div class="scene-tools">'+act('⌖ <span>Mapa</span>','open-map','',false,'tool')+act('▤ <span>Diário</span>','open-diary','',false,'tool')+act('♜ <span>Catálogo</span>','open-catalog','',false,'tool')+'</div>'+(!s.combat?'<div class="objective">'+(label?act('<span class="objective-icon">✧</span><span><small>'+(q.length?'PISTA DESCOBERTA':'')+'</small><b>'+esc(visibleText(s,label))+'</b></span><span class="chev">›</span>',s.ending?'open-diary':s.quests.q10?.status==='done'?'open-ending':'open-quests','',false,'objective-button'):'')+(!s.ending?act('⚔ Explorar','open-hunts','',false,'tool hunt-tool'+(!label?' full-explore':'')):'')+'</div>':'');
}
function stageCast(s){
 const active=myHero(s),loc=campaign.locations[s.location],p=pageCurrent(s),b=p.kind==='combate'||p.battleNarration?s.combat:null;
 const hero=([p.actor,p.recipient].find(x=>x?.kind==='hero')&&s.party.find(h=>h.id===[p.actor,p.recipient].find(x=>x?.kind==='hero').id))||active;
 const heroParticipant=resolveParticipant(s,participant('hero',hero.id));
 const npcId=loc.npcs.includes(selectedNPC)?selectedNPC:loc.npcs[0];
 const defaultNPC=npcId?{...resolveParticipant(s,participant('npc',npcId)),name:visibleNpcName(s,npcId)}:null;
 let left,right;
 if(b){right=resolveParticipant(s,participant('enemy',b.enemy.id));left=heroParticipant;}
 else if(p.actor?.kind==='hero'&&p.recipient?.kind==='hero'){left=p.actor;right=p.recipient;}
 else {left=heroParticipant;right=[p.actor,p.recipient].find(x=>x?.kind==='npc')||defaultNPC;}
 const scope=(room?.id||'solo')+':'+s.location;
 const event={key:s.revision+':'+(p.eventId??'narrator'),actor:p.actor};
 castEntrance=sceneEntrance(castEntrance,scope,{left,right},event,Date.now());
 const renderSide=(ref,side,direction)=>{
  if(!ref)return '<div class="cast-side '+side+'"></div>';
  const portrait=sprite(ref.kind,ref.artId,ref.name,ref.appearance,'dialogue',ref.kind==='enemy'?'opponent-sprite':'hero-sprite',ref.race);
  const hp=ref.kind==='hero'?s.party.find(h=>h.id===ref.id):ref.kind==='enemy'?b?.enemy:null;
  const label=b&&hp?'<div class="cast-label"><b>'+esc(ref.name)+'</b>'+meter(hp.hp,hp.maxHp,'hp')+'</div>':'';
  const motion=castEntrance[direction],entry=motion.animate?' enter-from-'+direction:'',style=motion.animate?' style="--actor-entry-delay:-'+Math.round(motion.elapsed)+'ms"':'';
  return '<div class="cast-side '+side+entry+'"'+style+'>'+portrait+label+'</div>';
 };
 const lm=left?displayMetrics(left.kind,left.artId,left.appearance,left.race):{height:0,width:0},rm=right?displayMetrics(right.kind,right.artId,right.appearance,right.race):{height:0,width:0};
 const maxHeight=Math.max(2.05,lm.height,rm.height),requiredWidth=Math.max(1,lm.width/(b?0.41:0.5),rm.width/(b?0.59:0.5));
 return '<div class="stage-cast '+(b?'fighting':'conversation-cast')+'" style="--tallest:'+maxHeight+';--required-width:'+requiredWidth+'">'+renderSide(left,b?'hero-side':'player-side','left')+renderSide(right,b?'opponent-side':'npc-side','right')+'</div>';
}
function composer(s){
 const h=myHero(s),c=classes[h.classId],b=s.combat,loc=campaign.locations[s.location],last=storyIndex>=storyPages(s).length-1,ready=mine()&&!busy&&!s.ending&&last&&!narratorPending()&&readPage(s),waiting=room&&!everyoneSeen(remote);
 if(!loc.npcs.includes(selectedNPC))selectedNPC=loc.npcs[0]||'';
 const availableTargets=speechTargets(s,h.id).map(t=>({...t,name:t.ref.kind==='npc'?visibleNpcName(s,t.ref.id):t.name}));if(!availableTargets.some(t=>t.value===selectedTarget))selectedTarget=availableTargets[0]?.value||'';if(mode==='speech'&&!availableTargets.length)mode='action';
 const message=narratorPending()||busy?'Mestre preparando a cena…':!last?'Leia a cena':inRound()&&remote.round?(allSubmitted(remote)?'Mestre resolvendo a rodada…':roundStatus(remote,room.player)==='submitted'?'Ação registrada · aguardando os demais':roundStatus(remote,room.player)==='declared'?'Sua ação foi declarada':'Declare sua ação em segredo'):room&&waiting?'Leitura '+seenCount(remote)+'/'+remote.members.length:inRound()?'Declare sua ação em segredo':room&&!myTurn()?'Turno de '+h.name:'Vez de '+h.name;
 if(b){
  const p=b.positions[h.id],distance=Math.abs(p.x-b.enemy.x)+Math.abs(p.y-b.enemy.y),canHit=distance<=c.range,a=culturalAbilities(h.classId,h.race||h.build?.race,archetypes[h.classId].abilities);
  return '<div class="scene-controls battle-controls"><div class="control-status"><span>'+esc(message)+'</span><span>Distância '+distance+' · alcance '+c.range+'</span></div><div class="battle-commands">'+act('Posição','open-arena','',!ready||b.moved,'secondary')+act(a[0].name,'attack','',!ready||!canHit,'primary')+act('Poderes','open-powers','',!ready,'secondary')+act('Defender','guard','',!ready,'secondary')+'</div></div>';
 }
 const submitted=inRound()&&roundStatus(remote,room.player)==='submitted';
 const targets=availableTargets.map(t=>'<option value="'+esc(t.value)+'" '+(t.value===selectedTarget?'selected':'')+'>'+esc(t.name)+'</option>').join('');
 return '<div class="scene-controls writing permanent-composer"><form id="composer"><div class="control-status"><span>'+esc(message)+'</span>'+(submitted?act('Minha ação','my-round','',false,'quiet private-action'): '<span>'+esc(h.name)+' · '+h.hp+' PV</span>')+'</div><div class="composer-options"><div class="mode-switch">'+act('Ação','mode','data-mode="action" aria-pressed="'+(mode==='action')+'"',false,mode==='action'?'selected':'')+act('Fala','mode','data-mode="speech" aria-pressed="'+(mode==='speech')+'"',!availableTargets.length,mode==='speech'?'selected':'')+'</div>'+(mode==='speech'?'<label class="inline-label">Para <select name="target" '+(!ready?'disabled':'')+'>'+targets+'</select></label>':'')+(s.party.length>1?act('Passar','pass','aria-label="Passar vez"',!ready,'quiet compact-pass'):'')+'</div><div class="compose-row"><textarea name="intent" rows="1" maxlength="500" placeholder="'+(mode==='speech'?'O que você diz?':'O que seu personagem faz?')+'" '+(!ready?'disabled':'')+' required>'+esc(draft)+'</textarea><button class="send primary" type="submit" aria-label="Enviar ação ou fala" '+(!ready?'disabled':'')+'>↑</button></div></form></div>';

}
function arena(s){
 const b=s.combat,h=activeHero(s),e=campaign.enemies[b.enemy.id],p=b.positions[h.id];
 return '<p>Selecione uma casa acessível para se aproximar ou recuar. Você pode mover até 2 casas antes do ataque.</p><div class="arena modal-arena">'+Array.from({length:24},(_,i)=>{const x=i%6,y=Math.floor(i/6),victim=s.party.find(o=>o.hp>0&&b.positions[o.id]?.x===x&&b.positions[o.id]?.y===y),enemy=b.enemy.x===x&&b.enemy.y===y,dd=Math.abs(x-p.x)+Math.abs(y-p.y),can=mine()&&!b.moved&&dd>0&&dd<=2&&!victim&&!enemy;return act(enemy?img('enemy',b.enemy.id,'cell-art',visibleText(s,e.name)):victim?img('hero',victim.classId,'cell-art',victim.name,victim.appearance,victim.race):'<span>·</span>','move','data-x="'+x+'" data-y="'+y+'" aria-label="'+(enemy?esc(visibleText(s,e.name)):victim?esc(victim.name):'Casa '+x+','+y)+'"',!can,'cell '+(enemy?'foe':victim?'ally':can?'reachable':''))}).join('')+'</div>';
}
function battlePowers(s){const h=activeHero(s),c=classes[h.classId],b=s.combat,p=b.positions[h.id],range=Math.abs(p.x-b.enemy.x)+Math.abs(p.y-b.enemy.y)<=c.range;
 return culturalAbilities(h.classId,h.race||h.build?.race,archetypes[h.classId].abilities).slice(1).map(a=>act('<b>'+esc(a.name)+'</b><small>'+a.type+' · '+a.desc+'</small>','use-power','data-id="'+a.id+'"',!canStructured()||!abilityAvailable(h,a.id,b)||(!range&&h.classId!=='novico'),'choice')).join('')+act('Poção de viagem','potion','',!canStructured()||!h.inventory.includes('Poção de viagem'),'choice')
}
// Dedicated illustrations always reference the canonical NPC and port, never
// party sprites. Keep the whole frame visible, including the falling instrument.
const openingArt={
 storyteller:{url:new URL('../assets/opening-storyteller.webp',import.meta.url).href,alt:'A mulher dos mapas conta a história de Véspera no cais de Brumal.'},
 cartographer:{url:new URL('../assets/opening-cartographer.webp',import.meta.url).href,alt:'A cartógrafa caminha no cais com as cartas náuticas e o instrumento de cobre preso à bolsa.'},
 incident:{url:new URL('../assets/opening-incident.webp',import.meta.url).href,alt:'A carroça quebra, o barril rola e a cartógrafa deixa cair seu pequeno instrumento de cobre sem perceber.'}
};
const openingImage=id=>'<img class="opening-frame-art" src="'+openingArt[id].url+'" alt="'+esc(openingArt[id].alt)+'" draggable="false">';
function campaignOpening(s,p){
 const {title,scene,index,total,visual}=p.intro;
 const panel=visual?openingImage(visual):locationArt(scene)+'<div class="opening-art-shade"></div>';
 return '<main class="campaign-opening"><section class="opening-panel">'+
  '<div class="opening-illustration '+(visual?'illustrated-opening':'')+'">'+panel+'<small class="opening-chapter">Os Sinos de Âmbar · Prólogo</small></div>'+
  '<div class="opening-copy"><div class="opening-heading"><h1>'+esc(title)+'</h1><small>'+ (index+1)+'/'+total+'</small></div><div class="opening-speaker">'+esc(p.speaker)+'</div><p class="opening-text" data-typewriter aria-label="'+esc(p.text)+'">'+storyText(p)+'</p></div>'+
  '<div class="opening-footer">'+(index>0?act('‹','prev-story','aria-label="Página anterior"',false,'opening-back'):'<span></span>')+act('Continuar','next-story','',false,'opening-continue')+musicButton('opening-back')+'</div></section></main>';
}
function incidentOpening(s,p){
 const scene=p.cutscene,first=scene.visual==='cartographer';
 return '<main class="campaign-opening incident-opening bubble-narrator"><section class="opening-panel incident-panel"><div class="opening-illustration incident-illustration illustrated-opening '+(first?'incident-first':'')+'">'+openingImage(scene.visual)+'</div><div class="opening-copy"><div class="opening-heading"><h1>'+esc(scene.title)+'</h1></div><div class="incident-speaker"><span class="story-seal">✦</span> Narrador</div><p class="opening-text" data-typewriter aria-label="'+esc(p.text)+'">'+storyText(p)+'</p></div><div class="opening-footer">'+act('‹','prev-story','aria-label="Página anterior"',false,'opening-back')+act('Continuar','next-story','',false,'opening-continue')+'</div></section></main>';
}
function game(){
 const s=current(),page=pageCurrent(s);if(page.intro||page.cutscene){castEntrance=null;motionUntil=0;return page.intro?campaignOpening(s,page):incidentOpening(s,page);}const pair=battlePair(s,page);if(!pair)motionUntil=0;else castEntrance=null;if(!campaign.locations[s.location].npcs.includes(selectedNPC))selectedNPC=campaign.locations[s.location].npcs[0]||'';return '<main class="game-screen immersive '+(pair?'card-combat ':'')+''+(!s.combat?'is-writing':'')+' '+(dialogueCollapsed?'dialogue-collapsed':'')+'"><div class="scene immersive-scene">'+locationArt(s.location)+'<div class="scene-shade"></div>'+ (pair?battleCards(s,pair):stageCast(s))+hud(s)+partyStrip(s)+(s.combat||pair?'':npcStrip(s))+'<div class="scene-bottom">'+(pair?'':story(s))+composer(s)+'</div></div></main>';
}
function mapView(s){
 const l=campaign.locations[s.location];return '<div class="map-art"><img src="'+mapArt+'" alt="Mapa ilustrado de Véspera">'+Object.entries(campaign.locations).map(([id,v])=>{const known=accessible(s,id),can=l.routes.includes(id)&&known&&canStructured()&&!s.combat&&!s.ending;return act(known?v.icon:'?','travel','data-id="'+id+'" style="left:'+v.x+'%;top:'+v.y+'%" title="'+esc(known?v.name:'Local não descoberto')+'"',!can,'map-pin '+(id===s.location?'here':known?'known':'unknown'))}).join('')+'</div><div class="map-legend"><b>'+esc(l.name)+'</b><span>Escolha uma rota</span></div><div class="route-list">'+l.routes.filter(id=>accessible(s,id)).map(id=>act(esc(campaign.locations[id].name),'travel','data-id="'+id+'"',!canStructured()||!!s.combat||!!s.ending,'route')).join('')+(!l.routes.some(id=>accessible(s,id))?'<p>Ainda não há uma nova rota disponível. Explore o local e converse com as pessoas.</p>':'')+'</div>';
}
function diary(s){
 const known=campaign.quests.filter(q=>leadVisible(s,q.id));
 const history=(room?visibleRoundLines(s.log,room.player):s.log).filter(l=>!l.intro&&!legacyUntrustedNarration(l)&&!/^A tentativa (?:foi bem-sucedida no teste|não atingiu a dificuldade)/.test(l.text)&&(l.revision<s.revision||storyIndex>=storyPages(s).length-1&&readPage(s)));
 return '<div class="diary-summary"><b>'+countDone(s)+' '+(countDone(s)===1?'missão concluída':'missões concluídas')+'</b><span>'+s.clues.length+' pistas</span><span>Dia '+s.day+'</span></div><h3>Fios descobertos</h3>'+(known.length?known.map(q=>{const st=status(s,q);return '<div class="diary-row"><span class="status-icon '+st+'">'+({done:'✓',available:'◇',combat:'⚔',locked:'·'}[st])+'</span><div><b>'+esc(visibleText(s,q.name))+'</b><small>'+esc(campaign.locations[q.loc].name+' · '+({done:'Concluída',available:'Pista aberta',combat:'Em combate',locked:'Pista pendente'}[st]))+'</small></div></div>'}).join(''):'<p>Nenhuma missão descoberta ainda.</p>')+'<h3>Pistas</h3><div class="clues">'+(s.clues.length?s.clues.map(x=>'<span>◇ '+esc(visibleText(s,x))+'</span>').join(''):'Nenhuma pista registrada.')+'</div><h3>Histórico</h3>'+history.slice().reverse().map(l=>'<div class="history-row"><small>Dia '+l.day+' · '+(category[l.kind]||'Registro')+'</small><p>'+esc(visibleText(s,l.kind==='acao'?describeLine(s,l).text+(l.resultText?' '+l.resultText:''):l.text))+'</p></div>').join('')
}
function questMenu(s){const q=questsHere(s);return q.length?q.map(q=>'<article class="mission"><div class="mission-head">'+img('npc',q.npc,'portrait',visibleNpcName(s,q.npc))+'<div><small>'+esc(visibleNpcName(s,q.npc))+'</small><h3>'+esc(visibleText(s,q.name))+'</h3></div></div><p>'+esc(visibleText(s,q.brief))+'</p>'+q.choices.map((c,i)=>act('<b>'+esc(visibleText(s,c.label))+'</b><small>'+esc(skills[c.skill])+' · '+(c.dc>20?'Combate':'ND '+c.dc)+'</small>','prepare-quest','data-id="'+q.id+'" data-choice="'+i+'"',!canStructured()||busy,'choice')).join('')+'<small>+'+q.xp+' XP · '+q.gold+' moedas</small></article>').join(''):'<p>Nenhuma pista de missão foi descoberta neste local.</p>'}
function sheet(s,id){
 const h=s.party.find(p=>p.id===id)||activeHero(s),c=classes[h.classId];return '<div class="sheet-top">'+img('hero',h.classId,'sheet-art',h.name,h.appearance,h.race)+'<div><h3>'+esc(h.name)+'</h3><p>'+className(h.classId,h.race)+' · '+raceName(h)+' · Nv. '+h.level+'</p><div class="stats-line"><span>Vida</span><b>'+h.hp+'/'+h.maxHp+'</b></div>'+meter(h.hp,h.maxHp,'hp')+'<div class="stats-line"><span>'+c.resource+'</span><b>'+h.energy+'/'+h.maxEnergy+'</b></div>'+meter(h.energy,h.maxEnergy,'mana')+'<small>'+h.xp+' XP · ◈ '+h.gold+'</small></div></div><h3>Atributos</h3>'+abilityStats(attributesFor(h))+'<h3>Habilidades e magias · '+archetypes[h.classId].role+'</h3>'+powersList(h.classId,h.race||h.build?.race)+act('Árvore de talentos · '+talentPoints(h)+' pontos','talent-tree','data-id="'+esc(h.id)+'"',false,'secondary choice')+'<h3>Perícias</h3><div class="sheet-stats">'+Object.keys(skills).map(id=>'<span>'+skills[id]+(h.build?.trained.includes(id)?' · Treinada':'')+' <b>'+signed(skillModifier(h,id))+'</b></span>').join('')+'</div><h3>Equipamento</h3><p>'+esc(culturalEquipment(h.classId,h.race||h.build?.race,h.inventory).join(' · '))+'</p><div class="sheet-actions">'+act('Descansar','rest','',!canStructured()||!!s.combat||!!s.ending)+act('Usar poção','potion','',!canStructured()||!!s.ending||!activeHero(s).inventory.includes('Poção de viagem'))+'</div>';
}
function catalog(s){
 return '<h3>Pessoas encontradas</h3><div class="catalog-grid">'+Object.entries(campaign.npcs).filter(([id])=>s.visited.some(l=>campaign.locations[l].npcs.includes(id))).map(([id,n])=>'<article>'+img('npc',id,'catalog-art',visibleNpcName(s,id))+'<b>'+esc(visibleNpcName(s,id))+'</b></article>').join('')+'</div><h3>Bestiário</h3><div class="catalog-grid">'+Object.entries(campaign.enemies).filter(([id])=>s.combat?.enemy.id===id||s.log.some(l=>l.actor?.kind==='enemy'&&l.actor.id===id||l.recipient?.kind==='enemy'&&l.recipient.id===id)||Object.entries(campaign.hunts).some(([key,h])=>h.enemy===id&&leadVisible(s,huntKey(key)))).map(([id,e])=>'<article>'+sprite('enemy',id,visibleText(s,e.name),null,'battle','catalog-standee')+'<b>'+esc(visibleText(s,e.name))+'</b><small>'+e.hp+' PV · Defesa '+e.def+'</small><p>'+esc(visibleText(s,e.desc))+'</p></article>').join('')+'</div><h3>Facções</h3>'+Object.entries(campaign.factions).map(([id,f])=>'<article class="faction"><b>'+f.icon+' '+f.name+'</b><p>'+f.description+'</p><small>Reputação '+s.rep[id]+'</small>'+act(s.membership===id?'Juramento ativo':'Jurar compromisso','faction','data-id="'+id+'"',!!s.membership||s.rep[id]<2||!canStructured()||!!s.combat||!!s.ending)+'</article>').join('');
}
function ending(s){const total=Object.values(s.rep).reduce((a,b)=>a+b,0);return s.ending?'<h3>'+campaign.endings.find(e=>e.id===s.ending).name+'</h3><p>'+campaign.endings.find(e=>e.id===s.ending).desc+'</p>':campaign.endings.map(e=>act('<b>'+e.name+'</b><small>'+e.desc+'</small>','end','data-id="'+e.id+'"',!canStructured()||total<e.need,'choice')).join('')}
function settings(){return '<form id="keyform"><label>Chave Groq do mestre<input name="key" type="password" placeholder="gsk_..." value="'+esc(keyDraft??groqKey())+'"></label><p class="hint">Mestre vivo: ações livres, testes contextuais e conversas com memória persistente. A chave do Oráculo é reutilizada neste navegador quando não há chave própria. No cooperativo, o anfitrião deve conectar a Groq e manter a sala aberta. Cada jogador vê somente sua intenção e seus dados durante a rodada. Novas salas cifram a tentativa para o autor e o mestre; o anfitrião é o mestre confiável. A chave nunca é salva na sala. Os modelos disponíveis são selecionados automaticamente; em caso de limite, o mestre alterna os modelos e aguarda a renovação da cota, preservando a tentativa.</p><button class="primary" type="submit">Salvar</button>'+act('Testar conexão','test-groq','',busy,'secondary')+'</form><div class="setting-items">'+((screen!=='game'||!!current()&&!!pageCurrent(current()).intro)?act(openingMusic.enabled?'Desligar música':'Ligar música','opening-music'):'')+(current()?act('Exportar progresso','export'):'')+(!room?'<label class="import-label">Importar progresso<input id="fileimport" type="file" accept=".json,application/json"></label>':'')+(room?act('Copiar convite','copy')+act('Voltar ao início','leave'):act('Menu inicial','home'))+'</div>'}
function rollView(){
 if(!pending)return '<p>Nenhum teste pendente.</p>';
 const h=activeHero(current()),p=pending,r=p.result;
 if(rolling&&r)return '<div class="full-dice-focus"><h2>Rolando d20…</h2><canvas id="amber-d20" width="380" height="340" aria-label="D20 vermelho rolando"></canvas></div>';
 if(r)return '<div class="roll-box"><h3>'+esc(p.label)+'</h3>'+(rolling?'<canvas id="amber-d20" width="380" height="340" aria-label="D20 vermelho rolando"></canvas>':'<div class="sequence-result '+(r.success?'success':'failure')+'"><div class="ruby-d20"><canvas id="amber-d20-final" width="380" height="340" aria-hidden="true"></canvas><span>'+r.die+'</span></div><strong>'+(r.success?'Sucesso':'Falha')+'</strong><p>'+r.die+' '+signed(r.bonus)+' = '+r.total+' · ND '+r.dc+'</p></div>')+act('Continuar','quest-result','',rolling,'primary')+'</div>';
 return '<div class="roll-box"><small>'+esc(h.name)+'</small><h3>'+esc(p.label)+'</h3><div class="roll-details"><span>'+esc(skills[p.skill])+' <b>'+signed(p.bonus??skillBonus(h,p.skill))+'</b></span><span>ND <b>'+p.dc+'</b></span></div>'+act('Rolar d20','confirm-roll','',rolling||busy||!mine(),'primary roll-button')+'</div>';
}
function modal(){
 if(screen==='game'&&currentSequence()&&overlay?.kind!=='settings')return sequenceModal(currentSequence());
 if(!overlay)return '';
 const s=current(),kind=overlay.kind;let title='',body='',wide=false;
 if(kind==='delete-profile'){
  const p=profiles[overlay.id];if(!p)return '';
  title='Excluir personagem';
  body='<p>Deseja excluir <strong>'+esc(p.name)+'</strong> da sua lista de personagens? Esta ação não pode ser desfeita.</p><p class="hint">A aventura já salva e as salas online não serão apagadas.</p><div class="delete-profile-actions">'+act('Cancelar','close','',false,'secondary')+act('Excluir personagem','confirm-delete-profile','',false,'danger-delete-profile')+'</div>';
 }
 else if(kind==='my-round'){
  const seq=roundEntry(remote,room.player);if(!seq)return '';
  title='Minha ação · privada';body='<p>'+esc(seq.action.text||'Aguardar a situação.')+'</p>'+((seq.results||[]).filter(x=>x.roll).map(x=>'<p>'+esc(skills[x.roll.skill])+' · d20 '+x.roll.die+' '+signed(x.roll.bonus)+' = '+x.roll.total+' / ND '+x.roll.dc+' · '+(x.roll.success?'Sucesso':'Falha')+'</p>').join(''))+(seq.contests||[]).filter(c=>c.confirmed&&c.roll&&!c.reuseStep&&c.reuseStep!==0).map(c=>'<p>Disputa · '+esc(skills[c.skill])+' · '+c.roll.die+' '+signed(c.roll.bonus)+' = '+c.roll.total+'</p>').join('')+'<p class="hint">O mestre está aguardando os demais jogadores.</p>';
 }
 else if(kind==='map'){title='Mapa de Véspera';body=mapView(s);wide=true}
 else if(kind==='preview-action-card'){const race=buildDraft.race,key=raceArtKey(race,selectedClass,selectedAppearance),card=race==='humano'?battlePortraitSrc(selectedClass,selectedAppearance,race):racialBattlePortraitFiles[key];title=className(selectedClass,race)+' · '+races[race].name;body=card?'<figure class="action-card-preview"><img src="'+card+'" alt="Card de ação de '+esc(title)+'" draggable="false"></figure>':'<p>Card racial em produção.</p>';}
 else if(kind==='class-powers'){title=className(selectedClass,buildDraft.race)+' · habilidades';body='<h3>Poderes de classe</h3>'+powersList(selectedClass,buildDraft.race)+treeView({classId:selectedClass,level:1},true)+act('Concluir','close','',false,'primary')}
 else if(kind==='train-skills'){title='Treinar perícias';body=trainingView()}
 else if(kind==='talent-tree'){const h=s.party.find(p=>p.id===overlay.id)||activeHero(s);title='Árvore · '+className(h.classId,h.race);body=treeView(h,false,canStructured()&&activeHero(s).id===h.id&&storyIndex>=storyPages(s).length-1&&!s.combat&&!s.ending)}
 else if(kind==='arena'){title='Posição tática';body=arena(s)}
 else if(kind==='powers'){title='Poderes disponíveis';body=battlePowers(s)}
 else if(kind==='hunts'){title='Explorar arredores';body=(availableHunts(s).length?availableHunts(s).map(([id,v])=>'<article class="mission">'+sprite('enemy',v.enemy,campaign.enemies[v.enemy].name,null,'battle','hunt-sprite')+'<h3>'+esc(campaign.enemies[v.enemy].name)+'</h3><p>'+esc(v.intro)+'</p>'+act('Enfrentar criatura','hunt','data-id="'+id+'"',!canStructured()||!!s.combat,'primary')+'</article>').join(''):'<p>Observe o ambiente ou converse com quem está por perto para descobrir o que acontece aqui.</p>')+act('Descrever ação livre','explore-free','',!!s.combat,'secondary choice')}
 else if(kind==='diary'){title='Diário da campanha';body=diary(s)}
 else if(kind==='catalog'){title='Catálogo de Véspera';body=catalog(s);wide=true}
 else if(kind==='quests'){title='Pistas descobertas';body=questMenu(s)}
 else if(kind==='sheet'){title='Ficha do aventureiro';body=sheet(s,overlay.id)}
 else if(kind==='ending'){title='O destino de Véspera';body=ending(s)}
 else if(kind==='settings'){title='Configurações';body=settings()}
 else if(kind==='roll'){title='Teste de habilidade';body=rollView()}
 else if(kind==='join'){title='Entrar em uma sala';body='<form id="joinform"><label>Convite completo<input name="invite" value="'+esc(joinCode)+'" placeholder="MRP-..." required></label><button type="submit" class="primary" '+(busy?'disabled':'')+'>Entrar</button></form>'}
 else if(kind==='add'){title='Adicionar aliado';body='<form id="addform"><label>Nome<input name="name" maxlength="32" required></label><label>Raça<select name="alliedRace">'+Object.entries(races).filter(([id])=>classIdsForRace(id).length>0).map(([id,r])=>'<option value="'+id+'">'+r.name+'</option>').join('')+'</select></label><label>Classe<select name="classId">'+classOptions('humano','guerreiro')+'</select></label><p class="hint">Ficha inicial recomendada da classe.</p><label>Visual<select name="appearance"><option value="masculine">Masculino</option><option value="feminine">Feminino</option></select></label><button class="primary" type="submit">Adicionar</button></form>'}
 return '<div class="overlay"><section class="modal '+(wide?'wide-modal':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="modal-head"><h2>'+title+'</h2>'+act('×','close','aria-label="Fechar"',rolling,'close')+'</div><div class="modal-body">'+body+'</div></section></div>';
}
function render(){
 syncVoiceRoom();
 if(room&&['permission','recording'].includes(voicePhase)&&root.querySelector('.voice-hold')){voiceDeferredRender=true;return;}
 const was=document.activeElement?.getAttribute('name'),oldScroll=root.querySelector('.modal-body')?.scrollTop||0;
 root.innerHTML=nav()+(screen==='home'?home():screen==='roster'?roster():screen==='edit'?edit():screen==='world'?world():screen==='lobby'?lobby():game())+modal()+(notice?'<div role="status" class="toast">'+esc(notice)+act('×','dismiss','',false,'close')+'</div>':'');
 openingMusic.sync(screen!=='game'||!!current()&&!!pageCurrent(current()).intro);
 settledD20(root.querySelector('#amber-d20-final'));
 const scroll=root.querySelector('.modal-body');if(scroll)scroll.scrollTop=oldScroll;
 startTyping();
 if(was==='intent'&&!overlay&&screen==='game'&&document.activeElement!==root.querySelector('[name="intent"]')){ /* don't steal mobile focus after render */ }
}
function notify(text){notice=text;render()}
function open(kind,id){overlay={kind,id};render()}
function clearOverlay(){if(currentSequence()&&screen==='game'&&overlay?.kind!=='settings')return;overlay=null;pending=null;render()}
function toHome(){room=null;remote=null;screen='home';overlay=null;pending=null;busy=false;render()}
function initGame(){castEntrance=null;typingKey='';readKeys.clear();cardKey='';motionUntil=0;screen='game';dialogueCollapsed=false;draft='';mode='action';selectedNPC='';selectedTarget='';rollResult=null;frameLines=room?null:state?.log.filter(l=>l.revision===state.revision);if(!frameLines?.length)frameLines=null;frameRoll=room?null:frameLines?.some(l=>l.kind==='dado')?state?.lastRoll||null:null;storyIndex=room&&remote.frame?.seen?.includes(room.player)?Math.max(0,storyPages(remote.game).length-1):0;overlay=null;aiText='';render()}
const waitSeconds=seq=>Math.max(0,Math.ceil(((seq?.retryAt||0)-Date.now())/1000));
const waitLabel=seq=>{const secs=waitSeconds(seq);return secs>=3600?Math.ceil(secs/3600)+' h':secs>=60?Math.ceil(secs/60)+' min':secs+' s';};
function retryStatus(seq){
 if(!seq.retryAt)return seq.error?'<p role="alert">'+esc(seq.error)+'</p>':'';
 return '<div class="groq-retry-status" role="status"><b>'+(seq.retryKind==='quota'?'Aguardando cota da Groq':'Restabelecendo o mestre')+'</b><p> Sua tentativa'+(seq.results?.some(x=>x.roll)?' e os dados já lançados':'')+' estão guardados. '+(waitSeconds(seq)>0?'Nova tentativa automática em '+waitLabel(seq)+'.':'Retomando assim que o mestre estiver disponível.')+'</p></div>';
}
function sequenceModal(seq){
 const h=myHero(current()),owner=myTurn(),locked=busy||rolling||!owner||waitSeconds(seq)>0;
 if(seq.phase==='planning')return '<div class="overlay"><section class="modal sequence-modal" role="dialog" aria-modal="true"><div class="modal-body"><h2>'+(seq.retryAt?'O mestre fará uma pausa':'O mestre está avaliando a tentativa…')+'</h2><p>'+esc(seq.action.text)+'</p>'+retryStatus(seq)+((!room||seq.retryOwner||inRound()&&seq.error)&&!busy?act('Tentar novamente','sequence-retry','',locked,'primary'):'')+act('Cancelar tentativa','sequence-cancel','',busy||rolling||!owner,'secondary')+((!room||seq.retryOwner)&&!busy?act('Configurações','settings','',false,'quiet'):'')+'</div></section></div>';
 if(rolling)return '<div class="overlay sequence-overlay full-dice-overlay"><div class="full-dice-focus"><h2>Rolando d20…</h2><canvas id="amber-d20" width="380" height="340" aria-label="D20 vermelho rolando"></canvas></div></div>';
 if(seq.phase==='contest-ready'||seq.phase==='contest-rolled'){
  const c=nextContest(seq),r=c.roll;
  return '<div class="overlay sequence-overlay"><section class="modal sequence-modal" role="dialog" aria-modal="true"><div class="modal-head"><h2>'+esc(h.name)+' · Disputa</h2></div><div class="modal-body"><p class="sequence-intent">'+esc(seq.action.text)+'</p><h3>'+esc(c.label)+'</h3><p>O mestre identificou uma oposição real. Seu resultado será comparado em segredo antes da narração.</p>'+ (r?'<div class="sequence-result"><div class="ruby-d20"><canvas id="amber-d20-final" width="380" height="340" aria-hidden="true"></canvas><span>'+r.die+'</span></div><strong>Total '+r.total+'</strong><div>'+r.die+' '+signed(r.bonus)+' = '+r.total+'</div></div>'+act('Confirmar resultado','sequence-advance','',locked,'primary'):'<div class="sequence-details"><span>'+esc(skills[c.skill])+' <b>'+signed(skillBonus(h,c.skill))+'</b></span></div>'+act('Rolar d20','sequence-roll','',locked,'primary'))+'</div></section></div>';
 }
 const results=seq.results||[],steps=seq.plan.steps,idx=seq.phase==='ready'?results.length:Math.max(0,results.findLastIndex(x=>x.roll)),step=steps[idx],entry=results[idx],r=entry?.roll;
 const visual=(seq.phase==='rolled'||seq.phase==='narrating'||seq.phase==='complete')&&r;
 const previous=results.map((x,i)=>({x,i})).filter(({x,i})=>x.consequence&&(!visual||i!==idx||seq.phase==='complete')).map(({x,i})=>'<div class="sequence-history-item"><strong>'+esc(steps[i].label)+' · '+(x.skipped?'Não realizada':x.roll.success?'Sucesso':'Falha')+'</strong>'+(x.roll?'<small>d20 '+x.roll.die+' '+signed(x.roll.bonus)+' = '+x.roll.total+' / ND '+x.roll.dc+'</small>':'')+'<p>'+esc(x.consequence)+'</p></div>').join('');
 const next=seq.phase==='ready',narrating=seq.phase==='narrating';
 const bonus=skillBonus(h,step.skill),details='<div class="sequence-details"><span>'+esc(skills[step.skill])+' <b>'+signed(bonus)+'</b></span><span>ND <b>'+step.dc+'</b></span></div>';
 const planList=results.length===0&&steps.length>1?'<ol class="sequence-plan">'+steps.map((p,i)=>'<li>'+esc(p.label)+' <small>'+esc(skills[p.skill])+' '+signed(p.bonus??skillBonus(h,p.skill))+' · ND '+p.dc+'</small></li>').join('')+'</ol>':'';
 const center=visual?(rolling?'<canvas id="amber-d20" width="380" height="340" aria-label="D20 vermelho rolando"></canvas>':'<div class="sequence-result '+(r.success?'success':'failure')+'"><div class="ruby-d20"><canvas id="amber-d20-final" width="380" height="340" aria-hidden="true"></canvas><span>'+r.die+'</span></div><strong>'+ (r.success?'Sucesso':'Falha')+'</strong><div>'+r.die+' '+signed(r.bonus)+' = <b>'+r.total+'</b> · ND '+r.dc+'</div></div>'):'';
 return '<div class="overlay sequence-overlay"><section class="modal sequence-modal" role="dialog" aria-modal="true" aria-label="Teste de perícia"><div class="modal-head"><h2>'+esc(h.name)+' · Teste '+(idx+1)+'/'+steps.length+'</h2></div><div class="modal-body"><p class="sequence-intent">'+esc(seq.action.text)+'</p>'+ (previous&&(next||seq.phase==='complete')?'<div class="sequence-history">'+previous+'</div>':'')+planList+'<h3>'+esc(step.label)+'</h3>'+(next?'<p>'+esc(step.reason||'Há risco real nesta etapa.')+'</p>'+details+'<small>Modificador da ficha '+signed(skillModifier(h,step.skill))+' · nível '+signed(Math.floor(h.level/2))+'</small>':center)+retryStatus(seq)+'<div class="sequence-buttons">'+(next?act('Rolar d20','sequence-roll','',locked,'primary')+(!results.length?act('Cancelar tentativa','sequence-cancel','',locked,'quiet'):''):act(seq.retryAt&&waitSeconds(seq)>0?'Aguardando a cota…':narrating||busy?'Mestre narrando…':seq.phase==='complete'?'Retomar narração':inRound()?'Confirmar resultado':'Continuar · narrar resultado','sequence-advance','',locked||narrating,'primary'))+(owner&&seq.error&&!busy?act('Configurações','settings','',false,'quiet'):'')+(!owner?'<small>Aguardando '+esc(h.name)+'</small>':'')+'</div></div></section></div>';
}
function acceptSoloResult(r){
 if(r.game){state=r.game;save(LOCAL,state);soloSequence=null;save(SEQUENCE,null);frameLines=state.log.filter(l=>l.revision===state.revision);frameRoll=frameLines.find(l=>l.kind==='dado')?.roll||null;storyIndex=0;storyOffset=0;dialogueCollapsed=false;overlay=null;draft='';}
 else {soloSequence=r.sequence;if(r.error){soloSequence.error=r.retryAt?groqRetryMessage({kind:r.retryKind}):r.error;if(r.retryAt){soloSequence.retryAt=r.retryAt;soloSequence.retryKind=r.retryKind;}}else{delete soloSequence.error;delete soloSequence.retryAt;delete soloSequence.retryKind;}save(SEQUENCE,soloSequence);}
}
function acceptRoomStage(result){const changed=result.game.revision!==remote.game.revision;remote=result;if(result.frame?.narrationError?.actor===room.player&&!result.sequence){notice=result.frame.narrationError.message;draft=result.frame.narrationError.action?.text||draft;}if(changed){storyIndex=0;storyOffset=0;dialogueCollapsed=false;overlay=null;draft='';}}
function retainSoloError(e){
 if(!soloSequence)return;
 if(isGroqUnavailable(e)){Object.assign(soloSequence,{error:groqRetryMessage(e),retryAt:e.retryAt,retryKind:e.kind,...(e.preparedPlan?{preparedPlan:e.preparedPlan}:{})});notice='';}
 else {soloSequence.error=e.message;delete soloSequence.retryAt;delete soloSequence.retryKind;}
 save(SEQUENCE,soloSequence);
}
async function startStagedAction(action){
 if(busy||!mine()||storyIndex<storyPages(current()).length-1||!readPage(current()))return false;
 if(!room&&!groqKey()){notice='Conecte a Groq nas configurações para usar o mestre vivo. Nada foi executado.';overlay={kind:'settings'};keyDraft=groqKey();render();return false;}
 if(!room){soloSequence={phase:'planning',hero:activeHero(state).id,revision:state.revision,action:{...action},retryOwner:true};save(SEQUENCE,soloSequence);}
 busy=true;notice='';render();
 try{
  if(inRound())acceptRoomStage(await roomRoundAction(room,{type:'begin',revision:remote.game.revision,action}));
  else if(room)acceptRoomStage(await roomSequenceAction(room,{type:'begin',revision:remote.game.revision,action},stageOptions()));
  else acceptSoloResult(await prepareStagedTurn(groqKey(),state,action));
  
  if(currentSequence()||!room||!remote.frame?.narrationError)draft='';
  return true;
 }catch(e){
  if(!room&&isGroqUnavailable(e)){retainSoloError(e);return true;}
  if(!room){soloSequence=null;save(SEQUENCE,null);}
  notice=e.message+' A tentativa não foi iniciada.';return false;
 }finally{busy=false;render();}
}
async function sequenceCommand(command){
 const seq=currentSequence();if(!seq||busy||rolling||!myTurn()||command!=='cancel'&&waitSeconds(seq)>0)return;
 if(command==='retry'&&seq.phase!=='planning'||command==='roll'&&!['ready','contest-ready'].includes(seq.phase)||command==='advance'&&!['rolled','complete','contest-rolled'].includes(seq.phase)||command==='cancel'&&seq.results?.length)return;
 busy=true;notice='';render();
 try{
  if(inRound())acceptRoomStage(await roomRoundAction(room,{type:command}));
  else if(room)acceptRoomStage(await roomSequenceAction(room,{type:command},stageOptions()));
  else if(command==='retry'){if(!groqKey())throw Error('Configure a chave Groq para retomar.');acceptSoloResult(await prepareStagedTurn(groqKey(),state,seq.action,{preparedPlan:seq.preparedPlan}));}
  else if(command==='roll'){rollNextStage(state,soloSequence);save(SEQUENCE,soloSequence);}
  else if(command==='advance'){if(!groqKey())throw Error('Conecte a Groq para continuar a mesma jogada.');acceptSoloResult(await advanceStagedTurn(groqKey(),state,soloSequence));}
  else {draft=seq.action.text;soloSequence=null;save(SEQUENCE,null);}
  
  if(command==='cancel'&&room){draft=seq.action.text;}
  if(command==='roll'){rolling=true;render();await animateD20(root.querySelector('#amber-d20'));rolling=false;}
 }catch(e){
  if(!room&&['retry','advance'].includes(command)){retainSoloError(e);}
  else notice=e.message;
 }
 finally{busy=false;rolling=false;render();}
}
// Resume persisted provider delays without asking the player to retype or reroll.
// Timer only works while the game is open and never sends before retryAt.
setInterval(()=>{
 if(screen!=='game'||busy||rolling||polling||inRound()||overlay?.kind==='settings'||!myTurn())return;
 const seq=currentSequence();if(!seq)return;
 if(seq.retryAt&&waitSeconds(seq)>0){render();return;}
 if(seq.phase==='planning'&&(!room||seq.retryOwner)&&groqKey()&&(!seq.error||seq.retryAt))void sequenceCommand('retry');
 else if(seq.retryAt&&['rolled','complete'].includes(seq.phase))void sequenceCommand('advance');
},1000);
async function dispatch(action,{close=true,renderAfter=true}={}){
 if(busy)return false;if(action.type==='quest'&&!questsHere(current()).some(q=>q.id===action.id)||action.type==='hunt'&&!availableHunts(current()).some(([id])=>id===action.id)){notify('Essa pista ainda não foi descoberta.');return false;}if(action.type!=='start'&&(!canStructured()||storyIndex<storyPages(current()).length-1||!readPage(current()))){notify('Leia a cena e aguarde todos os jogadores.');return false;}busy=true;
 try{
  if(renderAfter)render();
  if(room){remote=await roomAction(room,{...action,revision:action.revision??remote.game.revision},{director:master(),liveDirector:true});}
  else{const revision=state.revision;
   if(usesLiveDirector(action)&&!master()){notice='Conecte a Groq nas configurações para usar o mestre vivo. Nada foi executado.';overlay={kind:'settings'};keyDraft=groqKey();return false;}
   const next=usesLiveDirector(action)?await master()(state,action):reduce(state,action);frameLines=next.log.filter(l=>l.revision===revision+1);
   state=next;frameRoll=frameLines.find(l=>l.kind==='dado')?.roll||null;if(!save(LOCAL,state))notice='O navegador não conseguiu salvar; exporte o progresso.';}
  storyOffset=0;storyIndex=0;dialogueCollapsed=false;rollResult=['quest','free','attack'].includes(action.type);
  if(close){overlay=null;pending=null;}
  return true;
 }catch(e){notice=e.message+' A tentativa não foi registrada.';return false;}finally{busy=false;if(renderAfter)render();}
}
async function beginRoom(join=false,invite=''){
 if(!profile()||busy)return;busy=true;render();try{
  const p=profile(),result=join?await joinRoom(invite,p.name,p.classId,read(ROOM),p.appearance,profileBuild(p)):await createRoom(p.name,p.classId,p.appearance,profileBuild(p),!!master());
  room=result.room;remote=result.data;save(ROOM,room);overlay=null;screen=remote.started?'game':'lobby';castEntrance=null;storyOffset=0;aiText='';
 }catch(e){notice=e.message;}finally{busy=false;render();}
}
root.addEventListener('input',e=>{
 if(e.target.name==='intent')draft=e.target.value;
 if(e.target.name==='key')keyDraft=e.target.value;
 if(e.target.name==='name'&&screen==='edit')profileName=e.target.value;
 if(e.target.name==='invite')joinCode=e.target.value;
});
root.addEventListener('change',async e=>{
 if(e.target.name==='race'&&screen==='edit'&&Object.hasOwn(races,e.target.value)){
  const race=e.target.value,next=compatibleClassForRace(race,selectedClass);
  if(!next)return;
  if(next!==selectedClass){selectedClass=next;buildDraft=recommendedBuild(next,race);}
  else buildDraft.race=race;
  render();
 }
 if(e.target.name==='alliedRace'&&Object.hasOwn(races,e.target.value)){
  const select=e.target.form?.elements.namedItem('classId');
  if(select){const next=compatibleClassForRace(e.target.value,select.value);select.innerHTML=classOptions(e.target.value,next);if(next)select.value=next;select.disabled=!next;}
 }
 if(e.target.name==='target'){selectedTarget=e.target.value;if(selectedTarget.startsWith('npc:'))selectedNPC=selectedTarget.slice(4);}
 if(e.target.id==='fileimport'){try{const s=JSON.parse(await e.target.files[0].text());if(!validSave(s))throw Error('Arquivo incompatível.');state=s;save(LOCAL,s);room=null;remote=null;initGame();}catch(err){notify(err.message)}}
});
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const a=b.dataset.action,id=b.dataset.id;
 if(a==='voice-hold')return;
 if(a==='voice-play'){voicePlayback.resume();return}
 if(a==='opening-music'){openingMusic.toggle();render();return}
 if(screen==='game'&&current()&&pageCurrent(current()).intro&&(a==='next-story'||a==='prev-story'))openingMusic.retry();
 if(a==='home'){if(!busy&&!rolling)toHome();return}
 if(a.startsWith('sequence-')){await sequenceCommand(a.slice(9));return}
 if(a==='new-profile'){const slot=profiles.findIndex(p=>!p);if(slot<0){screen='roster';render();notify('Quatro personagens salvos. Edite ou exclua um para liberar espaço.');return;}editingSlot=slot;profileName='';selectedClass='guerreiro';selectedAppearance='masculine';buildDraft=recommendedBuild(selectedClass);screen='edit';render();return}
 if(a==='roster'){screen='roster';overlay=null;render();return}
 if(a==='select-slot'){selectedSlot=Number(b.dataset.slot);render();return}
 if(a==='delete-slot'){
  const slot=Number(b.dataset.slot);
  if(screen==='roster'&&Number.isInteger(slot)&&slot>=0&&slot<profiles.length&&profiles[slot])open('delete-profile',slot);
  return;
 }
 if(a==='confirm-delete-profile'){
  if(screen!=='roster'||overlay?.kind!=='delete-profile')return;
  const slot=overlay.id,p=profiles[slot];if(!p)return;
  const updated=profiles.slice();updated[slot]=null;
  if(!save(PROFILES,updated)){notify('Não foi possível salvar a exclusão. O personagem foi mantido.');return;}
  profiles=updated;
  if(selectedSlot===slot){const next=profiles.findIndex(Boolean);selectedSlot=next<0?slot:next;}
  overlay=null;notify(p.name+' foi excluído.');return;
 }
 if(a==='edit-slot'){editingSlot=Number(b.dataset.slot);const p=profiles[editingSlot];profileName=p?.name||'';selectedClass=p?.classId||'guerreiro';selectedAppearance=p?.appearance||'masculine';buildDraft=p?structuredClone(profileBuild(p)):recommendedBuild(selectedClass);screen='edit';render();return}
 if(a==='appearance'){selectedAppearance=id;render();return}
 if(a==='class'&&screen==='edit'&&classAllowedForRace(id,buildDraft.race)){if(id!==selectedClass){selectedClass=id;buildDraft=recommendedBuild(id,buildDraft.race);}render();return}
 if(a==='attribute'){const i=Number(id),delta=Number(b.dataset.delta);if(Number.isInteger(i)&&i>=0&&i<6&&[1,-1].includes(delta)){const next=buildDraft.base[i]+delta;if(next>=ATTRIBUTE_MIN&&next<=ATTRIBUTE_MAX&&(delta<0||pointsLeft(buildDraft.base)>0))buildDraft.base[i]=next;render();}return}
 if(a==='recommend-build'){buildDraft.base=recommendedBuild(selectedClass,buildDraft.race).base;render();return}
 if(a==='reset-attributes'){buildDraft.base=Array(6).fill(ATTRIBUTE_MIN);render();return}
 if(a==='train-skills'){open('train-skills');return}
 if(a==='toggle-training'&&Object.hasOwn(skills,id)){const selected=buildDraft.trained;if(selected.includes(id))buildDraft.trained=selected.filter(x=>x!==id);else if(selected.length<2)selected.push(id);render();return}
 if(a==='choose-talent'&&talentTrees[selectedClass].some(b=>b.nodes[0].id===id)){buildDraft.talent=id;render();return}
 if(a==='talent-tree'){open('talent-tree',id);return}
 if(a==='learn-talent'){await dispatch({type:'learnTalent',id});return}
 if(a==='world'){if(profile()){screen='world';render();}return}
 if(a==='start-solo'){if(state&&!confirm('Substituir a campanha solo existente? Exporte seu progresso antes.'))return;soloSequence=null;save(SEQUENCE,null);state=newGame(createCharacter(profile().name,profile().classId,undefined,profile().appearance,profileBuild(profile())));save(LOCAL,state);initGame();return}
 if(a==='resume-solo'){if(state){room=null;remote=null;initGame()}return}
 if(a==='create-room'){await beginRoom();return}
 if(a==='join-menu'){open('join');return}
 if(a==='resume-room'){busy=true;try{let r=read(ROOM),result=await openRoom(r);if(!result.data.members.includes(r.player))throw Error('Participante não reconhecido.');room=r;remote=result.data;screen=remote.started?'game':'lobby';castEntrance=null;storyOffset=0;storyIndex=0;overlay=null;}catch(err){notice=err.message;}finally{busy=false;render()}return}
 if(a==='start-room'){if(await dispatch({type:'start'}))initGame();return}
 if(a==='leave'){toHome();return}
 if(a==='copy'){try{await navigator.clipboard.writeText(inviteFor(room));notify('Convite copiado.')}catch{notify('Copie o convite manualmente.')}return}
 if(a==='settings'){if(busy||rolling)return;keyDraft=groqKey();open('settings');return}
 if(a==='test-groq'){const key=root.querySelector('[name=key]')?.value?.trim()||keyDraft||groqKey();if(!key){notify('Informe a chave Groq.');return;}busy=true;try{const model=await testGroq(key);notice='Groq conectada · '+model;}catch(err){notice=err.message;}finally{busy=false;render()}return;}
 if(a==='close'){clearOverlay();return}
 if(a==='dismiss'){notice='';render();return}
 if(a==='open-map'||a==='open-diary'||a==='open-catalog'||a==='open-quests'||a==='open-ending'||a==='open-hunts'||a==='open-arena'||a==='open-powers'){open(a.slice(5));return}
 if(a==='sheet'){open('sheet',id);return}
 if(a==='my-round'&&inRound()){open('my-round');return}
 if(a==='add-hero'){open('add');return}
 if(a==='toggle-dialogue'){dialogueCollapsed=!dialogueCollapsed;render();return}
 if(a==='prev-story'){dialogueCollapsed=false;storyIndex=Math.max(0,storyIndex-1);render();return}
 if(a==='reveal-story'){if(!revealPage())refreshStory();return}
 if(a==='next-story'){if(revealPage()||Date.now()<motionUntil)return;dialogueCollapsed=false;storyIndex=Math.min(storyPages(current()).length-1,storyIndex+1);render();return}
 if(a==='ack'){if(revealPage()||Date.now()<motionUntil)return;if(room&&!narratorPending()&&storyIndex>=storyPages(current()).length-1){busy=true;try{remote=await roomAction(room,{type:'ack',revision:remote.frame.revision});}catch(err){notice=err.message;}finally{busy=false;render()}}return}
 if(a==='preview-action-card'){open('preview-action-card');return}
 if(a==='class-powers'){open('class-powers');return}
 if(a==='explore-free'){mode='action';clearOverlay();return}
 if(a==='mode'){mode=b.dataset.mode;render();return}
 if(a==='target'){selectedNPC=id;selectedTarget='npc:'+id;mode='speech';render();return}
 if(a==='prepare-quest'){if(!questsHere(current()).some(q=>q.id===id))return;const q=questsById[id],choice=Number(b.dataset.choice),c=q.choices[choice];if(c.dc>20){await dispatch({type:'quest',id,choice});return;}pending={action:{type:'quest',id,choice},label:visibleText(current(),c.label),skill:c.skill,dc:c.dc};open('roll');return}
 if(a==='confirm-roll'&&pending&&!rolling&&!busy){
  const p=pending;rolling=true;
  const ok=await dispatch(p.action,{close:false,renderAfter:false});
  const result=ok&&(room?remote.frame?.roll:frameRoll);
  if(result){pending={...p,result};render();await animateD20(root.querySelector('#amber-d20'));}
  else if(ok){pending=null;overlay=null;}
  rolling=false;render();return;
 }
 if(a==='quest-result'){clearOverlay();return}
 if(a==='export'){const s=current();if(!s)return;const exported=room?{...s,log:visibleRoundLines(s.log,room.player),npcMemory:{},socialMemory:{},sceneHistory:{},incidents:[],lastRoll:null}:s;const blob=new Blob([JSON.stringify(exported,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='MasterRolePlay-save.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
 const commands={pass:{type:'pass'},hunt:{type:'hunt',id},'use-power':{type:'attack',ability:id},travel:{type:'travel',to:id},rest:{type:'rest'},potion:{type:'potion'},faction:{type:'joinFaction',id},move:{type:'move',x:Number(b.dataset.x),y:Number(b.dataset.y)},attack:{type:'attack'},power:{type:'attack',power:true},guard:{type:'guard'},end:{type:'ending',id}};
 if(a==='pass'&&inRound()){if(!mine()||!readPage(current())||storyIndex<storyPages(current()).length-1)return;busy=true;try{acceptRoomStage(await roomRoundAction(room,{type:'pass',revision:remote.game.revision}));}catch(e){notice=e.message;}finally{busy=false;render();}return}
 if(commands[a]){if(a==='hunt'&&!availableHunts(current()).some(([key])=>key===id))return;const command=commands[a],spec=battleRollSpec(current(),command);if(spec){if(!canStructured()||!readPage(current())||storyIndex<storyPages(current()).length-1)return;pending={action:command,...spec};open('roll');return;}await dispatch(command);return}
});
root.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,d=new FormData(f);
 if(f.id==='profile'){const name=String(d.get('name')).trim();if(!name||name.length>32)return;if(!classAllowedForRace(selectedClass,buildDraft.race)){notify('Classe incompatível com a raça escolhida.');return;}if(!validBuild(selectedClass,buildDraft)){notify('Distribua os pontos e treine duas perícias antes de salvar.');return;}profiles[editingSlot]={name,classId:selectedClass,appearance:selectedAppearance,build:structuredClone(buildDraft)};selectedSlot=editingSlot;save(PROFILES,profiles);screen='roster';render();return}
 if(f.id==='joinform'){await beginRoom(true,String(d.get('invite')));return}
 if(f.id==='keyform'){save(KEY,String(d.get('key')).trim());keyDraft=null;clearOverlay();notify('Configuração salva no navegador.');return}
 if(f.id==='addform'){try{await dispatch({type:'addHero',hero:createCharacter(String(d.get('name')),String(d.get('classId')),undefined,String(d.get('appearance')),recommendedBuild(String(d.get('classId')),String(d.get('alliedRace')||'humano')))});}catch(e){notify(e.message)}return}
 if(f.id==='composer'){
  const text=String(d.get('intent')).trim();if(!text||!mine())return;draft=text;
  if(mode==='speech'){const raw=String(d.get('target')),target=raw.includes(':')?raw:'npc:'+raw;await startStagedAction({type:'speak',text,target});}
  else await startStagedAction({type:'free',text});
 }
});
root.addEventListener('pointerdown',e=>{
 const b=e.target.closest?.('[data-action="voice-hold"]');
 if(!b||b.disabled||e.button!==undefined&&e.button!==0)return;
 e.preventDefault();voicePress(e.pointerId);
});
root.addEventListener('contextmenu',e=>{if(e.target.closest?.('[data-action="voice-hold"]'))e.preventDefault();});
window.addEventListener('pointerup',e=>voiceRelease(e.pointerId));
window.addEventListener('pointercancel',e=>voiceRelease(e.pointerId,true));
window.addEventListener('blur',()=>{if(voicePointer!==null)voiceRelease(voicePointer,true);});
root.addEventListener('keydown',e=>{
 if(e.target.closest?.('[data-action="voice-hold"]')&&[' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();voicePress('keyboard');}
});
window.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key))voiceRelease('keyboard')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&voicePointer!==null)voiceRelease(voicePointer,true);});
document.addEventListener('click',()=>{if(voicePlayback.state.blocked)voicePlayback.resume();},true);
setInterval(pollVoice,1800);
document.addEventListener('pointerdown',()=>openingMusic.retry(),{passive:true});
document.addEventListener('click',()=>openingMusic.retry(),true);
document.addEventListener('keydown',()=>openingMusic.retry());
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay&&!rolling)clearOverlay()});
setInterval(async()=>{if(!room||busy||rolling||polling)return;polling=true;const target=room;try{
 let result=(await openRoom(target)).data;if(room!==target||busy)return;
 const job=result.frame?.narrationPending;
 if(job&&(Date.now()>=job.until||result.host===target.player&&master()))result=await finalizeNarration(target,result.frame.revision,legacyMaster(),{director:master()});
 if(room!==target||busy)return;
 if(result.host===target.player&&groqKey()&&['planning','narrating'].includes(result.sequence?.phase)&&!(result.sequence.phase==='planning'&&result.sequence.retryOwner)&&!(result.sequence.retryAt>Date.now()))result=await serviceRoomSequence(target,stageOptions());
 if(room!==target||busy)return;
 if(result.round&&groqKey())result=await serviceCooperativeRound(target,stageOptions());
 if(room!==target||busy)return;
 const roundChanged=JSON.stringify(result.round)!==JSON.stringify(remote.round),ownRoundChanged=JSON.stringify(roundEntry(result,target.player))!==JSON.stringify(roundEntry(remote,target.player));
 const sequenceChanged=JSON.stringify(result.sequence)!==JSON.stringify(remote.sequence);
 const moved=result.game.revision!==remote.game.revision,started=!remote.started&&result.started,receipts=JSON.stringify(result.frame?.seen)!==JSON.stringify(remote.frame?.seen),members=result.members.length!==remote.members.length,finalized=!!result.frame?.narrationPending!==!!remote.frame?.narrationPending;
 if(moved||started||receipts||members||finalized||sequenceChanged||roundChanged){remote=result;if(moved||finalized){storyIndex=0;dialogueCollapsed=false;overlay=null;}if(result.frame?.narrationFallback&&(moved||finalized))notice='Mestre Groq indisponível. Resultado oficial preservado.';if(result.frame?.narrationError?.actor===room.player&&(finalized||sequenceChanged)){notice=result.frame.narrationError.message+' A tentativa não foi registrada.';if(result.frame.narrationError.actor===room.player)draft=result.frame.narrationError.action?.text||draft;storyIndex=Math.max(0,storyPages(result.game).length-1);}if(started)initGame();else if(sequenceChanged||ownRoundChanged||moved||finalized||!overlay&&!document.activeElement?.matches('input,textarea,select')){
  render();
 }}
 }catch(e){notice='Conexão interrompida. Tentando reconectar…';}finally{polling=false;}},1800);
// visualViewport follows the mobile keyboard; safe-area CSS preserves navigation gestures.
// No DOM repaint on keyboard resize, which would steal focus or close the keyboard.
let fullHeight=window.visualViewport?.height||window.innerHeight;
const viewport=()=>{const v=window.visualViewport,height=v?.height||window.innerHeight,focused=document.activeElement?.matches('input,textarea');if(!focused)fullHeight=height;document.documentElement.style.setProperty('--app-height',height+'px');document.documentElement.style.setProperty('--app-top',(v?.offsetTop||0)+'px');document.documentElement.classList.toggle('keyboard-open',!!focused&&(fullHeight-height>100||window.innerHeight-height>100))};
window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);window.addEventListener('orientationchange',()=>{fullHeight=window.innerHeight;viewport()});document.addEventListener('focusout',()=>requestAnimationFrame(viewport));viewport();
render();



