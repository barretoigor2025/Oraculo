import { setArt } from './setup.js';
import { fairFormation, fullBodyFor, npcHeightFor, npcSpriteKeyFor } from './mhoried.js';
import { characterSheet } from './characters.js';
import { commonScale, spriteLayout } from '../art-direction/scale.js';

export function combatResult(combat, result, health, maxHealth, roster) {
  const known = roster.get(combat.name);
  const maximum = known?.maximum ?? 8;
  const before = known?.life ?? maximum;
  const counterHit = combat.incoming && combat.counter === true && result.success;
  const damageToPlayer = combat.incoming && !counterHit;
  const hit = counterHit || (combat.incoming ? !result.success : result.success);
  const teamworkDamage = combat.supporters?.length ? 2 : 0;
  const damage = hit ? Math.min(damageToPlayer ? health : before, (damageToPlayer ? 3 : 4) + (counterHit ? 0 : teamworkDamage)) : 0;
  return {
    ...combat, maximum, maxHealth, before, health, damage, counterHit:Boolean(counterHit),
    enemyLife: before - (damageToPlayer ? 0 : damage),
    playerLife: health - (damageToPlayer ? damage : 0),
  };
}

export function combatStage(player, enemy, health, maximum, enemyLife, enemyMaximum, energy, create, supporters = []) {
  const stage = create('div', 'combat-stage');
  function fighter(name, height, stats, side) {
    const column = create('div', 'combatant ' + side);
    column.style.setProperty('--scale', Math.min(1, height / Math.max(player.height, enemy.height)));
    column.append(create('strong', 'combat-name', name));
    for (const [label, value, max] of stats) {
      column.append(create('span', 'combat-stat', `${label} ${value}/${max}`));
      const bar = create('progress', label === 'Vida' ? 'combat-life' : 'combat-resource');
      bar.max = max;
      bar.value = value;
      bar.setAttribute('aria-label', `${name} · ${label}`);
      column.append(bar);
    }
    const figure = create('div', 'combat-figure');
    column.append(figure);
    return { column, figure };
  }
  const right = fighter(enemy.name, enemy.height, [['Vida', enemyLife, enemyMaximum]], 'combat-enemy');
  const left = fighter(player.name, player.height, [['Vida', health, maximum], [player.resource, energy, player.max]], 'combat-player');
  const sprite = create('img', 'combat-sprite');
  let enemyKey;
  if (enemy.fair) {
    enemyKey=enemy.sprite === 'espantalho-poco' ? 'espantalho-poco' : 'espantalho';
    sprite.src = enemy.sprite === 'espantalho-poco'
      ? new URL('../assets/npcs/espantalho-poco.webp', import.meta.url).href
      : new URL('../assets/npcs/espantalho.webp', import.meta.url).href;
  } else if (fullBodyFor(enemy.name)) {
    enemyKey=npcSpriteKeyFor(enemy.name);
    sprite.src = fullBodyFor(enemy.name);
  } else {
    sprite.classList.add('full-art');
    enemyKey=(enemy.beast ? 'barbaro' : 'guerreiro')+'-homem';
    setArt(sprite, { classId: enemy.beast ? 'barbaro' : 'guerreiro', gender: 'homem' });
  }
  sprite.alt = '';
  right.figure.append(sprite);
  const readyBarbarian = player.classId === 'barbaro' && player.gender === 'homem';
  const hero = create('img', readyBarbarian ? 'combat-sprite combat-ready' : 'combat-sprite full-art');
  hero.alt = '';
  if (readyBarbarian) hero.src = new URL('../assets/batalha/barbaro-homem.webp', import.meta.url).href;
  else setArt(hero, player);
  left.figure.append(hero);
  const art=[
    {node:hero,figure:left.figure,key:readyBarbarian?'brutus-battle':player.classId+'-'+player.gender,heightCm:player.height,mirrored:readyBarbarian},
    {node:sprite,figure:right.figure,key:enemyKey,heightCm:enemy.height,mirrored:true},
  ];
  for (const [index, profile] of supporters.slice(0,2).entries()) {
    const side = enemy.incoming ? right : left;
    const backup = create('img','combat-backup');
    backup.alt=profile.name;
    let backupKey, backupHeight;
    if (enemy.incoming) {
      const fair = fairFormation.find(item=>item.name===profile.name);
      backupHeight=fair?.height || npcHeightFor(profile.name) || profile.height || 180;
      backupKey=fair ? (fair.sprite==='espantalho-poco'?'espantalho-poco':'espantalho') : npcSpriteKeyFor(profile.name)||'guerreiro-homem';
      if (fair) backup.src = fair.sprite === 'espantalho-poco' ? new URL('../assets/npcs/espantalho-poco.webp',import.meta.url).href : new URL('../assets/npcs/espantalho.webp',import.meta.url).href;
      else if(fullBodyFor(profile.name)) backup.src=fullBodyFor(profile.name);
      else { backup.classList.add('full-art'); setArt(backup,{classId:'guerreiro',gender:'homem'}); }
    } else {
      backup.classList.add('full-art');
      const sheet=characterSheet(profile);
      backupKey=sheet.classId+'-'+sheet.gender;
      backupHeight=sheet.height;
      setArt(backup,profile);
    }
    backup.style.setProperty('--backup-offset',String(index+1));
    side.figure.prepend(backup);
    art.push({node:backup,figure:side.figure,key:backupKey,heightCm:backupHeight,mirrored:enemy.incoming,depth:index+1});
    side.column.classList.add('combat-squad');
    side.column.insertBefore(create('span','combat-support-name',profile.name), side.figure);
  }
  const center = create('div', 'combat-center');
  (enemy.incoming?left:right).column.classList.add('combat-second');
  stage.append(left.column, center, right.column);
  // All figures share one physical scale; transparent padding is excluded.
  const resize=()=>{
    if(!stage.isConnected || !left.figure.clientWidth || !right.figure.clientWidth)return;
    const heights=art.map(item=>({...item,availableWidth:item.figure.clientWidth}));
    const maxHeight=Math.min(240,Math.max(108,stage.clientWidth*.48));
    const scale=commonScale(heights,maxHeight);
    for(const figure of [left.figure,right.figure]){
      const same=art.filter(item=>item.figure===figure);
      figure.style.height=Math.ceil(Math.max(...same.map(item=>item.heightCm*scale+(item.depth||0)*8)))+'px';
    }
    for(const item of art){
      const layout=spriteLayout(item.key,item.heightCm,scale,item.mirrored);
      if(!layout)continue;
      const offset=(item.depth||0)*8*(item.figure===left.figure?-1:1);
      Object.assign(item.node.style,{position:'absolute',width:layout.width+'px',height:layout.height+'px',maxWidth:'none',aspectRatio:'auto',objectFit:'fill',
        left:`calc(50% + ${layout.left+offset}px)`,right:'auto',bottom:layout.bottom+(item.depth||0)*8+'px'});
    }
  };
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  observer?.observe(stage);
  return { stage, center, hero, sprite, left, right, dispose:()=>observer?.disconnect(), attacker: enemy.incoming ? sprite : hero, victim: enemy.incoming ? left : right, fighters: [left.column, right.column] };
}

