import test from 'node:test';
import assert from 'node:assert/strict';
import { POST,GET } from '../src/app/api/feedback/route.ts';

test('Discord : demande, avis, validation, panne et limite sans appel réel', async t=>{
  const origin='https://site.test';
  const send=(data,source=origin)=>POST(new Request(origin+'/api/feedback',{
    method:'POST',headers:{origin:source,'Content-Type':'application/json'},body:JSON.stringify(data)
  }));
  delete process.env.WAITLIST_WEBHOOK_URL;
  assert.equal(GET().status,503);
  process.env.WAITLIST_WEBHOOK_URL='https://discord.com/api/webhooks/123/fake';
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({id:'1'}));
  const pool={topic:'Demande de pool',coin:'BTC',mode:'Partagée',hardware:'Bitaxe',power:'1.2',unit:'TH/s',email:'private',workerName:'private'};
  assert.equal((await send({...pool,coin:''})).status,400);
  assert.equal((await send(pool,'https://other.test')).status,403);
  assert.equal((await send({topic:'Avis',message:'@everyone'})).status,400);
  assert.equal((await send({...pool,unit:'W'})).status,400);
  assert.equal((await send({...pool,power:'-1'})).status,400);
  assert.equal(mock.mock.callCount(),0);
  assert.equal((await send(pool)).status,204);
  const [url,opts]=mock.mock.calls[0].arguments;
  assert.equal(url.searchParams.get('wait'),'true');
  const msg=JSON.parse(opts.body);
  assert.match(msg.content,/BTC.*Partagée[\s\S]*Bitaxe.*1.2 TH\/s/);
  assert.doesNotMatch(msg.content,/private/);
  assert.deepEqual(msg.allowed_mentions.parse,[]);
  const review={topic:'Avis',rating:5,message:'Très clair'};
  assert.equal((await send(review)).status,204);
  assert.match(mock.mock.calls[1].arguments[1].body,/5\/5/);
  mock.mock.mockImplementation(async()=>new Response(null,{status:403}));
  assert.equal((await send(review)).status,502);
  for(let i=0;i<5;i++) await send(review);
  assert.equal((await send(review)).status,429);
});
