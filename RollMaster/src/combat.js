import { setArt } from './setup.js';

export function combatResult(combat, result, health, maxHealth, roster) {
  const known = roster.get(combat.name);
  const maximum = known?.maximum ?? 8;
  const before = known?.life ?? maximum;
  const hit = combat.incoming ? !result.success : result.success;
  const damage = hit ? Math.min(combat.incoming ? health : before, combat.incoming ? 3 : 4) : 0;
  return {
    ...combat, maximum, maxHealth, before, health, damage,
    enemyLife: before - (combat.incoming ? 0 : damage),
    playerLife: health - (combat.incoming ? damage : 0),
  };
}

export function combatStage(player, enemy, health, maximum, enemyLife, enemyMaximum, energy, create) {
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
  if (enemy.fair) {
    sprite.src = enemy.sprite === 'espantalho-poco'
      ? new URL('../assets/npcs/espantalho-poco.webp', import.meta.url).href
      : new URL('../assets/npcs/espantalho.webp', import.meta.url).href;
  } else {
    sprite.classList.add('full-art');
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
  const center = create('div', 'combat-center');
  (enemy.incoming ? left : right).column.classList.add('combat-second');
  stage.append(left.column, center, right.column);
  return { stage, center, attacker: enemy.incoming ? sprite : hero, victim: enemy.incoming ? left : right, fighters: [left.column, right.column] };
}

export async function showImpact(view, result, create) {
  if (!result.damage) return;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (!reduced && view.attacker.animate) {
    const step = result.incoming ? '-18%' : '18%';
    const advance = view.attacker.animate([
      { transform: 'none', offset: 0 },
      { transform: `translateX(${step})`, offset: .38 },
      { transform: 'none', offset: 1 },
    ], { duration: 360, easing: 'ease-out' });
    await Promise.race([advance.finished.catch(() => {}), new Promise(done => setTimeout(done, 150))]);
  }
  const value = result.incoming ? result.playerLife : result.enemyLife;
  const max = result.incoming ? result.maxHealth : result.maximum;
  view.victim.column.querySelector('.combat-stat').textContent = `Vida ${value}/${max}`;
  view.victim.column.querySelector('progress').value = value;
  const number = create('strong', 'combat-damage', `−${result.damage}`);
  number.setAttribute('role', 'status');
  view.victim.figure.append(number);
  if (!number.animate) return;
  if (!reduced) {
    view.victim.figure.querySelector('img').animate([
      { transform: 'translateX(0)' }, { transform: 'translateX(-5px)' },
      { transform: 'translateX(5px)' }, { transform: 'translateX(0)' },
    ], { duration: 240, iterations: 2 });
  }
  await new Promise(resolve => setTimeout(resolve, 2000));
  number.remove();
}

export async function exitCombat(view) {
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (!reduced && view.fighters.every(fighter => fighter.animate)) {
    await Promise.all(view.fighters.map((fighter, index) => fighter.animate([
      { transform: 'translateX(0)', opacity: 1 },
      { transform: `translateX(${index === 0 ? '-100%' : '100%'})`, opacity: 0 },
    ], { duration: 350, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {})));
  }
}