export async function showImpact(view, result, create) {
  if (!result.damage) return;
  if (result.counterHit) { view.attacker=view.hero; view.victim=view.right; }
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (!reduced && view.attacker.animate) {
    const step = result.incoming && !result.counterHit ? '-18%' : '18%';
    const advance = view.attacker.animate([
      { transform: 'none', offset: 0 },
      { transform: `translateX(${step})`, offset: .38 },
      { transform: 'none', offset: 1 },
    ], { duration: 360, easing: 'ease-out' });
    await Promise.race([advance.finished.catch(() => {}), new Promise(done => setTimeout(done, 150))]);
  }
  const value = result.incoming && !result.counterHit ? result.playerLife : result.enemyLife;
  const max = result.incoming && !result.counterHit ? result.maxHealth : result.maximum;
  view.victim.column.querySelector('.combat-stat').textContent = `Vida ${value}/${max}`;
  view.victim.column.querySelector('progress').value = value;
  const number = create('strong', 'combat-damage', `−${result.damage}`);
  number.setAttribute('role', 'status');
  view.victim.figure.append(number);
  if (!number.animate) return;
  if (!reduced) {
    view.victim.figure.querySelector('.combat-sprite').animate([
      { transform: 'translateX(0)' }, { transform: 'translateX(-5px)' },
      { transform: 'translateX(5px)' }, { transform: 'translateX(0)' },
    ], { duration: 240, iterations: 2 });
  }
  await new Promise(resolve => setTimeout(resolve, 2000));
  number.remove();
}

export async function exitCombat(view) {
  view.dispose?.();
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (!reduced && view.fighters.every(fighter => fighter.animate)) {
    await Promise.all(view.fighters.map((fighter, index) => fighter.animate([
      { transform: 'translateX(0)', opacity: 1 },
      { transform: `translateX(${index === 0 ? '-100%' : '100%'})`, opacity: 0 },
    ], { duration: 350, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {})));
  }
}
