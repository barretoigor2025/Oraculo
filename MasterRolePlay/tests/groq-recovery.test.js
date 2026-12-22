import test from 'node:test';
import assert from 'node:assert/strict';
import {completion,GroqUnavailableError} from '../src/ai.js';
import {createCharacter,newGame} from '../src/engine.js';
import {prepareStagedTurn,rollNextStage,advanceStagedTurn} from '../src/director.js';
const A='openai/gpt-oss-120b',B='openai/gpt-oss-20b',Q='qwen/qwen3.8-27b';
const messages=[{role:'system',content:'Retorne JSON válido.'},{role:'user',content:'Teste'}];
const result=(status,data,headers={})=>new Response(JSON.stringify(data),{status,headers});
const success=()=>result(200,{choices:[{message:{content:'{"ok":true}'},finish_reason:'stop'}]});
const catalogue=(models)=>result(200,{data:models.map(id=>({id,active:true}))});
const quota=(seconds,detail='Rate limit reached')=>result(429,{error:{message:detail}},seconds==null?{}:{'retry-after':String(seconds)});

test('roteamento por fase, Qwen atual e fallback sem insistir no modelo limitado',async()=>{
 let time=100000,discovery=0;const posted=[];
 const fetcher=async(url,opt)=>{
  if(url.endsWith('/models')){discovery++;return catalogue([A,B,Q,'openai/gpt-oss-safeguard-20b','whisper-large-v3']);}
  const req=JSON.parse(opt.body);posted.push(req);
  if(req.model===B)return quota(60);
  return success();
 };
 const opts={fetcher,now:()=>time,maxWaitMs:0,purpose:'planning'};
 assert.equal((await completion('routing-key',messages,1200,true,opts)).model,Q);
 assert.equal((await completion('routing-key',messages,450,true,{...opts,purpose:'stage'})).model,Q);
 assert.equal((await completion('routing-key',messages,1700,true,{...opts,purpose:'narrative'})).model,A);
 assert.deepEqual(posted.map(x=>x.model),[B,Q,Q,A]);
 assert.equal(discovery,1);assert.equal(posted[2].max_completion_tokens,450);assert.equal(posted[2].reasoning_effort,'none');
 assert.ok(posted[0].max_completion_tokens<2048);
});

test('quando todos os modelos limitam, espera o primeiro retry-after e continua sem nova ação',async()=>{
 let time=100000;const attempts=[],waits=[];
 const fetcher=async(url,opt)=>{
  if(url.endsWith('/models'))return catalogue([A,Q]);
  const model=JSON.parse(opt.body).model;attempts.push([model,time]);
  if(time<103000)return quota(model===A?12:3);
  return success();
 };
 const got=await completion('wait-key',messages,300,true,{fetcher,now:()=>time,sleep:async n=>{waits.push(n);time+=n;},maxWaitMs:15000});
 assert.equal(got.model,Q);assert.deepEqual(attempts.map(x=>x[0]),[A,Q,Q]);
 assert.deepEqual(waits,[3500]);assert.ok(time>=103000);
});

test('limite longo gera espera persistível; chamadas repetidas não atingem o endpoint durante a cota',async()=>{
 let time=100000,count=0;
 const fetcher=async(url,opt)=>{
  if(url.endsWith('/models'))return catalogue([B]);
  count++;return quota(null,'Rate limit reached. Please try again in 2m30s.');
 };
 const opts={fetcher,now:()=>time,maxWaitMs:1000};
 for(let i=0;i<2;i++)await assert.rejects(completion('long-key',messages,350,true,opts),e=>e instanceof GroqUnavailableError&&e.kind==='quota'&&e.retryAt===250500);
 assert.equal(count,1);
});

test('resposta truncada alterna o modelo; chave inválida não provoca tentativas inúteis',async()=>{
 let time=10000,count=0;
 const fetcher=async(url,opt)=>{
  if(url.endsWith('/models'))return catalogue([A,Q]);
  count++;
  return count===1?result(200,{choices:[{message:{content:'{"ok":'},finish_reason:'length'}]}):success();
 };
 assert.equal((await completion('broken-json',messages,1700,true,{fetcher,now:()=>time,maxWaitMs:0})).model,Q);
 let calls=0;await assert.rejects(completion('invalid-key',messages,100,true,{fetcher:async()=>{calls++;return result(401,{})}}),/Chave Groq inválida/);assert.equal(calls,1);
});

test('a etapa narrada e o dado continuam intactos quando a resposta final fica aguardando cota',async()=>{
 const state=newGame(createCharacter('Mag','mago','m'));
 const action={type:'free',text:'Tento atravessar a lama.'};
 const plan={mode:'test',steps:[{label:'Atravessar',skill:'atletismo',dc:8,reason:'Lama.',requires:[],witnesses:[]}]};
 const {sequence}=await prepareStagedTurn('k',state,action,{request:async()=>plan});
 rollNextStage(state,sequence,()=>.99);
 let calls=0;
 const stopped=await advanceStagedTurn('k',state,sequence,{request:async()=>{if(++calls===1)return {consequence:'A passagem fica acessível.'};throw new GroqUnavailableError('Cota',{kind:'quota',retryAt:999999});}});
 assert.equal(stopped.sequence.phase,'complete');assert.equal(stopped.sequence.results[0].roll.die,20);assert.equal(stopped.retryAt,999999);
 const finished=await advanceStagedTurn('k',state,stopped.sequence,{request:async()=>({desfecho:'A passagem fica acessível.',lines:[],memory:{}})});
 assert.equal(finished.game.log.filter(l=>l.kind==='dado').length,1);assert.equal(finished.game.lastRoll.die,20);
});

test('cabeçalhos de cota antecipam a troca de modelo antes de um novo 429',async()=>{
 const calls=[],time=100000;
 const fetcher=async(url,opt)=>{
  if(url.endsWith('/models'))return catalogue([A,Q]);
  const model=JSON.parse(opt.body).model;calls.push(model);
  return result(200,{choices:[{message:{content:'{"ok":true}'},finish_reason:'stop'}]},{'x-ratelimit-remaining-tokens':'10','x-ratelimit-reset-tokens':'60s','x-ratelimit-remaining-requests':'40','x-ratelimit-reset-requests':'1h'});
 };
 const o={fetcher,now:()=>time,maxWaitMs:0};
 await completion('headers-key',messages,1700,true,o);
 await completion('headers-key',messages,1700,true,o);
 assert.deepEqual(calls,[A,Q]);
 await assert.rejects(completion('headers-key',messages,1700,true,o),e=>e.retryAt===160500&&e.kind==='quota');
 assert.deepEqual(calls,[A,Q]);
});

test('um planejamento sem dado já concluído também é preservado na espera por narração',async()=>{
 const state=newGame(createCharacter('Mag','mago','m')),action={type:'free',text:'Olho em volta.'};let calls=0,err;
 try{await prepareStagedTurn('k',state,action,{request:async()=>{if(++calls===1)return {mode:'automatic',witnesses:[],steps:[],incident:'none'};throw new GroqUnavailableError('Cota',{kind:'quota',retryAt:999999});}});}
 catch(e){err=e;}
 assert.equal(err.preparedPlan.mode,'automatic');assert.equal(calls,2);
 const resumed=await prepareStagedTurn('k',state,action,{preparedPlan:err.preparedPlan,request:async()=>{calls++;return {desfecho:'O cais permanece diante do aventureiro.',lines:[],memory:{}};}});
 assert.equal(calls,3);assert.equal(resumed.game.revision,state.revision+1);
});
