import {campaign,questsById} from './campaign.js';
import {classes,skills,createCharacter,newGame,reduce,activeHero,status,accessible,stage,validSave} from './engine.js';
import {mapArt,tileStyle} from './art.js';
import {createRoom,joinRoom,openRoom,roomAction,inviteFor} from './rooms.js';
import {narrate} from './ai.js';

const root=document.getElementById('app');
const LOCAL='masterroleplay.save.v1',ROOM='masterroleplay.room.v1',KEY='masterroleplay.groqKey',PROFILES='masterroleplay.profiles.v1';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=read(LOCAL);if(!validSave(state))state=null;
let profiles=Array.from({length:4},(_,i)=>{const p=read(PROFILES)?.[i];return p&&typeof p.name==='string'&&classes[p.classId]?p:null});
let room=null,remote=null,screen='home',overlay=null,selectedSlot=0,editingSlot=0,selectedClass='guerreiro',selectedAppearance='masculine',profileName='',joinCode='',mode='action',draft='',selectedSkill='auto',selectedNPC='',pending=null,busy=false,rolling=false,notice='',aiText='',storyOffset=0,polling=false,rollResult=null;
const current=()=>room?remote?.game:state;
const mine=()=>!room||remote?.started&&activeHero(remote.game).id===room.player;
const act=(label,kind,args='',disabled=false,style='')=>'<button type="button" class="'+style+'" data-action="'+kind+'" '+args+(disabled?' disabled':'')+'>'+label+'</button>';
const img=(kind,id,extra='',label='',appearance)=>'<span role="img" aria-label="'+esc(label||id)+'" class="art '+extra+'" style=\''+tileStyle(kind,id,appearance)+'\'></span>';
const meter=(v,max,style)=>'<span class="meter '+style+'"><i style="width:'+Math.max(0,Math.min(100,v/max*100))+'%"></i></span>';
const countDone=s=>Object.values(s.quests).filter(q=>q.status==='done').length;
const questsHere=s=>campaign.quests.filter(q=>q.loc===s.location&&status(s,q)==='available');
const profile=()=>profiles[selectedSlot];
const nav=()=>'<header class="top"><button type="button" class="brand" data-action="home" aria-label="Menu inicial"><span class="brand-mark">M</span><strong>Master<span>Role</span>Play</strong></button><div class="top-side">'+(screen==='game'?'<span class="mode-indicator"><i></i>'+(room?'Cooperativo':'Solo')+'</span>':'')+act('⚙','settings','',false,'icon-button')+'</div></header>';
function locationArt(id,extra=''){return '<div class="scene-visual '+extra+'"><div class="scene-paint" style=\''+tileStyle('scene',id)+'\'></div></div>'}
function home(){
 return '<main class="home-screen">'+locationArt('porto','home-art')+'<div class="home-shade"></div><section class="home-content"><div class="home-kicker">MASTERROLEPLAY</div><h1>Os Sinos<br><em>de Âmbar</em></h1><p>'+esc(campaign.premise)+'</p><div class="home-buttons">'+(state?act('Continuar aventura','resume-solo','',false,'primary'):'')+act(state?'Nova aventura':'Jogar','roster','',false,state?'secondary':'primary')+(read(ROOM)?act('Retomar sala online','resume-room','',busy,'secondary'):'')+'</div><span class="home-foot">Uma campanha de fantasia · 1–4 aventureiros</span></section><div class="home-cast">'+['guerreiro','mago','barbaro'].map(id=>img('hero',id,'home-hero',classes[id].name)).join('')+'</div></main>';
}
function roster(){
 return '<main class="setup-screen"><div class="setup-heading">'+act('←','home','',false,'back')+'<div><h1>Seus aventureiros</h1><p>Escolha um personagem ou crie um novo.</p></div></div><div class="roster-grid">'+profiles.map((p,i)=>'<div class="slot '+(selectedSlot===i?'selected':'')+'">'+(p?act(img('hero',p.classId,'slot-art',p.name,p.appearance)+'<div class="slot-name"><b>'+esc(p.name)+'</b><small>'+classes[p.classId].name+'</small></div>','select-slot','data-slot="'+i+'"',false,'slot-pick')+act('Editar','edit-slot','data-slot="'+i+'"',false,'edit-slot'):act('<span class="plus">+</span><span>Novo personagem</span>','edit-slot','data-slot="'+i+'"',false,'empty-slot'))+'</div>').join('')+'</div><div class="setup-foot">'+act('Continuar','world','',!profile(),'primary')+'</div></main>';
}
function edit(){
 const c=classes[selectedClass];return '<main class="setup-screen"><div class="setup-heading">'+act('←','roster','',false,'back')+'<div><h1>Seu personagem</h1><p>Nome e classe do aventureiro</p></div></div><form id="profile" class="editor"><div class="editor-preview">'+img('hero',selectedClass,'preview-art',c.name,selectedAppearance)+'<div class="preview-label"><b>'+c.name+'</b><small>'+c.hp+' PV · '+c.energy+' '+c.resource+'</small></div></div><div class="editor-controls"><label>Nome<input name="name" maxlength="32" placeholder="'+(selectedClass==='barbaro'?'Brutus':'Nome do aventureiro')+'" value="'+esc(profileName)+'" required></label><div class="appearance-picker">'+act('Masculino','appearance','data-id="masculine"',false,selectedAppearance==='masculine'?'selected':'')+act('Feminino','appearance','data-id="feminine"',false,selectedAppearance==='feminine'?'selected':'')+'</div><div class="class-picker">'+Object.entries(classes).map(([id,d])=>act(img('hero',id,'class-art',d.name,selectedAppearance)+'<span>'+d.name+'</span>','class','data-id="'+id+'"',false,'class-option '+(id===selectedClass?'selected':''))).join('')+'</div><div class="compact-stats">'+['Vigor','Agilidade','Investigação','Influência'].map((label,i)=>'<span>'+label+' <b>+'+c.stats[i]+'</b></span>').join('')+'</div><button class="primary" type="submit">Salvar personagem</button></div></form></main>';
}
function world(){
 const p=profile();return '<main class="world-screen">'+locationArt('porto','home-art')+'<div class="home-shade"></div><section class="world-card"><div class="world-portrait">'+img('hero',p.classId,'world-hero',p.name,p.appearance)+'<div><b>'+esc(p.name)+'</b><small>'+classes[p.classId].name+'</small></div></div><h1>Os Sinos de Âmbar</h1><p>'+esc(campaign.premise)+'</p><div class="world-actions">'+act('Jogar solo','start-solo','',busy,'primary')+act('Criar sala online','create-room','',busy)+act('Entrar em uma sala','join-menu','',busy)+act('← Personagens','roster','',false,'quiet')+'</div></section></main>';
}
function lobby(){
 const s=remote.game;return '<main class="setup-screen lobby"><div class="setup-heading">'+act('←','leave','',false,'back')+'<div><h1>Sala de espera</h1><p>'+s.party.length+'/4 aventureiros</p></div></div><section class="lobby-card"><label>Convite da sala<input readonly value="'+esc(inviteFor(room))+'"></label>'+act('Copiar convite','copy','',false,'primary')+'<div class="lobby-players">'+s.party.map(h=>'<div>'+img('hero',h.classId,'portrait',h.name,h.appearance)+'<b>'+esc(h.name)+'</b><small>'+classes[h.classId].name+'</small></div>').join('')+'</div>'+act(remote.host===room.player?'Iniciar aventura':'Aguardando anfitrião','start-room','',remote.host!==room.player||busy,'primary')+'</section></main>';
}
const category={narrador:'Narrador',dado:'Teste',fala:'Diálogo',missao:'Missão',combate:'Combate',sistema:'Sistema',acao:'Ação'};
function storyPages(s){
 // Present only the latest playable narrative page, not a wall of logs.
 const pages=[];let text=[],kind='narrador',speaker='Narrador';
 for(const l of s.log){
  if(l.kind==='dado'||l.kind==='sistema'||l.kind==='missao')continue;
  if(text.length)pages.push({text:text.join(' '),kind,speaker});
  kind=l.kind;speaker=category[kind]||'Narrador';let line=l.text;
  if(kind==='fala'){const ix=line.indexOf(':');if(ix>0){speaker=line.slice(0,ix);line=line.slice(ix+1).trim();}}
  text=[line];
 }
 if(text.length)pages.push({text:text.join(' '),kind,speaker});
 if(aiText)pages.push({text:aiText,kind:'fala',speaker:mode==='speech'?(campaign.npcs[selectedNPC]?.name||'Mestre'):'Mestre'});
 return pages.length?pages:[{text:campaign.locations[s.location].desc,kind:'narrador',speaker:'Narrador'}];
}
function story(s){
 const pages=storyPages(s),i=Math.max(0,pages.length-1-storyOffset),p=pages[i],npc=Object.entries(campaign.npcs).find(([,n])=>n.name===p.speaker),art=npc?img('npc',npc[0],'speaker-portrait',npc[1].name):'<span class="speaker-seal">✦</span>';
 const r=s.lastRoll,roll=rollResult&&r?'<span class="roll-pill '+(r.success?'ok':'bad')+'">d20 '+r.die+' + '+r.bonus+' = '+r.total+' · '+(r.success?'Sucesso':'Falha')+'</span>':'';
 return '<section class="dialogue-card"><div class="dialogue-top">'+art+'<div class="dialogue-speaker"><b>'+esc(p.speaker)+'</b><small>'+ (p.kind==='fala'?'Diálogo':p.kind==='acao'?'Jogada':'Crônica da aventura')+'</small></div>'+roll+'<div class="page-nav">'+act('‹','prev-story','',i===0,'page-btn')+'<small>'+(i+1)+'/'+pages.length+'</small>'+act('›','next-story','',i===pages.length-1,'page-btn')+'</div></div><div class="dialogue-text">'+esc(p.text)+'</div></section>';
}
function partyStrip(s){
 return '<div class="party-strip">'+s.party.map(h=>act(img('hero',h.classId,'party-portrait',h.name,h.appearance)+'<span class="party-info"><b>'+esc(h.name)+'</b><small>Nv. '+h.level+'</small>'+meter(h.hp,h.maxHp,'hp')+meter(h.energy,h.maxEnergy,'mana')+'</span>','sheet','data-id="'+esc(h.id)+'"',false,'party-member '+(h.id===activeHero(s).id?'active':''))).join('')+(!room&&s.party.length<4&&!s.combat&&!s.ending?act('+','add-hero','',false,'add-party'):'')+'</div>';
}
function npcStrip(s){
 return '<div class="npc-strip">'+campaign.locations[s.location].npcs.map(id=>act(img('npc',id,'npc-art',campaign.npcs[id].name)+'<span>'+esc(campaign.npcs[id].name.split(' ')[0])+'</span>','target','data-id="'+id+'"',!mine()||!!s.combat||!!s.ending,'npc-chip '+(selectedNPC===id?'selected':''))).join('')+'</div>';
}
function hud(s){
 const q=questsHere(s),label=s.ending?'Campanha concluída':s.quests.q10?.status==='done'?'Desfecho':q.length?q[0].name:'Explorar uma nova rota';
 return '<div class="scene-hud"><div><span class="act-label">'+esc(campaign.acts[stage(s)-1])+' · Dia '+s.day+'</span><h1>'+esc(campaign.locations[s.location].name)+'</h1></div><span class="progress-label">'+countDone(s)+'/'+campaign.quests.length+' missões</span></div><div class="scene-tools">'+act('⌖ <span>Mapa</span>','open-map','',false,'tool')+act('▤ <span>Diário</span>','open-diary','',false,'tool')+act('♜ <span>Catálogo</span>','open-catalog','',false,'tool')+'</div><div class="objective">'+act('<span class="objective-icon">✧</span><span><small>'+(q.length?'MISSÃO ATUAL':'PRÓXIMO PASSO')+'</small><b>'+esc(label)+'</b></span><span class="chev">›</span>',s.ending?'open-diary':s.quests.q10?.status==='done'?'open-ending':q.length?'open-quests':'open-map','',false,'objective-button')+'</div>';
}
function composer(s){
 const h=activeHero(s),c=classes[h.classId],ready=mine()&&!busy&&!s.ending,loc=campaign.locations[s.location];
 if(!loc.npcs.includes(selectedNPC))selectedNPC=loc.npcs[0]||'';
 const targets=loc.npcs.map(id=>'<option value="'+id+'" '+(id===selectedNPC?'selected':'')+'>'+campaign.npcs[id].name+'</option>').join('');
 if(s.combat)return '<footer class="composer combat-composer"><div class="compose-head"><div class="active-id">'+img('hero',h.classId,'portrait',h.name,h.appearance)+'<b>'+esc(h.name)+'</b><small>'+h.hp+' PV · '+h.energy+' '+c.resource+'</small></div><span class="turn-status">Turno '+s.combat.round+'</span></div><div class="fight-buttons">'+act('Atacar','attack','',!ready,'primary')+act(esc(c.power),'power','',!ready||h.energy<2)+act('Defender','guard','',!ready)+act('Poção','potion','',!ready||!h.inventory.includes('Poção de viagem'))+'</div><small class="combat-hint">Toque em uma casa destacada para mover. Depois, ataque ou defenda.</small></footer>';
 return '<footer class="composer"><div class="compose-head"><div class="active-id">'+img('hero',h.classId,'portrait',h.name,h.appearance)+act('<b>'+esc(h.name)+'</b><small>'+h.hp+'/'+h.maxHp+' PV · '+h.energy+'/'+h.maxEnergy+' '+c.resource+'</small>','sheet','data-id="'+esc(h.id)+'"',false,'active-sheet')+'</div><div class="mode-switch">'+act('Ação','mode','data-mode="action"',false,mode==='action'?'selected':'')+act('Fala','mode','data-mode="speech"',!loc.npcs.length,mode==='speech'?'selected':'')+'</div></div><form id="composer"><div class="composer-options">'+(mode==='speech'?'<label class="inline-label">Para <select name="target" '+(!ready?'disabled':'')+'>'+targets+'</select></label>':'<label class="inline-label">Perícia <select name="skill"><option value="auto">Automática</option>'+Object.entries(skills).map(([id,n])=>'<option value="'+id+'" '+(selectedSkill===id?'selected':'')+'>'+n+' +'+h.modifiers[id]+'</option>').join('')+'</select></label>')+'<span class="turn-status">'+(!mine()?'Aguardando '+esc(h.name):busy?'Mestre interpretando…':'Seu turno')+'</span></div><div class="compose-row"><textarea name="intent" rows="1" maxlength="500" placeholder="'+(mode==='speech'?'O que você diz?':'O que seu personagem faz?')+'" '+(!ready?'disabled':'')+' required>'+esc(draft)+'</textarea><button class="send primary" type="submit" aria-label="Enviar ação ou fala" '+(!ready?'disabled':'')+'>↑</button></div></form></footer>';
}
function arena(s){
 const b=s.combat,h=activeHero(s),e=campaign.enemies[b.enemy.id],p=b.positions[h.id];
 return '<div class="battle-wrap"><div class="enemy-banner">'+img('enemy',b.enemy.id,'enemy-portrait',e.name)+'<div><b>'+esc(e.name)+'</b><small>'+b.enemy.hp+'/'+b.enemy.maxHp+' PV · Defesa '+e.def+'</small>'+meter(b.enemy.hp,b.enemy.maxHp,'hp')+'</div></div><div class="arena">'+Array.from({length:24},(_,i)=>{const x=i%6,y=Math.floor(i/6),victim=s.party.find(o=>o.hp>0&&b.positions[o.id]?.x===x&&b.positions[o.id]?.y===y),enemy=b.enemy.x===x&&b.enemy.y===y,dd=Math.abs(x-p.x)+Math.abs(y-p.y),can=mine()&&!b.moved&&dd>0&&dd<=2&&!victim&&!enemy;return act(enemy?img('enemy',b.enemy.id,'cell-art',e.name):victim?img('hero',victim.classId,'cell-art',victim.name,victim.appearance):'<span>·</span>','move','data-x="'+x+'" data-y="'+y+'" aria-label="'+(enemy?esc(e.name):victim?esc(victim.name):'Casa '+x+','+y)+'"',!can,'cell '+(enemy?'foe':victim?'ally':can?'reachable':''))}).join('')+'</div></div>';
}
function game(){
 const s=current();return '<main class="game-screen"><div class="scene">'+locationArt(s.location)+'<div class="scene-shade"></div>'+hud(s)+partyStrip(s)+(s.combat?arena(s):npcStrip(s))+'</div>'+story(s)+composer(s)+'</main>';
}
function mapView(s){
 const l=campaign.locations[s.location];return '<div class="map-art"><img src="'+mapArt+'" alt="Mapa ilustrado de Véspera">'+Object.entries(campaign.locations).map(([id,v])=>{const known=accessible(s,id),can=l.routes.includes(id)&&known&&mine()&&!s.combat&&!s.ending;return act(known?v.icon:'?','travel','data-id="'+id+'" style="left:'+v.x+'%;top:'+v.y+'%" title="'+esc(known?v.name:'Local não descoberto')+'"',!can,'map-pin '+(id===s.location?'here':known?'known':'unknown'))}).join('')+'</div><div class="map-legend"><b>'+esc(l.name)+'</b><span>Escolha uma rota</span></div><div class="route-list">'+l.routes.filter(id=>accessible(s,id)).map(id=>act(esc(campaign.locations[id].name),'travel','data-id="'+id+'"',!mine()||!!s.combat||!!s.ending,'route')).join('')+(!l.routes.some(id=>accessible(s,id))?'<p>Complete a missão local para desbloquear caminhos.</p>':'')+'</div>';
}
function diary(s){return '<div class="diary-summary"><b>'+countDone(s)+'/10 missões</b><span>'+s.clues.length+' pistas</span><span>Dia '+s.day+'</span></div>'+campaign.acts.map((a,i)=>'<h3>'+esc(a)+'</h3>'+campaign.quests.filter(q=>q.act===i+1).map(q=>{const st=status(s,q);return '<div class="diary-row"><span class="status-icon '+st+'">'+({done:'✓',available:'!',combat:'⚔',locked:'·'}[st])+'</span><div><b>'+esc(st==='locked'?'Missão não descoberta':q.name)+'</b><small>'+esc(st==='locked'?'Complete as missões anteriores':campaign.locations[q.loc].name+' · '+({done:'Concluída',available:'Disponível',combat:'Em combate'}[st]))+'</small></div></div>'}).join('')).join('')+'<h3>Pistas</h3><div class="clues">'+(s.clues.length?s.clues.map(x=>'<span>◇ '+esc(x)+'</span>').join(''):'Nenhuma pista registrada.')+'</div><h3>Histórico</h3>'+s.log.slice().reverse().map(l=>'<div class="history-row"><small>Dia '+l.day+' · '+(category[l.kind]||'Registro')+'</small><p>'+esc(l.text)+'</p></div>').join('')}
function questMenu(s){const q=questsHere(s);return q.length?q.map(q=>'<article class="mission"><div class="mission-head">'+img('npc',q.npc,'portrait',campaign.npcs[q.npc].name)+'<div><small>'+esc(campaign.npcs[q.npc].name)+'</small><h3>'+esc(q.name)+'</h3></div></div><p>'+esc(q.brief)+'</p>'+q.choices.map((c,i)=>act('<b>'+esc(c.label)+'</b><small>'+esc(skills[c.skill])+' · '+(c.dc>20?'Combate':'ND '+c.dc)+'</small>','prepare-quest','data-id="'+q.id+'" data-choice="'+i+'"',!mine()||busy,'choice')).join('')+'<small>+'+q.xp+' XP · '+q.gold+' moedas</small></article>').join(''):'<p>Não há missões neste local.</p>'}
function sheet(s,id){
 const h=s.party.find(p=>p.id===id)||activeHero(s),c=classes[h.classId];return '<div class="sheet-top">'+img('hero',h.classId,'sheet-art',h.name,h.appearance)+'<div><h3>'+esc(h.name)+'</h3><p>'+c.name+' · Nv. '+h.level+'</p><div class="stats-line"><span>Vida</span><b>'+h.hp+'/'+h.maxHp+'</b></div>'+meter(h.hp,h.maxHp,'hp')+'<div class="stats-line"><span>'+c.resource+'</span><b>'+h.energy+'/'+h.maxEnergy+'</b></div>'+meter(h.energy,h.maxEnergy,'mana')+'<small>'+h.xp+' XP · ◈ '+h.gold+'</small></div></div><h3>Perícias</h3><div class="sheet-stats">'+Object.entries(h.modifiers).map(([id,v])=>'<span>'+skills[id]+' <b>+'+v+'</b></span>').join('')+'</div><h3>Equipamento e habilidade</h3><p>'+esc(h.inventory.join(' · '))+'</p><p>'+esc(c.power)+' · custo 2 '+c.resource+'</p><div class="sheet-actions">'+act('Descansar','rest','',!mine()||!!s.combat||!!s.ending)+act('Usar poção','potion','',!mine()||!!s.ending||!activeHero(s).inventory.includes('Poção de viagem'))+'</div>';
}
function catalog(s){
 return '<h3>NPCs conhecidos</h3><div class="catalog-grid">'+Object.entries(campaign.npcs).filter(([id])=>s.visited.some(l=>campaign.locations[l].npcs.includes(id))).map(([id,n])=>'<article>'+img('npc',id,'catalog-art',n.name)+'<b>'+esc(n.name)+'</b><small>'+esc(n.role)+'</small><p>'+esc(n.motivation)+'</p></article>').join('')+'</div><h3>Bestiário</h3><div class="catalog-grid">'+Object.entries(campaign.enemies).map(([id,e])=>'<article>'+img('enemy',id,'catalog-art',e.name)+'<b>'+esc(e.name)+'</b><small>'+e.hp+' PV · Defesa '+e.def+'</small><p>'+esc(e.desc)+'</p></article>').join('')+'</div><h3>Facções</h3>'+Object.entries(campaign.factions).map(([id,f])=>'<article class="faction"><b>'+f.icon+' '+f.name+'</b><p>'+f.description+'</p><small>Reputação '+s.rep[id]+'</small>'+act(s.membership===id?'Juramento ativo':'Jurar compromisso','faction','data-id="'+id+'"',!!s.membership||s.rep[id]<2||!mine()||!!s.combat||!!s.ending)+'</article>').join('');
}
function ending(s){const total=Object.values(s.rep).reduce((a,b)=>a+b,0);return s.ending?'<h3>'+campaign.endings.find(e=>e.id===s.ending).name+'</h3><p>'+campaign.endings.find(e=>e.id===s.ending).desc+'</p>':campaign.endings.map(e=>act('<b>'+e.name+'</b><small>'+e.desc+'</small>','end','data-id="'+e.id+'"',!mine()||total<e.need,'choice')).join('')}
function settings(){return '<form id="keyform"><label>Chave Groq (opcional)<input name="key" type="password" placeholder="gsk_..." value="'+esc(read(KEY)||'')+'"></label><p class="hint">Somente para narração solo. A chave fica neste navegador.</p><button class="primary" type="submit">Salvar</button></form><div class="setting-items">'+(current()?act('Exportar progresso','export'):'')+(!room?'<label class="import-label">Importar progresso<input id="fileimport" type="file" accept=".json,application/json"></label>':'')+(room?act('Copiar convite','copy')+act('Voltar ao início','leave'):act('Menu inicial','home'))+'</div>'}
function rollView(){
 if(!pending)return '<p>Nenhum teste pendente.</p>';
 const s=current(),h=activeHero(s),p=pending;
 return '<div class="roll-box"><small>'+esc(h.name)+'</small><h3>'+esc(p.label)+'</h3><div class="die '+(rolling?'rolling':'')+'"><span>20</span></div><div class="roll-details"><span>'+esc(skills[p.skill])+' <b>+'+(h.modifiers[p.skill]+Math.floor((h.level-1)/2))+'</b></span><span>ND <b>'+p.dc+'</b></span></div>'+act(rolling?'Rolando…':'Rolar d20','confirm-roll','',rolling||busy||!mine(),'primary roll-button')+'</div>';
}
function modal(){
 if(!overlay)return '';
 const s=current(),kind=overlay.kind;let title='',body='',wide=false;
 if(kind==='map'){title='Mapa de Véspera';body=mapView(s);wide=true}
 else if(kind==='diary'){title='Diário da campanha';body=diary(s)}
 else if(kind==='catalog'){title='Catálogo de Véspera';body=catalog(s);wide=true}
 else if(kind==='quests'){title='Missões disponíveis';body=questMenu(s)}
 else if(kind==='sheet'){title='Ficha do aventureiro';body=sheet(s,overlay.id)}
 else if(kind==='ending'){title='O destino de Véspera';body=ending(s)}
 else if(kind==='settings'){title='Configurações';body=settings()}
 else if(kind==='roll'){title='Teste de habilidade';body=rollView()}
 else if(kind==='join'){title='Entrar em uma sala';body='<form id="joinform"><label>Convite completo<input name="invite" value="'+esc(joinCode)+'" placeholder="MRP-..." required></label><button type="submit" class="primary" '+(busy?'disabled':'')+'>Entrar</button></form>'}
 else if(kind==='add'){title='Adicionar aliado';body='<form id="addform"><label>Nome<input name="name" maxlength="32" required></label><label>Classe<select name="classId">'+Object.entries(classes).map(([id,c])=>'<option value="'+id+'">'+c.name+'</option>').join('')+'</select></label><label>Visual<select name="appearance"><option value="masculine">Masculino</option><option value="feminine">Feminino</option></select></label><button class="primary" type="submit">Adicionar</button></form>'}
 return '<div class="overlay"><section class="modal '+(wide?'wide-modal':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="modal-head"><h2>'+title+'</h2>'+act('×','close','aria-label="Fechar"',rolling,'close')+'</div><div class="modal-body">'+body+'</div></section></div>';
}
function render(){
 const was=document.activeElement?.getAttribute('name'),oldScroll=root.querySelector('.modal-body')?.scrollTop||0;
 root.innerHTML=nav()+(screen==='home'?home():screen==='roster'?roster():screen==='edit'?edit():screen==='world'?world():screen==='lobby'?lobby():game())+modal()+(notice?'<div role="status" class="toast">'+esc(notice)+act('×','dismiss','',false,'close')+'</div>':'');
 const scroll=root.querySelector('.modal-body');if(scroll)scroll.scrollTop=oldScroll;
 if(was==='intent'&&!overlay&&screen==='game'&&document.activeElement!==root.querySelector('[name="intent"]')){ /* don't steal mobile focus after render */ }
}
function notify(text){notice=text;render()}
function open(kind,id){overlay={kind,id};render()}
function clearOverlay(){overlay=null;pending=null;render()}
function toHome(){room=null;remote=null;screen='home';overlay=null;pending=null;busy=false;render()}
function initGame(){screen='game';draft='';mode='action';selectedNPC='';selectedSkill='auto';rollResult=null;storyOffset=0;overlay=null;aiText='';render()}
function chosenSkill(text){
 if(selectedSkill!=='auto')return selectedSkill;
 const t=text.toLowerCase();
 if(/investig|examin|procur|analis|decifr|ler|estud/.test(t))return 'investigar';
 if(/ouvir|observ|perceb|escut|enxerg/.test(t))return 'percepcao';
 if(/convenc|negoci|persuad|ameaç|dialog|convers/.test(t))return 'influencia';
 if(/esquiv|salt|correr|corr|furtiv|escond/.test(t))return 'agilidade';
 if(/empurr|levant|quebr|forç|atac|arrast/.test(t))return 'vigor';
 if(/abrir|desarm|travar|manipul/.test(t))return 'destreza';
 return 'investigar';
}
async function dispatch(action,{close=true,renderAfter=true}={}){
 if(busy)return false;busy=true;try{
  if(room){remote=await roomAction(room,action);}
  else{state=reduce(state,action);if(!save(LOCAL,state))notice='O navegador não conseguiu salvar; exporte o progresso.';}
  storyOffset=0;aiText='';rollResult=['quest','free','attack'].includes(action.type);
  if(close){overlay=null;pending=null;}
  return true;
 }catch(e){notice=e.message;return false;}finally{busy=false;if(renderAfter)render();}
}
async function narrative(intent,opts){
 const key=read(KEY);if(room||!key)return;
 const snapshot=state,revision=snapshot?.revision;if(!snapshot)return;
 try{const result=await narrate(key,snapshot,intent,opts.mode==='speech'?null:snapshot.lastRoll,opts);if(!room&&state?.revision===revision&&screen==='game'){aiText=result;storyOffset=0;render();}}
 catch(e){notice=e.message+' A jogada foi registrada.';render();}
}
async function beginRoom(join=false,invite=''){
 if(!profile()||busy)return;busy=true;render();try{
  const p=profile(),result=join?await joinRoom(invite,p.name,p.classId,read(ROOM),p.appearance):await createRoom(p.name,p.classId,p.appearance);
  room=result.room;remote=result.data;save(ROOM,room);overlay=null;screen=remote.started?'game':'lobby';storyOffset=0;aiText='';
 }catch(e){notice=e.message;}finally{busy=false;render();}
}
root.addEventListener('input',e=>{
 if(e.target.name==='intent')draft=e.target.value;
 if(e.target.name==='name'&&screen==='edit')profileName=e.target.value;
 if(e.target.name==='invite')joinCode=e.target.value;
});
root.addEventListener('change',async e=>{
 if(e.target.name==='skill')selectedSkill=e.target.value;
 if(e.target.name==='target')selectedNPC=e.target.value;
 if(e.target.id==='fileimport'){try{const s=JSON.parse(await e.target.files[0].text());if(!validSave(s))throw Error('Arquivo incompatível.');state=s;save(LOCAL,s);room=null;remote=null;initGame();}catch(err){notify(err.message)}}
});
root.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b||b.disabled)return;const a=b.dataset.action,id=b.dataset.id;
 if(a==='home'){toHome();return}
 if(a==='roster'){screen='roster';overlay=null;render();return}
 if(a==='select-slot'){selectedSlot=Number(b.dataset.slot);render();return}
 if(a==='edit-slot'){editingSlot=Number(b.dataset.slot);const p=profiles[editingSlot];profileName=p?.name||'';selectedClass=p?.classId||'guerreiro';selectedAppearance=p?.appearance||'masculine';screen='edit';render();return}
 if(a==='appearance'){selectedAppearance=id;render();return}
 if(a==='class'){selectedClass=id;render();return}
 if(a==='world'){if(profile()){screen='world';render();}return}
 if(a==='start-solo'){if(state&&!confirm('Substituir a campanha solo existente? Exporte seu progresso antes.'))return;state=newGame(createCharacter(profile().name,profile().classId,undefined,profile().appearance));save(LOCAL,state);initGame();return}
 if(a==='resume-solo'){if(state){room=null;remote=null;initGame()}return}
 if(a==='create-room'){await beginRoom();return}
 if(a==='join-menu'){open('join');return}
 if(a==='resume-room'){busy=true;try{let r=read(ROOM),result=await openRoom(r);if(!result.data.members.includes(r.player))throw Error('Participante não reconhecido.');room=r;remote=result.data;screen=remote.started?'game':'lobby';storyOffset=0;overlay=null;}catch(err){notice=err.message;}finally{busy=false;render()}return}
 if(a==='start-room'){if(await dispatch({type:'start'}))initGame();return}
 if(a==='leave'){toHome();return}
 if(a==='copy'){try{await navigator.clipboard.writeText(inviteFor(room));notify('Convite copiado.')}catch{notify('Copie o convite manualmente.')}return}
 if(a==='settings'){open('settings');return}
 if(a==='close'){clearOverlay();return}
 if(a==='dismiss'){notice='';render();return}
 if(a==='open-map'||a==='open-diary'||a==='open-catalog'||a==='open-quests'||a==='open-ending'){open(a.slice(5));return}
 if(a==='sheet'){open('sheet',id);return}
 if(a==='add-hero'){open('add');return}
 if(a==='prev-story'){storyOffset++;render();return}
 if(a==='next-story'){storyOffset=Math.max(0,storyOffset-1);render();return}
 if(a==='mode'){mode=b.dataset.mode;render();return}
 if(a==='target'){selectedNPC=id;mode='speech';render();return}
 if(a==='prepare-quest'){const q=questsById[id],choice=Number(b.dataset.choice),c=q.choices[choice];if(c.dc>20){await dispatch({type:'quest',id,choice});return;}pending={action:{type:'quest',id,choice},label:c.label,skill:c.skill,dc:c.dc};open('roll');return}
 if(a==='confirm-roll'&&pending&&!rolling&&!busy){
  rolling=true;render();const p=pending;await new Promise(r=>setTimeout(r,450));rolling=false;const ok=await dispatch(p.action);
  if(ok&&p.action.type==='free'){const intent=p.action.text;draft='';render();await narrative(intent,{mode:'action'});}return;
 }
 if(a==='export'){const s=current();if(!s)return;const blob=new Blob([JSON.stringify(s,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='MasterRolePlay-save.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
 const commands={travel:{type:'travel',to:id},rest:{type:'rest'},potion:{type:'potion'},faction:{type:'joinFaction',id},move:{type:'move',x:Number(b.dataset.x),y:Number(b.dataset.y)},attack:{type:'attack'},power:{type:'attack',power:true},guard:{type:'guard'},end:{type:'ending',id}};
 if(commands[a]){await dispatch(commands[a]);return}
});
root.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,d=new FormData(f);
 if(f.id==='profile'){const name=String(d.get('name')).trim();if(!name||name.length>32)return;profiles[editingSlot]={name,classId:selectedClass,appearance:selectedAppearance};selectedSlot=editingSlot;save(PROFILES,profiles);screen='roster';render();return}
 if(f.id==='joinform'){await beginRoom(true,String(d.get('invite')));return}
 if(f.id==='keyform'){save(KEY,String(d.get('key')).trim());clearOverlay();notify('Configuração salva no navegador.');return}
 if(f.id==='addform'){try{await dispatch({type:'addHero',hero:createCharacter(String(d.get('name')),String(d.get('classId')),undefined,String(d.get('appearance')))});}catch(e){notify(e.message)}return}
 if(f.id==='composer'){
  const text=String(d.get('intent')).trim();if(!text||!mine())return;draft=text;
  if(mode==='speech'){const target=String(d.get('target'));const ok=await dispatch({type:'speak',text,npc:target});if(ok){draft='';render();await narrative(text,{mode:'speech',target});}}
  else{selectedSkill=String(d.get('skill'));const skill=chosenSkill(text);pending={action:{type:'free',text,skill},label:text,skill,dc:12};open('roll');}
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay&&!rolling)clearOverlay()});
setInterval(async()=>{if(!room||busy||rolling||polling||overlay||document.activeElement?.matches('input,textarea,select'))return;polling=true;const target=room;try{const result=await openRoom(target);if(room!==target||busy)return;const changed=result.data.game.revision!==remote.game.revision||result.data.started!==remote.started;if(changed){const start=!remote.started&&result.data.started;remote=result.data;storyOffset=0;aiText='';if(start)initGame();else render();}}catch(e){notice='Conexão interrompida. Tentando reconectar…';}finally{polling=false;}},3000);
render();
