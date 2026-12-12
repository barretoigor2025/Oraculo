// Guard the contract between the GM and the deterministic combat engine.
const norm=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const hostile=/\b(atac\w*|golpe\w*|soco\w*|chut\w*|ombrad\w*|flech\w*|dispar\w*|machadad\w*|facad\w*|cort\w*|rasteir\w*|voador\w*|agarr\w*|esmaga\w*|arremess\w*|lanc\w*|centelha|ating\w*|acert\w*|invest\w* contra)\b/;
const placeholder=/^(attack|neutralized|neutralizado|neutralizada|success|failure|hit|miss|ataca|atacou|ataque|golpe|defeated|derrotado|move|movement|acao|reacao)[.! ]*$/i;
export function attackIntent(context){
  return Boolean(context.initiative && context.mode!=='fala' && !context.masterTurn && hostile.test(norm(context.intent)));
}
export function namedOpponent(context,check){
  const names=(context.campaign?.fairEncounter?.formation||[]).map(e=>e.name);
  const roster=names.length?names:(context.initiative?.order||[]).filter(e=>e.kind==='enemy').map(e=>e.name);
  const live=roster.filter(name=>!context.combatants?.some(e=>e.name===name && e.life===0));
  const text=norm([context.intent,check?.stakes].join(' '));
  const matches=live.filter(name=>text.includes(norm(name)));
  return matches.length===1?matches[0]:null;
}
export function canonicalOpponent(context,check){
  const raw=check?.combat?.name;
  const names=(context.campaign?.fairEncounter?.formation||[]).map(e=>e.name);
  const roster=names.length?names:(context.initiative?.order||[]).filter(e=>e.kind==='enemy').map(e=>e.name);
  const players=[context.actor,...(context.party||[]),...(context.partySheets||[]).map(p=>p.name)].filter(Boolean);
  const isPlayer=players.some(n=>norm(n)===norm(raw));
  const instance=(context.campaign?.fairEncounter?.formation||context.initiative?.order||[]).find(e=>e.instanceId&&norm(e.instanceId)===norm(raw));
  const match=instance?.name||roster.find(n=>norm(n)===norm(raw));
  if(context.masterTurn?.kind==='enemy')return context.masterTurn.name;
  if(match&&!isPlayer)return match;
  if(roster.length)return namedOpponent(context,check);
  return isPlayer?null:raw;
}
export function combatDecision(decision,context){
  const check=decision.check;
  const enemy=context.masterTurn?.kind==='enemy';
  if(check){
    if(!check.combat && (attackIntent(context)||enemy)){
      const name=enemy?context.masterTurn.name:namedOpponent(context,check);
      if(!name)throw new Error('Ataque sem alvo definido pelo mestre.');
      const canonical=context.campaign?.fairEncounter?.formation?.find(e=>e.name===name);
      // The check already contains a physical attack and the named target; restore missing presentation metadata.
      check.combat={name,position:canonical?.position||'',height:canonical?.height||180,incoming:enemy,beast:Boolean(canonical),supporters:[],counter:false};
    }
    if(enemy && (!check.combat?.incoming || check.combat.name!==context.masterTurn.name))throw new Error('Defesa incompatível com o inimigo ativo.');
    if(check.combat){
      const name=canonicalOpponent(context,check);
      if(!name)throw new Error('Alvo inválido: escolha um inimigo presente, nunca o próprio jogador.');
      check.combat.name=name;
      const canonical=context.campaign?.fairEncounter?.formation?.find(e=>e.name===name);
      if(canonical)Object.assign(check.combat,{height:canonical.height,position:canonical.position,beast:true});
      if(typeof name!=='string'||!name.trim()||typeof check.combat.incoming!=='boolean')throw new Error('Ataque sem alvo ou direção válida.');
      if(context.combatants?.some(e=>e.name===name&&e.life===0))throw new Error('O alvo já foi neutralizado.');
    }
    return decision;
  }
  if(attackIntent(context))throw new Error('Ataque exige teste e alvo antes da resolução.');
  if(enemy && decision.resolution?.events?.some(e=>/^(attack|ataca|ataque)$/i.test(e.action?.trim())))throw new Error('Ataque inimigo exige defesa, não uma etiqueta de ação.');
  return decision;
}
export function validBattleTarget(combat,players,formation,initiative){
  if(!combat || typeof combat.name!=='string'||players.some(p=>norm(p.name)===norm(combat.name)))return false;
  const roster=formation?.length?formation:(initiative?.order||[]).filter(e=>e.kind==='enemy');
  return !roster.length||roster.some(e=>norm(e.name)===norm(combat.name));
}
export function requireNarrative(resolution,context){
  const fighting=Boolean(context.result?.combat || context.masterTurn?.kind==='enemy' || attackIntent(context));
  const events=resolution.events||[];
  if(events.some(e=>placeholder.test(e.action?.trim()||'')))throw new Error('O mestre devolveu uma etiqueta em vez de narração.');
  const prose=events.map(e=>[e.action,e.line].filter(Boolean).join(' ')).join(' ');
  if(fighting && (prose.length<100 || prose.trim().split(/\s+/).length<17))throw new Error('Narração de combate insuficiente.');
  return resolution;
}


// Historical turns with a recorded decrement but no combat payload retain their
// canonical outcome. Rebuild the defeated roster only when the target is explicit.
export function legacyNeutralized(entries,formation){
  const defeated=new Set();let prior=formation.length;
  for(const entry of entries){
    const remaining=entry.scarecrowsLeft;
    if(!Number.isInteger(remaining))continue;
    if(entry.result?.combat?.enemyLife===0)defeated.add(entry.result.combat.name);
    else if(entry.result?.success===true && prior-remaining===1){
      const text=norm(entry.result.stakes);
      const matches=formation.filter(e=>text.includes(norm(e.name))&&!defeated.has(e.name));
      if(matches.length===1)defeated.add(matches[0].name);
    }
    prior=remaining;
  }
  return [...defeated];
}
