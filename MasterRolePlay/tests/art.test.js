import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {campaign} from '../src/campaign.js';
import {spriteSrc, spriteFiles, heroHeight, heightFor,racialSpriteFiles,racialBattlePortraitFiles,raceArtKey,avatarSrc} from '../src/sprites.js';

test('todas as classes usam o mesmo sprite canônico em diálogo e batalha', () => {
  for (const id of Object.keys(heroHeight)) for (const appearance of ['masculine','feminine']) {
    const dialogue=spriteSrc('hero',id,appearance,'dialogue');
    const battle=spriteSrc('hero',id,appearance,'battle');
    assert.ok(dialogue && battle && dialogue===battle,id);
  }
});
test('todo NPC e adversário tem arte WebP individual',()=>{
  for(const id of Object.keys(campaign.npcs)) assert.ok(spriteSrc('npc',id));
  for(const id of Object.keys(campaign.enemies)) assert.ok(spriteSrc('enemy',id));
  const expected=Object.keys(campaign.npcs).length+Object.keys(campaign.enemies).length+Object.keys(heroHeight).length*2;
  assert.equal(Object.keys(spriteFiles).length,expected);
  assert.equal(new Set(Object.values(spriteFiles)).size,expected);
  for(const [key,url] of Object.entries(spriteFiles)){
    const data=readFileSync(new URL(url));
    assert.equal(data.toString('ascii',8,12),'WEBP',key);
  }
  assert.notEqual(spriteSrc('npc','corven'),spriteSrc('enemy','corven'));
  assert.ok(heightFor('enemy','guardiao')>heightFor('hero','barbaro'));
  assert.ok(heightFor('hero','barbaro')>heightFor('hero','guerreiro'));
  assert.ok(heightFor('hero','guerreiro')>heightFor('hero','ladrao'));
});

import {creationSize,creationScale,battlePortraitSrc,battlePortraits} from '../src/sprites.js';
test('escala comum conserva altura e chão de todas as classes e raças',()=>{
 for(const [w,h] of [[150,230],[285,390],[120,205],[480,410]]){
  const rogue=creationSize('ladrao','feminine','humano',w,h),barb=creationSize('barbaro','feminine','humano',w,h);
  assert.equal(rogue.pixelsPerMetre,barb.pixelsPerMetre);
  assert.ok(barb.bodyHeight>rogue.bodyHeight);
  assert.ok(Math.abs(barb.bodyHeight/rogue.bodyHeight-2.05/1.7)<.0001);
  for(const id of Object.keys(heroHeight))for(const appearance of ['masculine','feminine'])for(const race of ['humano','elfo','anao','meioorc']){
   const size=creationSize(id,appearance,race,w,h);assert.ok(size.width<=w+.001);assert.ok(size.height<=h+.001);
   assert.equal(size.pixelsPerMetre,rogue.pixelsPerMetre);
  }
 }
 assert.ok(creationScale.height>2.2);
});
test('12 retratos de combate individuais e arquivo separado da arte normal',()=>{
 const urls=[];
 for(const id of Object.keys(heroHeight))for(const appearance of ['masculine','feminine']){
  const url=battlePortraitSrc(id,appearance,'humano');
  assert.ok(url);assert.notEqual(url,spriteSrc('hero',id,appearance));urls.push(url);
  assert.equal(readFileSync(new URL(url)).toString('ascii',8,12),'WEBP');
  for(const race of ['elfo','anao','meioorc']){const key=raceArtKey(race,id,appearance),racial=racialBattlePortraitFiles[key];assert.ok(racial,key);assert.equal(battlePortraitSrc(id,appearance,race),racial);}
 }
 assert.equal(new Set(urls).size,12);
 assert.equal(Object.keys(battlePortraits).length,6);
});



test('ilustrações raciais individuais, seletores de raça, classe e gênero',()=>{
 const cards=Object.entries(racialBattlePortraitFiles),bodies=Object.entries(racialSpriteFiles);
 assert.equal(cards.length,36);
 assert.equal(bodies.length,36);
 assert.equal(new Set(cards.map(([k,v])=>v)).size,cards.length);
 assert.equal(new Set(bodies.map(([k,v])=>v)).size,bodies.length);
 for(const [key,url] of cards){const [race,id,g]=key.split('-'),appearance=g==='f'?'feminine':'masculine';assert.equal(battlePortraitSrc(id,appearance,race),url);assert.notEqual(url,battlePortraitSrc(id,appearance,'humano'));assert.equal(readFileSync(new URL(url)).toString('ascii',8,12),'WEBP');assert.ok(racialSpriteFiles[key],key+' precisa de corpo inteiro próprio');}
 for(const [key,url] of bodies){const [race,id,g]=key.split('-'),appearance=g==='f'?'feminine':'masculine';assert.equal(spriteSrc('hero',id,appearance,'dialogue',race),url);assert.equal(avatarSrc('hero',id,appearance,race),url);assert.notEqual(avatarSrc('hero',id,appearance,race),battlePortraitSrc(id,appearance,race));assert.equal(readFileSync(new URL(url)).toString('ascii',8,12),'WEBP');}
});
