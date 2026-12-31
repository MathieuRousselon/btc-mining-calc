import assert from 'node:assert/strict';
import test from 'node:test';
import {POST} from '../src/app/api/feedback/route.ts';

test('Votes facultatifs sur Discord sans paramètres de calcul',async t=>{
  process.env.WAITLIST_WEBHOOK_URL='https://discord.com/api/webhooks/123/fake';
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({id:'1'}));
  const send=(useful,message='')=>POST(new Request('https://site.test/api/feedback',{
    method:'POST',headers:{origin:'https://site.test','Content-Type':'application/json'},
    body:JSON.stringify({topic:'Simulation',useful,message,price:999,wallet:'confidentiel',country:'FR'})
  }));
  for (const [vote,message] of [[null,''],[true,'pas de commentaire'],[false,'mon tarif 0.12'],[false,'@test'],[false,'a'.repeat(501)]])
    assert.equal((await send(vote,message)).status,400);
  assert.equal(mock.mock.callCount(),0);
  assert.equal((await send(true)).status,204);
  assert.equal((await send(false)).status,204);
  assert.equal((await send(false,'Détails peu clairs')).status,204);
  const sent=mock.mock.calls.map(c=>c.arguments[1].body);
  assert.match(sent[0],/Oui/);
  assert.match(sent[2],/Non.*Détails peu clairs/);
  assert.doesNotMatch(sent.join(''),/999|confidentiel|country/);
});

test('Collecte minimale, sources filtrées et révocation',async t=>{
  process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID='00000000-0000-0000-0000-000000000001';
  const memory=new Map();
  globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  globalThis.location={hostname:'hashuneo.com',pathname:'/',search:'?hw=1234'};
  const send=t.mock.method(globalThis,'fetch',async()=>new Response());
  const {chooseAnalytics,measure,safeSource}=await import('../src/lib/measure.ts');
  assert.equal(safeSource('https://www.google.fr/search?q=secret'),'https://google.fr/');
  assert.equal(safeSource('https://private.example.org/email'),undefined);
  assert.equal(safeSource('https://google.com.example.org'),undefined);
  measure();chooseAnalytics(false);measure();
  assert.equal(send.mock.callCount(),0);
  assert.ok(chooseAnalytics(true));
  measure('simulation',{machine:'inconnue'});
  measure('outil_utilise',{outil:'secret'});
  measure('simulation',{machine:'antminer-s21-xp',price:1234});
  measure('demande_pool',{comment:'secret'});
  measure('outil_utilise',{outil:'dca',budget:999});
  assert.equal(send.mock.callCount(),3);
  const sent=send.mock.calls.map(c=>c.arguments[1]);
  assert.deepEqual(JSON.parse(sent[0].body).payload.data,{machine:'antminer-s21-xp',crypto:'BTC'});
  assert.doesNotMatch(JSON.stringify(sent),/secret|999|1234|comment|budget/);
  assert.ok(sent.every(o=>o.credentials==='omit'&&o.referrerPolicy==='no-referrer'));
  chooseAnalytics(false);measure();
  assert.equal(send.mock.callCount(),3);
});
