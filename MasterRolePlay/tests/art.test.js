import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {campaign} from '../src/campaign.js';
import {spriteSrc, spriteFiles, heroHeight, heightFor} from '../src/sprites.js';

test('todas as classes têm sprites individuais para ambas as poses e aparências', () => {
  for (const id of Object.keys(heroHeight)) for (const appearance of ['masculine','feminine']) {
    const dialogue=spriteSrc('hero',id,appearance,'dialogue');
    const battle=spriteSrc('hero',id,appearance,'battle');
    assert.ok(dialogue && battle && dialogue!==battle,id);
  }
});
test('todo NPC e adversário tem arte WebP individual',()=>{
  for(const id of Object.keys(campaign.npcs)) assert.ok(spriteSrc('npc',id));
  for(const id of Object.keys(campaign.enemies)) assert.ok(spriteSrc('enemy',id));
  assert.equal(Object.keys(spriteFiles).length,44);
  assert.equal(new Set(Object.values(spriteFiles)).size,44);
  for(const [key,url] of Object.entries(spriteFiles)){
    const data=readFileSync(new URL(url));
    assert.equal(data.toString('ascii',8,12),'WEBP',key);
  }
  assert.notEqual(spriteSrc('npc','corven'),spriteSrc('enemy','corven'));
  assert.ok(heightFor('enemy','guardiao')>heightFor('hero','barbaro'));
  assert.ok(heightFor('hero','barbaro')>heightFor('hero','guerreiro'));
  assert.ok(heightFor('hero','guerreiro')>heightFor('hero','ladrao'));
});
