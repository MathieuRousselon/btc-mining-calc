import test from 'node:test';
import assert from 'node:assert/strict';
import {discover,reconcile} from './registry.mjs';
test('first baseline, new PoW, retry, no tokens or duplicates', async()=>{
 const a={id:'a-old',type:'coin'}, b={id:'b-new',type:'coin',proof_type:'Proof of Work',hash_algorithm:'SHA256'};
 let state=await discover({},[a],()=>a,[]);
 assert.equal(state.candidates.length,0);
 const rows=[a,b,{id:'t-token',type:'token'}];
 state=await discover(state,rows,()=>{throw Error()},[]);
 assert.deepEqual(state.pending,[b.id]);
 state=await discover(state,rows,()=>b,[]);
 state=await discover(state,rows,()=>b,[]);
 assert.equal(state.candidates.length,1);
});
test('both modes, approval, algorithm, payment and health checks', async()=>{
 const c={id:'btc-bitcoin',algorithm:'SHA256'};
 const p={...c,mode:'solo',approved:true,payoutTested:true,host:'localhost',port:3333,fee:0,terms:'test',noWorkerLogs:true,noCustody:true,payout:'coinbase'};
 const profiles=[p,{...p,mode:'pplns',port:3334}];
 assert.equal((await reconcile([c],profiles,async()=>true)).length,2);
 assert.deepEqual(await reconcile([c],profiles,async()=>false),[]);
 for(const change of [{algorithm:'other'},{approved:false},{payoutTested:false},{fee:1},{payout:'wallet'},{noCustody:false},{noWorkerLogs:false}])
   assert.deepEqual(await reconcile([c],[{...p,...change}],async()=>true),[]);
});
