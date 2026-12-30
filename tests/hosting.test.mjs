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

test('Production Netlify non indexable et Vercel main en sauvegarde',async()=>{
  const {readFileSync}=await import('node:fs');
  assert.equal(JSON.parse(readFileSync('vercel.json','utf8')).git.deploymentEnabled.main,false);
  process.env.NEXT_PUBLIC_HOST_PLATFORM='netlify';
  process.env.CONTEXT='production';
  process.env.NEXT_PUBLIC_SITE_URL='https://hashuneo.netlify.app';
  process.env.ALLOW_INDEXING='true';
  const {default:config}=await import('../next.config.ts?production');
  assert.equal(config.env.NEXT_PUBLIC_SITE_URL,'https://hashuneo.netlify.app');
  assert.equal(config.env.NEXT_PUBLIC_NOINDEX,'true');
  assert.deepEqual((await config.headers())[0].headers,[{key:'X-Robots-Tag',value:'noindex'}]);
  process.env.NEXT_PUBLIC_SITE_URL='https://example.org';
  process.env.ALLOW_INDEXING='false';
  const staging=await import('../next.config.ts?staging');
  assert.equal(staging.default.env.NEXT_PUBLIC_NOINDEX,'true');
});
