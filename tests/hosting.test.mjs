import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate} from '../scripts/credits.mjs';
import {futureHosts} from '../src/config/hosting.ts';
import {getMaintenanceState} from '../src/lib/maintenance.ts';

test('Budget Netlify avec deux publications et trafic variable',()=>{
  assert.equal(estimate(0),30);
  assert.equal(estimate(10000),251.11);
  assert.ok(estimate(15000)>300);
  assert.equal(estimate(1000,{deploys:0,requests:0,megabytes:1,gbSeconds:0}),20);
});
test('Les futurs noms ne sont pas utilisés comme origine implicite',async()=>{
  assert.equal(futureHosts.site,'hashuneo.com');
  assert.equal(futureHosts.byCoin('BTC'),'btc.pool.hashuneo.com');
  assert.equal(futureHosts.api,'api.hashuneo.com');
  assert.equal(futureHosts.status,'status.hashuneo.com');
  delete process.env.NEXT_PUBLIC_SITE_URL;
  delete process.env.NEXT_PUBLIC_BRAND_NAME;
  delete process.env.NEXT_PUBLIC_HOST_PLATFORM;
  const {SITE_CONFIG}=await import('../src/config/brand.ts');
  assert.equal(SITE_CONFIG.name,'MiningCalc');
  assert.equal(SITE_CONFIG.url,'https://btc-mining-calc.vercel.app');
});
test('Netlify exclut les pools et suit la maintenance du build',async()=>{
  process.env.NEXT_PUBLIC_HOST_PLATFORM='netlify';
  process.env.ENABLE_POOLS='true';
  assert.equal((await import('../src/config/features.ts')).poolsEnabled,false);
  for (const enabled of [false,true]) {
    process.env.NEXT_PUBLIC_MAINTENANCE=String(enabled);
    assert.equal((await getMaintenanceState()).enabled,enabled);
  }
});
