import test from 'node:test';
import assert from 'node:assert/strict';
import {classes} from '../src/engine.js';
import {culturalClassName,culturalClassContext} from '../src/cultures.js';
import {races,classIdsForRace} from '../src/rules.js';
import {spriteSrc,battlePortraitSrc} from '../src/sprites.js';
test('o criador mostra somente classes permitidas e arte da raça, classe e aparência selecionadas',async()=>{
 const data=new Map(),listeners={};
 const root={innerHTML:'',querySelector:()=>null,addEventListener:(event,fn)=>listeners[event]=fn};
 const nativeForm=globalThis.FormData,interval=globalThis.setInterval;
 globalThis.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 globalThis.document={getElementById:()=>root,activeElement:null,documentElement:{style:{setProperty(){}},classList:{toggle(){}}},addEventListener(){}};
 globalThis.window={innerHeight:740,addEventListener(){},visualViewport:{height:740,offsetTop:0,addEventListener(){}}};
 globalThis.setInterval=()=>0;
 globalThis.FormData=class {constructor(f){this.fields=f.fields||{}}get(k){return this.fields[k]??null}};
 const click=async(action,dataset={})=>listeners.click({target:{closest:()=>({dataset:{action,...dataset},disabled:false})}});
 const change=async(name,value,form)=>listeners.change({target:{name,value,form}});
 try{
  await import('../src/app.js');
  await click('new-profile');
  for(const race of Object.keys(races)){
   await change('race',race);
   const actual=[...root.innerHTML.matchAll(/data-action="class" data-id="([^"]+)"/g)].map(m=>m[1]);
   assert.deepEqual(actual,classIdsForRace(race));
   for(const classId of Object.keys(classes)){
    await click('class',{id:classId});
    const title=culturalClassName(classId,race,classes[classId].name);
    assert.ok(root.innerHTML.includes('<b>'+title+'</b><small>'));
    if(classId==='novico')assert.equal(culturalClassContext(classId,race).name,title);
    for(const appearance of ['masculine','feminine']){
     await click('appearance',{id:appearance});
     const art=spriteSrc('hero',classId,appearance,'dialogue',race);
     const expected=art;
     assert.ok(expected,race+' '+classId+' '+appearance);
     assert.ok(root.innerHTML.includes('class="standee creation-sprite" src="'+expected+'"'),race+' '+classId+' '+appearance);
     assert.ok(!root.innerHTML.includes('src="'+battlePortraitSrc(classId,appearance,race)+'"'),'Card não pode aparecer como avatar');
     assert.doesNotMatch(root.innerHTML,/corpo inteiro em produção/);
     await click('preview-action-card');
     assert.ok(root.innerHTML.includes(battlePortraitSrc(classId,appearance,race)));
     await click('close');
    }
   }
  }
  const before=root.innerHTML;await click('class',{id:'desconhecida'});assert.equal(root.innerHTML,before);
  await change('race','dragao');assert.equal(root.innerHTML,before);
  const allySelect={value:'mago',innerHTML:'',disabled:false};
  await change('alliedRace','anao',{elements:{namedItem:()=>allySelect}});
  assert.equal(allySelect.value,'mago');
  assert.equal((allySelect.innerHTML.match(/<option /g)||[]).length,classIdsForRace('anao').length);
  await listeners.submit({preventDefault(){},target:{id:'profile',fields:{name:'Aventureira'}}});
  const profile=JSON.parse(data.get('masterroleplay.profiles.v1'))[0];
  assert.equal(profile.classId,'barbaro');assert.equal(profile.build.race,'meioorc');assert.equal(profile.appearance,'feminine');
 }finally{globalThis.setInterval=interval;globalThis.FormData=nativeForm;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;}
});
