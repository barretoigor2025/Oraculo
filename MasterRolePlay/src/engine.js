import {culturalEquipment,culturalAbilities} from './cultures.js?v=20261230-6';
import {openQuests,arrivalLeads,revealLead} from './leads.js?v=20261229-7';
import {campaign,questsById} from './campaign.js?v=20261229-7';
import {archetypes,abilityCost,abilityAvailable,validBuild,validTalents,finalAttributes,modifier,talentEffects,canLearn} from './rules.js?v=20261229-8';
import {participant,readTarget,npcPublicName,learnNpcName,isNameQuestion,maskNpcNames} from './dialogue.js?v=20261229-7';
import {playerIntent,attemptText,ordinaryOutcome,instrumentAction,instrumentState,applyInstrumentAction,restoreSceneObjects,canHeroPickInstrument,applyQuestObjectOutcome} from './actions.js?v=20261229-7';
import {validatePlan,resolvedWitnesses,skillModifier,skillBase,officialRoll,sequenceVerdict} from './adjudication.js?v=20261229-7';
export const skills={vigor:'Vigor',agilidade:'Agilidade',investigar:'Investigação',influencia:'Influência',forca:'Força',destreza:'Destreza',vitalidade:'Vitalidade',inteligencia:'Inteligência',percepcao:'Percepção',carisma:'Carisma',atletismo:'Atletismo',acrobacia:'Acrobacia',furtividade:'Furtividade'};
export const classes={
 guerreiro:{name:'Guerreiro',icon:'⚔',stats:[4,2,1,2],hp:30,energy:6,resource:'Estamina',power:'Golpe certeiro',damage:7,range:1,gear:['Espada','Escudo','Armadura']},
 mago:{name:'Mago',icon:'✦',stats:[1,2,4,2],hp:22,energy:8,resource:'Mana',power:'Raio de âmbar',damage:6,range:3,gear:['Cajado','Livro de runas']},
 ladrao:{name:'Ladino',icon:'†',stats:[1,4,3,1],hp:25,energy:6,resource:'Estamina',power:'Ataque furtivo',damage:6,range:1,gear:['Adagas','Capa leve']},
 arqueiro:{name:'Arqueiro',icon:'➶',stats:[1,4,3,2],hp:25,energy:6,resource:'Estamina',power:'Mira precisa',damage:6,range:4,gear:['Arco','Aljava']},
 novico:{name:'Noviço',icon:'✚',stats:[1,2,3,4],hp:26,energy:8,resource:'Mana',power:'Cura',damage:5,range:2,gear:['Cajado','Amuleto ritual']},
 barbaro:{name:'Bárbaro',icon:'⚒',stats:[4,3,1,1],hp:34,energy:8,resource:'Estamina',power:'Investida',damage:8,range:1,gear:['Machado','Couro reforçado']}
};
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function characterStats(classId,build){
 const c=classes[classId],values=build?finalAttributes(build):[...archetypes[classId].attributes];
 const [str,con,dex,int,wis,cha]=values.map(modifier),baseCon=modifier(archetypes[classId].attributes[1]);
 const mod={vigor:Math.max(str,con),agilidade:dex,investigar:Math.max(int,wis),influencia:cha,forca:str,destreza:dex,vitalidade:con,inteligencia:int,percepcao:wis,carisma:cha};
 for(const k of build?.trained||[])if(Object.hasOwn(mod,k))mod[k]+=2;
 for(const [skill,base] of Object.entries(skillBase))mod[skill]=mod[base]+(build?.trained.includes(skill)&&!build.trained.includes(base)?2:0);
 const fx=talentEffects(classId,build?[build.talent]:[]),resourceIndex=classId==='mago'?3:classId==='novico'?4:1;
 const hp=Math.max(1,c.hp+(build?2*(con-baseCon):0)+fx.hp),energy=Math.max(2,c.energy+(build?modifier(values[resourceIndex])-modifier(archetypes[classId].attributes[resourceIndex]):0)+fx.energy);
 return {attributes:values,modifiers:mod,hp,energy};
}
export function createCharacter(name,classId,id=crypto.randomUUID(),appearance='masculine',build=null){
 const c=classes[classId]; if(!c||typeof name!=='string'||!name.trim()||name.length>32)throw Error('Ficha inválida.');
 if(build&&!validBuild(classId,build))throw Error('Distribua todos os pontos, treine duas perícias e escolha um talento de nível 1.');
 const {attributes,modifiers,hp,energy}=characterStats(classId,build);
 return {id,name:name.trim(),classId,appearance:appearance==='feminine'?'feminine':'masculine',attributes,race:build?.race||'humano',...(build?{build:structuredClone(build),talents:[build.talent]}:{talents:[]}),dailyUsed:false,level:1,xp:0,hp,maxHp:hp,energy,maxEnergy:energy,modifiers,
 inventory:[...culturalEquipment(classId,build?.race||'humano',c.gear,{starter:true}),'Poção de viagem'],gold:20};
}
export function newGame(hero){
 return {schema:1,campaign:campaign.id,party:[hero],turn:0,location:campaign.start,visited:[campaign.start],quests:{},hunts:{},clues:[],rep:{vigilia:0,tecelas:0,caravanas:0},membership:null,day:1,npcNames:{},sceneObjects:{instrumento:{holder:null,location:'porto'}},log:[
 ...campaign.opening.map((intro,index)=>({day:1,revision:0,location:campaign.start,kind:'narrador',text:intro.text,intro:{title:intro.title,scene:intro.scene,index,total:campaign.opening.length}})),
 {day:1,revision:0,location:campaign.start,kind:'narrador',text:campaign.openingIncident,openingIncident:true}
 ],combat:null,lastRoll:null,ending:null,revision:0};
}
export const activeHero=s=>s.party[s.turn%s.party.length];
export const stage=s=>s.quests.q08?.status==='done'?3:s.quests.q04?.status==='done'?2:1;
export const status=(s,q)=>s.quests[q.id]?.status||(q.requires.every(id=>s.quests[id]?.status==='done')?'available':'locked');
export const accessible=(s,loc)=>!!campaign.locations[loc]&&(s.visited.includes(loc)||campaign.quests.some(q=>q.loc===loc&&status(s,q)!=='locked'));
function addLog(s,kind,text,meta={}){if(!(['fala','acao'].includes(kind)&&meta.actor?.kind==='hero')){text=maskNpcNames(s,text);if(typeof meta.body==='string')meta={...meta,body:maskNpcNames(s,meta.body)};}s.log.push({day:s.day,location:s.location,kind,text,revision:s.revision+1,...meta}); if(s.log.length>160)s.log.shift();}
function rememberScene(s,h,action,ok,plan=null){
 const body=action.text.trim(),normalized=body.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const aggressive=plan?plan.incident==='assault':/\b(ataco|atacar|agredir|agrido|golpeio|golpear|soco|chuto|espanco|apunhalo|esfaqueio|matar|mato|bater|acertar|dou|solto|lanco|disparo|conjuro)\b/.test(normalized)&&/\b(cajado|cabeca|pessoa|homem|mulher|cara|magia|feitico|fogo|espada|machado|martelo|soco|npc|guarda|maira|olmo)\b/.test(normalized);
 const witnesses=plan?.witnesses??campaign.locations[s.location].npcs;
 s.npcMemory??={};s.incidents??=[];
 const event={day:s.day,location:s.location,revision:s.revision+1,hero:h.id,text:body,success:ok,aggressive,witnesses:[...witnesses]};
 for(const id of witnesses){const m=s.npcMemory[id]??={attitude:0,events:[]};m.events.push(event);m.events=m.events.slice(-30);if(aggressive)m.attitude=clamp(m.attitude-2,-20,20);}
 if(!aggressive||!witnesses.length)return;
 s.incidents.push(event);s.incidents=s.incidents.slice(-40);s.rep.vigilia=clamp(s.rep.vigilia-1,0,20);
 addLog(s,'narrador','A tentativa de agressão chama atenção. Testemunhas alertam a guarda local.',{actor:heroRef(h),body:'Agressão pública registrada.'});
 const e=campaign.enemies.guarda_local;s.combat={quest:null,incident:true,enemy:{id:'guarda_local',hp:e.hp,maxHp:e.hp,x:2,y:1},positions:Object.fromEntries(s.party.map((p,i)=>[p.id,{x:0,y:i}])),moved:false,round:1,used:{}};
 addLog(s,'combate','A guarda local intervém. Um confronto começou.');
}
function advance(s){s.turn=(s.turn+1)%s.party.length}
const heroRef=h=>participant('hero',h.id);
const npcRef=id=>participant('npc',id);
const enemyRef=id=>participant('enemy',id);
const speech=(s,from,to,name,body)=>{
 const actorName=from.kind==='npc'?npcPublicName(s,from.id):name,recipientName=to.kind==='npc'?npcPublicName(s,to.id):s.party.find(h=>h.id===to.id)?.name;
 const reveal=from.kind==='npc'?learnNpcName(s,from.id,body,s.revision+1):null;
 addLog(s,'fala',actorName+': '+body,{actor:from,recipient:to,body,actorName,recipientName,...(reveal?{nameRevealed:reveal.name,previousNpcName:reveal.previous}: {})});
};
function logRoll(s,r){s.lastRoll=r;addLog(s,'dado',r.hero+' · '+skills[r.skill]+' · '+r.die+' + '+r.bonus+' = '+r.total+' / '+r.dc+' · '+(r.success?'Sucesso':'Falha'),{roll:{...r}});}
function check(s,h,skill,dc,rng,extra=0,attack=false){const r=officialRoll(h,skill,dc,rng,extra,attack);logRoll(s,r);return r.success}
function logSequence(s,sequence){for(const r of sequence.results)if(r.roll)logRoll(s,r.roll);}
function grant(s,q,choice,success){
 s.quests[q.id]={status:'done',outcome:success?'success':'cost',choice:choice.label,day:s.day};if(!s.clues.includes(q.clue))s.clues.push(q.clue);
 s.rep[choice.faction]=clamp(s.rep[choice.faction]+(success?2:1),0,20);
 for(const h of s.party){h.xp+=q.xp;h.gold+=q.gold;const level=1+Math.floor(h.xp/250);if(level>h.level){h.maxHp+=(level-h.level)*3;h.hp=h.maxHp;h.maxEnergy+=level-h.level;h.energy=h.maxEnergy;h.level=level;addLog(s,'sistema',h.name+' avançou ao nível '+level+'.');}}
 addLog(s,'missao',q.name+' concluída. Pista: '+q.clue+' · +'+q.xp+' XP e '+q.gold+' moedas por herói.');const unlocked=campaign.quests.filter(x=>!s.quests[x.id]&&x.requires.includes(q.id)&&x.requires.every(id=>s.quests[id]?.status==='done'));if(unlocked.length)addLog(s,'narrador','As pistas recolhidas apontam para '+[...new Set(unlocked.map(x=>campaign.locations[x.loc].name))].join(' e ')+'. A partir daqui, vocês podem decidir aonde ir.');advance(s)
}
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const cells=()=>Array.from({length:24},(_,i)=>({x:i%6,y:Math.floor(i/6)}));
// One specification drives both the pre-roll UI and the authoritative check.
export function battleRollSpec(s,action){
 if(!s||action.type!=='attack'||!s.combat)return null;
 const h=activeHero(s),c=classes[h.classId],ability=action.ability||(action.power===true?'encounter':'basic');
 if(!['basic','encounter','daily'].includes(ability)||h.classId==='novico'&&ability!=='basic')return null;
 const skill=h.classId==='ladrao'?'destreza':c.range===1?'vigor':h.classId==='mago'?'investigar':h.classId==='novico'?'percepcao':'destreza';
 return {skill,dc:campaign.enemies[s.combat.enemy.id].def-(ability!=='basic'?2:0),bonus:skillModifier(h,skill)+Math.floor(h.level/2)+talentEffects(h.classId,h.talents).accuracy,label:culturalAbilities(h.classId,h.race||h.build?.race,archetypes[h.classId].abilities)[ability==='daily'?2:ability==='encounter'?1:0].name};
}
function startBattle(s,q,choice){
 const e=campaign.enemies[choice.enemy];
 s.combat={quest:q.id,choice:q.choices.indexOf(choice),enemy:{id:choice.enemy,hp:e.hp+4*(s.party.length-1),maxHp:e.hp+4*(s.party.length-1),x:5,y:1},positions:Object.fromEntries(s.party.map((p,i)=>[p.id,{x:0,y:i}])),moved:false,round:1,used:{}};
 s.quests[q.id]={status:'combat'};addLog(s,'combate','Encontro: '+e.name+'. Use o terreno, aproxime-se e ataque.');
}
function enemyResponse(s,rng,guard=false){
 const b=s.combat,e=campaign.enemies[b.enemy.id];const living=s.party.filter(h=>h.hp>0);
 if(!living.length)return;
 const victim=living.sort((a,c)=>dist(b.positions[a.id],b.enemy)-dist(b.positions[c.id],b.enemy))[0],p=b.positions[victim.id];
 if(dist(b.enemy,p)>e.range){
  for(let i=0;i<2;i++){const candidates=cells().filter(c=>dist(c,b.enemy)===1&&!living.some(h=>dist(c,b.positions[h.id])===0)).sort((a,c)=>dist(a,p)-dist(c,p));
   if(candidates[0]&&dist(candidates[0],p)<dist(b.enemy,p)){b.enemy.x=candidates[0].x;b.enemy.y=candidates[0].y;}else break;}
 }
 if(dist(b.enemy,p)<=e.range){
  const die=1+Math.floor(rng()*20),dc=10+Math.floor(victim.modifiers.agilidade/2)+talentEffects(victim.classId,victim.talents).defense+(guard?3:0),bonus=e.atk,total=die+bonus,success=die===20||(die!==1&&total>=dc);
  const roll={die,bonus,total,dc,skill:'ataque',hero:e.name,success};
  const meta={actor:enemyRef(b.enemy.id),recipient:heroRef(victim),roll};
  if(success){const damage=Math.max(1,e.dmg+Math.floor(rng()*3)-1-(guard?2:0));victim.hp=Math.max(0,victim.hp-damage);addLog(s,'combate',e.name+' atingiu '+victim.name+' por '+damage+' PV.',{...meta,damage,body:e.name+' atingiu '+victim.name+' e retirou '+damage+' PV.'});}
  else addLog(s,'combate',e.name+' errou o ataque contra '+victim.name+'.',{...meta,damage:0,body:e.name+' atacou '+victim.name+', mas não conseguiu acertar.'});
 }

}
function battleAdvance(s){for(let i=0;i<s.party.length;i++){advance(s);if(activeHero(s).hp>0)break;}s.combat.moved=false;s.combat.round++;}
function retreat(s){
 const q=questsById[s.combat.quest];if(q)delete s.quests[q.id];s.combat=null;s.day++;for(const p of s.party){p.hp=Math.max(1,Math.floor(p.maxHp/2));p.energy=Math.max(1,Math.floor(p.maxEnergy/2));}addLog(s,'narrador','O grupo recuou e reorganizou-se. A missão pode ser tentada novamente.');
}
function finishBattle(s){
 const b=s.combat,q=questsById[b.quest];s.combat=null;addLog(s,'combate','Vitória! O obstáculo foi superado.',{actor:heroRef(activeHero(s)),recipient:enemyRef(b.enemy.id)});
 if(q){grant(s,q,q.choices[b.choice],true);return;}
 if(b.incident){addLog(s,'narrador','A guarda foi incapacitada. A ocorrência continua registrada.');advance(s);return;}
 s.hunts??={};s.hunts[b.hunt]=true;for(const h of s.party){h.xp+=50;h.gold+=8;const lv=1+Math.floor(h.xp/250);if(lv>h.level){h.maxHp+=(lv-h.level)*3;h.maxEnergy+=lv-h.level;h.hp=h.maxHp;h.energy=h.maxEnergy;h.level=lv;}}addLog(s,'sistema','Encontro de exploração concluído. +50 XP · +8 moedas por herói.');if(b.hunt==='docas'){
 addLog(s,'narrador','O caminho até os barcos está livre. Os pescadores voltam às embarcações.');
 if(!s.quests.q01&&!s.storyHooks?.q01){
  const hero=activeHero(s),reaction='Mostra a marca úmida nas pedras do portão.',said='Olha onde a água devia estar. A mulher dos mapas tá tentando entender por que ela não subiu.';
  const body=reaction+' “'+said+'”';
  addLog(s,'fala',body,{actor:npcRef('olmo'),recipient:heroRef(hero),actorName:npcPublicName(s,'olmo'),recipientName:hero.name,dialogue:{reaction,speech:said},body,storyHook:'q01'});
  revealLead(s,'q01',s.log.at(-1));
 }
}advance(s);
}
function assert(cond,msg){if(!cond)throw Error(msg)}
export function validateCampaign(){
 const seen=new Set();for(const q of campaign.quests){assert(!seen.has(q.id),'ID duplicado');assert(campaign.locations[q.loc]&&campaign.npcs[q.npc],'Referência inválida');assert(q.requires.every(id=>seen.has(id)),'Dependência inválida');for(const c of q.choices){assert(skills[c.skill]&&campaign.factions[c.faction]&&(!c.enemy||campaign.enemies[c.enemy]),'Escolha inválida')}seen.add(q.id);}
 for(const [id,l] of Object.entries(campaign.locations)){assert(l.npcs.every(n=>campaign.npcs[n]),'NPC inválido');assert(l.routes.every(r=>campaign.locations[r]?.routes.includes(id)),'Rota sem retorno: '+id)}
 return true
}
export function validSave(s){
 try{return !!s&&s.schema===1&&s.campaign===campaign.id&&Array.isArray(s.party)&&s.party.length>=1&&s.party.length<=4&&s.party.every(h=>classes[h.classId]&&typeof h.name==='string'&&h.name.length<=32&&Number.isFinite(h.hp)&&Number.isFinite(h.maxHp)&&h.hp>=0&&h.hp<=h.maxHp&&Number.isFinite(h.energy)&&h.energy>=0&&h.energy<=h.maxEnergy&&Number.isInteger(h.level)&&h.level>=1&&(!h.build||validBuild(h.classId,h.build))&&(!h.talents||validTalents(h.classId,h.level,h.talents))&&(!h.build||h.talents?.includes(h.build.talent))&&h.modifiers&&Object.keys(skills).every(k=>Number.isFinite(skillModifier(h,k))))&&campaign.locations[s.location]&&Array.isArray(s.visited)&&s.visited.every(id=>Object.hasOwn(campaign.locations,id))&&Array.isArray(s.log)&&s.log.every(l=>typeof l.text==='string'&&typeof l.kind==='string')&&Array.isArray(s.clues)&&s.clues.every(c=>typeof c==='string')&&s.quests&&Object.keys(s.quests).every(id=>Object.hasOwn(questsById,id)&&['done','combat'].includes(s.quests[id]?.status))&&s.rep&&Object.keys(campaign.factions).every(id=>Number.isFinite(s.rep[id]))&&Number.isInteger(s.day)&&s.day>=1&&s.party.every(h=>typeof h.id==='string'&&Array.isArray(h.inventory)&&Number.isFinite(h.gold)&&Number.isFinite(h.xp)&&Number.isFinite(h.maxEnergy))&&new Set(s.party.map(p=>p.id)).size===s.party.length&&Number.isInteger(s.turn)&&s.turn>=0&&s.turn<s.party.length&&Number.isInteger(s.revision)&&(!s.combat||(questsById[s.combat.quest]||campaign.hunts[s.combat.hunt]||(s.combat.incident===true&&s.combat.enemy?.id==='guarda_local'))&&campaign.enemies[s.combat.enemy?.id]&&!!s.combat.positions)}catch{return false}
}
// Única função mutadora de jogo. Retorna cópia: não altera o estado anterior.
export function reduce(state,action,rng=Math.random){
 assert(validSave(state),'Estado inválido.');const s=structuredClone(state);restoreSceneObjects(s);for(const hero of s.party)hero.inventory=culturalEquipment(hero.classId,hero.race||hero.build?.race,hero.inventory);const h=activeHero(s);
 assert(action&&typeof action.type==='string','Ação inválida.');
 const sequence=action.directorSequence?sequenceVerdict(s,action,action.directorSequence,h):null,plan=sequence|| (action.directorPlan?validatePlan(s,action,action.directorPlan):null),live=action.live===true;
 if(action.type==='addHero'){assert(!s.combat&&!s.ending&&s.party.length<4,'Grupo indisponível.');assert(!s.party.some(p=>p.id===action.hero?.id),'Herói já existe.');const newcomer=createCharacter(action.hero.name,action.hero.classId,action.hero.id,action.hero.appearance,action.hero.build||null);s.party.push(newcomer);addLog(s,'sistema',newcomer.name+' juntou-se ao grupo.');}
 else if(action.type==='learnTalent'){assert(!s.combat&&!s.ending&&h.hp>0&&canLearn(h,action.id),'Talento indisponível. Confira nível, pré-requisito e pontos.');const old=talentEffects(h.classId,h.talents);h.talents=[...(h.talents||[]),action.id];const fx=talentEffects(h.classId,h.talents);h.maxHp+=fx.hp-old.hp;h.hp+=fx.hp-old.hp;h.maxEnergy+=fx.energy-old.energy;h.energy+=fx.energy-old.energy;addLog(s,'sistema',h.name+' aprendeu um novo talento.');}
 else if(action.type==='talk'){assert(!s.combat&&!s.ending,'Encontro em andamento.');const npc=campaign.npcs[action.npc];assert(npc&&campaign.locations[s.location].npcs.includes(action.npc),'NPC ausente.');if(!live)speech(s,npcRef(action.npc),heroRef(h),npc.name,'“'+npc.line+'”');else addLog(s,'acao',h.name+' dirige a atenção para '+npcPublicName(s,action.npc)+'.',{actor:heroRef(h),recipient:npcRef(action.npc),body:h.name+' inicia uma conversa.'});}
 else if(action.type==='speak'){
  assert(!s.combat&&!s.ending,'Diálogo indisponível.');
  const target=readTarget(s,h.id,action.target??'npc:'+action.npc);
  assert(target,'Destinatário ausente ou inválido.');
  assert(h.hp>0&&typeof action.text==='string'&&action.text.trim()&&action.text.length<=500,'Fala inválida.');
  speech(s,heroRef(h),target,h.name,'“'+action.text.trim()+'”');
  if(live){s.lastRoll=null;if(sequence){logSequence(s,sequence);const l=s.log.findLast(l=>l.kind==='fala'&&l.actor?.id===h.id);l.adjudication=sequence;l.roll=sequence.results.length===1?s.lastRoll:null;}else if(plan?.mode==='test'){check(s,h,plan.skill,plan.dc,rng);const l=s.log.findLast(l=>l.kind==='fala'&&l.actor?.id===h.id);l.roll={...s.lastRoll};}if(target.kind==='npc')advance(s);else s.turn=s.party.findIndex(p=>p.id===target.id);}
  else
  if(target.kind==='npc'){
   const n=campaign.npcs[target.id];
   const request=action.text.trim().toLocaleLowerCase('pt-BR');
   const reply=isNameQuestion(action.text)?'Meu nome é '+n.name+'.':target.id==='maira'&&s.location==='porto'&&/instrumento|cobre|carroça|barril|ajud|carta|mapa/.test(request)?'É um instrumento de medir as marés. Caiu quando a carroça quebrou. Você o viu? Preciso recuperá-lo antes que alguém o leve.':
    target.id==='maira'&&s.location==='porto'&&/^(olá|oi|bom dia|boa tarde|boa noite|com licença)[!.,\s]*$/i.test(request)?'Olá. Desculpe a pressa. Perdi um instrumento de cobre aqui no cais. Você viu alguma coisa?':n.line;
   const object=instrumentState(s);
   const contextual=target.id==='maira'&&s.location==='porto'&&!isNameQuestion(action.text)&&/instrumento|cobre|objeto/.test(request)?(object.holder===h.id?'Você está com o meu instrumento. Posso recuperá-lo?':object.holder==='npc:maira'?'O instrumento já está comigo. Obrigada.':reply):reply;
   speech(s,target,heroRef(h),n.name,'“'+contextual+'”');advance(s);
  }else{
   // A real player controls their own reply; a directed address gives them the floor.
   s.turn=s.party.findIndex(p=>p.id===target.id);
  }
 }
 else if(action.type==='pass'){assert(!s.combat&&!s.ending&&s.party.length>1,'Não há outro jogador para passar a vez.');addLog(s,'sistema',h.name+' passou a vez.',{actor:heroRef(h),body:'Passou a vez.'});advance(s);}
 else if(action.type==='travel'){assert(!s.combat&&!s.ending,'Viagem indisponível.');assert(campaign.locations[s.location].routes.includes(action.to)&&accessible(s,action.to),'Rota ainda indisponível.');s.location=action.to;if(!s.visited.includes(action.to))s.visited.push(action.to);s.day++;addLog(s,'narrador','O grupo chegou a '+campaign.locations[s.location].name+'. '+campaign.locations[s.location].desc);for(const q of openQuests(s)){if(q.id==='q01'||s.storyHooks?.[q.id]||!arrivalLeads[q.id])continue;addLog(s,'narrador',arrivalLeads[q.id],{storyHook:q.id});revealLead(s,q.id,s.log.at(-1));}}
 else if(action.type==='hunt'){const hunt=campaign.hunts[action.id];assert(!s.combat&&!s.ending&&hunt&&hunt.loc===s.location&&!s.hunts?.[action.id]&&h.hp>0,'Encontro indisponível.');const e=campaign.enemies[hunt.enemy];s.combat={quest:null,hunt:action.id,enemy:{id:hunt.enemy,hp:e.hp+4*(s.party.length-1),maxHp:e.hp+4*(s.party.length-1),x:5,y:1},positions:Object.fromEntries(s.party.map((p,i)=>[p.id,{x:0,y:i}])),moved:false,round:1,used:{}};addLog(s,'combate',hunt.intro,{actor:heroRef(h),recipient:enemyRef(hunt.enemy)});}
 else if(action.type==='quest'){const q=questsById[action.id];assert(!s.combat&&!s.ending&&q&&q.loc===s.location&&status(s,q)==='available','Missão indisponível.');const choice=q.choices[action.choice];assert(choice,'Opção inválida.');assert(h.hp>0,'Herói incapacitado. Descanse.');if(choice.dc>20)s.lastRoll=null;const ok=choice.dc<=20&&check(s,h,choice.skill,choice.dc,rng);const actionEffect=applyQuestObjectOutcome(s,q.id,action.choice,ok);addLog(s,'narrador',ok?choice.success:choice.failure,{roll:s.lastRoll?{...s.lastRoll}:null,...(actionEffect?{actionEffect}:{})});if(!ok&&choice.enemy)startBattle(s,q,choice);else grant(s,q,choice,ok);}
 else if(action.type==='free'){
  assert(!s.combat&&!s.ending,'Ação indisponível.');
  assert(h.hp>0&&skills[action.skill]&&typeof action.text==='string'&&action.text.trim()&&action.text.length<=500,'Intenção inválida.');
  const intent=playerIntent(action.text),instrument=instrumentAction(s,action.text),item=instrumentState(s);
  assert(instrument!=='compound','Faça uma tentativa por vez: primeiro pegar o objeto; depois decida o que fazer com ele.');
  // Already resolved or absent objects cannot be obtained again by rolling.
  const blocked=instrument&&(instrument==='pickup'?!canHeroPickInstrument(s,h):item.holder!==h.id);
  let ok=false; s.lastRoll=null;
  if(!blocked){if(sequence){logSequence(s,sequence);ok=sequence.success;}else if(plan?.mode==='automatic')ok=true;else if(plan?.mode==='blocked')ok=false;else ok=check(s,h,plan?.skill||action.skill,plan?.dc||12,rng,0,plan?.incident==='assault');}
  const resolved=applyInstrumentAction(s,h,instrument,ok),observedPlan=sequence||resolvedWitnesses(plan,ok);
  const attempt=attemptText(h.name,intent),resultText=resolved?.text||(live?(plan?.mode==='blocked'?'A tentativa não é viável nas circunstâncias atuais.':sequence?.verdict==='partial'?'A tentativa teve êxito parcial.':ok?'A tentativa é bem-sucedida.':'A tentativa não produz o efeito pretendido.'):ordinaryOutcome(intent,ok));
  addLog(s,'acao',attempt+' '+resultText,{actor:heroRef(h),body:attempt,intent:action.text.trim(),resultText,roll:s.lastRoll&&(!sequence||sequence.results.length===1)?{...s.lastRoll}:null,actionEffect:resolved?.effect||null,...(plan?{adjudication:sequence||{mode:plan.mode,success:ok,witnesses:observedPlan.witnesses,incident:plan.incident}}:{})});
  rememberScene(s,h,action,ok,observedPlan);
  if(!live&&(resolved?.effect==='picked-up'||resolved?.effect==='returned')){
   const id='maira',name=npcPublicName(s,id),reply=resolved.effect==='picked-up'?'Você encontrou! Esse é meu instrumento de medir as marés. Posso recuperá-lo?':'Obrigada. É importante para mim.';
   const reaction=resolved.effect==='picked-up'?'Olha para o instrumento.':'Assente.';
   addLog(s,'fala',reaction+' “'+reply+'”',{actor:npcRef(id),recipient:heroRef(h),actorName:name,recipientName:h.name,body:reaction+' “'+reply+'”',dialogue:{reaction,speech:reply},actionReaction:true});
  }
  if(!s.combat)advance(s);
 }
 else if(action.type==='rest'){assert(!s.combat&&!s.ending,'Descanso indisponível.');s.day++;for(const p of s.party){p.hp=p.maxHp;p.energy=p.maxEnergy;p.dailyUsed=false;}addLog(s,'sistema','O grupo descansou. PV e recursos restaurados.');}
 else if(action.type==='potion'){assert(!s.ending&&h.inventory.includes('Poção de viagem'),'Sem poção.');h.inventory.splice(h.inventory.indexOf('Poção de viagem'),1);h.hp=Math.min(h.maxHp,h.hp+12);addLog(s,s.combat?'combate':'sistema',h.name+' recuperou PV com uma poção.',s.combat?{actor:heroRef(h),recipient:enemyRef(s.combat.enemy.id)}:{});if(s.combat){enemyResponse(s,rng);if(s.party.every(p=>p.hp<=0))retreat(s);else battleAdvance(s);}}
 else if(action.type==='joinFaction'){assert(!s.combat&&!s.ending&&campaign.factions[action.id]&&s.rep[action.id]>=2,'É preciso conquistar reputação.');assert(!s.membership||s.membership===action.id,'O grupo já jurou compromisso com outra facção.');s.membership=action.id;addLog(s,'sistema','O grupo jurou compromisso com '+campaign.factions[action.id].name+'.');}
 else if(action.type==='move'){const b=s.combat;assert(b&&h.hp>0&&!b.moved,'Movimento indisponível.');const dest={x:action.x,y:action.y},p=b.positions[h.id];assert(Number.isInteger(dest.x)&&Number.isInteger(dest.y)&&dest.x>=0&&dest.x<6&&dest.y>=0&&dest.y<4&&dist(p,dest)>0&&dist(p,dest)<=2,'Destino fora de alcance.');assert(dist(dest,b.enemy)>0&&!s.party.some(o=>o.id!==h.id&&o.hp>0&&dist(dest,b.positions[o.id])===0),'Casa ocupada.');b.positions[h.id]=dest;b.moved=true;addLog(s,'combate',h.name+' mudou de posição.',{actor:heroRef(h),recipient:enemyRef(b.enemy.id),body:'Mudou de posição.'});}
 else if(action.type==='attack'||action.type==='guard'){
  const b=s.combat;assert(b&&h.hp>0,'Sem confronto ativo.');const c=classes[h.classId],enemy=campaign.enemies[b.enemy.id];
  const ability=action.ability||(action.power===true?'encounter':'basic');let guard=action.type==='guard';
  if(action.type==='attack'){
   assert(['basic','encounter','daily'].includes(ability),'Habilidade inválida.');
   const special=ability!=='basic',cost=abilityCost[ability];assert(h.energy>=cost,'Recurso insuficiente.');
   assert(abilityAvailable(h,ability,b),'Poder já utilizado.');
   const healing=h.classId==='novico'&&special,fx=talentEffects(h.classId,h.talents);
   if(!healing)assert(dist(b.enemy,b.positions[h.id])<=c.range,'Inimigo fora de alcance.');
   h.energy-=cost;b.used??={};if(ability==='encounter')b.used[h.id]=true;if(ability==='daily')h.dailyUsed=true;
   const powers=culturalAbilities(h.classId,h.race||h.build?.race,archetypes[h.classId].abilities),name=powers[ability==='daily'?2:special?1:0].name;
   if(healing){const targets=ability==='daily'?s.party:[...s.party].filter(p=>p.hp>0).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,1);for(const p of targets)p.hp=Math.min(p.maxHp,p.hp+(ability==='daily'?10:12)+fx.heal);s.lastRoll=null;addLog(s,'combate',h.name+' usou '+name+' e restaurou a vida de '+targets.map(p=>p.name).join(', ')+'.',{actor:heroRef(h),recipient:enemyRef(b.enemy.id)});}
   else{const {skill,dc}=battleRollSpec(s,action);const ok=check(s,h,skill,dc,rng,fx.accuracy,true);if(ok){const dmg=c.damage+Math.floor(rng()*4)+h.level-1+fx.damage+(ability==='daily'?7+fx.dailyDamage:special?4+fx.encounterDamage:0);b.enemy.hp=Math.max(0,b.enemy.hp-dmg);addLog(s,'combate',h.name+' usou '+name+' e causou '+dmg+' de dano.',{actor:heroRef(h),recipient:enemyRef(b.enemy.id),roll:{...s.lastRoll},damage:dmg,body:h.name+' acertou '+name+' contra '+enemy.name+', causando '+dmg+' de dano.'});}else addLog(s,'combate',h.name+' errou o ataque.',{actor:heroRef(h),recipient:enemyRef(b.enemy.id),roll:{...s.lastRoll},damage:0,body:h.name+' tentou '+name+', mas '+enemy.name+' escapou do golpe.'});guard=ability==='daily'&&['guerreiro','barbaro'].includes(h.classId);}
  }else {s.lastRoll=null;addLog(s,'combate',h.name+' assumiu uma guarda defensiva.',{actor:heroRef(h),recipient:enemyRef(b.enemy.id),body:'Assumiu uma guarda defensiva.'});}
  if(b.enemy.hp===0)finishBattle(s);else{enemyResponse(s,rng,guard);if(s.party.every(p=>p.hp<=0))retreat(s);else battleAdvance(s);}
 }
 else if(action.type==='ending'){assert(!s.ending&&!s.combat&&s.quests.q10?.status==='done','O desfecho ainda não foi desbloqueado.');const ending=campaign.endings.find(e=>e.id===action.id);assert(ending&&Object.values(s.rep).reduce((a,b)=>a+b,0)>=ending.need,'Desfecho indisponível.');s.ending=ending.id;addLog(s,'narrador',ending.name+'. '+ending.desc);}
 else throw Error('Ação desconhecida.');
 for(const l of s.log)if(l.revision===s.revision+1)l.initiator=h.id;
 s.revision++;return s;
}
validateCampaign();


