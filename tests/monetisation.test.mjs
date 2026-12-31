import test from 'node:test';
import assert from 'node:assert/strict';
import machines from '../src/data/asics.json' with {type:'json'};
import {merchants,offers,offersFor} from '../src/config/offers.ts';
import {allowGoogle} from '../src/config/ads.ts';

test('Chaque offre configurée doit être vérifiée pour un modèle unique',()=>{
  const visible=machines.flatMap(machine=>offersFor(machine));
  assert.equal(visible.length,offers.length);
  assert.equal(new Set(visible.map(o=>o.url)).size,visible.length);
  assert.equal(new Set(machines.map(m=>m.id)).size,20);
});

test('Variantes, doublons, liens non sûrs et ordre des marchands',()=>{
  const model=machines[0];
  const a={model,merchant:'mineshop',verifiedOn:'2026-01-01',url:'https://mineshop.invalid/test'};
  const b={...a,merchant:'happyMining',url:'https://happy.invalid/test'};
  merchants.mineshop.hosts.push('mineshop.invalid');
  merchants.happyMining.hosts.push('happy.invalid');
  assert.deepEqual(offersFor(model,[a,b,a]),[b,a]);
  for(const field of ['manufacturer','coin','name','hashrate','powerWatts','id']){
    assert.deepEqual(offersFor({...model,[field]:'autre'},[a]),[]);
  }
  assert.deepEqual(offersFor(model,[a,{...a,model:machines[1]}]),[]);
  for(const url of ['javascript:void(0)','http://mineshop.invalid/test','https://mineshop.invalid/','https://mineshop.invalid.other.invalid/test','https://user@mineshop.invalid/product','']){
    assert.deepEqual(offersFor(model,[{...a,url}]),[]);
  }
  for(const verifiedOn of ['','2099-12-01','2026-02-31'])assert.deepEqual(offersFor(model,[{...a,verifiedOn}]),[]);
});

test('Consentement TCF absent, incomplet ou retiré',()=>{
  const tc={cmpStatus:'loaded',eventStatus:'tcloaded',tcString:'test',vendor:{consents:{755:true}},purpose:{consents:{1:true,2:true,3:true,4:true,7:true,9:true,10:true}}};
  assert.ok(allowGoogle(tc));
  for(const denied of [undefined,{}, {...tc,vendor:{}},{...tc,tcString:''},{...tc,eventStatus:'cmpuishown'},{...tc,purpose:{consents:{1:true}}}])assert.equal(allowGoogle(denied),false);
});

test('Mesure facultative, sans paramètres, indépendante des calculs et révocable',async t=>{
  process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID='00000000-0000-0000-0000-000000000001';
  const memory=new Map();
  globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
  globalThis.location={hostname:'hashuneo.com',pathname:'/pays/fr',search:'?private=ignored'};
  const send=t.mock.method(globalThis,'fetch',async()=>new Response());
  const {chooseAnalytics,measure}=await import('../src/lib/measure.ts');
  measure();assert.equal(send.mock.callCount(),0);
  assert.ok(chooseAnalytics(true));
  measure();
  const [,options]=send.mock.calls[0].arguments;
  assert.equal(options.credentials,'omit');
  assert.equal(JSON.parse(options.body).payload.url,'/pays');
  assert.doesNotMatch(options.body,/ignored|private/);
  chooseAnalytics(false);measure();
  assert.equal(send.mock.callCount(),1);
});
