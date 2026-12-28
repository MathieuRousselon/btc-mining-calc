import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { calculatePoolFeeSavingsUSD, classifyRoi, compareMinerVsDca, calculateSoloLottery } from '../src/lib/miningMath.ts';
import countries from '../src/data/countries.json' with { type: 'json' };

registerHooks({
  resolve(id, context, next) {
    return next(id === '@/data/coins' ? new URL('../src/data/coins.ts', import.meta.url).href : id, context);
  },
});
const { calculateMiningProfitability } = await import('../src/lib/calculator.ts');
const machine = { coin: 'BTC', hashrate: 1, powerWatts: 1000, priceUSD: 100 };
const network = { prices: { BTC: 10 }, difficulties: { BTC: 1e12 * 86400 / 2**32 }, blockRewards: { BTC: 1 } };
const options = { poolFeePercent: 10, isSoloMining: false, useHeatRecovery: false, heatCreditPerKwhUSD: 0.05 };
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-9, String(x));

test('cashflow, fees, break-even and payback', () => {
  const r = calculateMiningProfitability(machine, .25, 1, network, options);
  close(r.dailyRevenueUSD, 9);
  close(r.dailyProfitUSD, 3);
  close(r.breakEvenKwhUSD, 9/24);
  close(r.breakEvenCoinPriceUSD, 6/.9);
  assert.equal(r.roiDays, 34);
  assert.equal(calculateMiningProfitability(machine, 1, 1, network, options).roiDays, null);
});
test('heat credit and solo without fees', () => {
  const r = calculateMiningProfitability(machine,.25,2,network,{...options,useHeatRecovery:true,isSoloMining:true});
  close(r.dailyProfitUSD, 20-48*.2);
  close(r.breakEvenKwhUSD,10/24+.05);
  close(calculateSoloLottery(1,network.difficulties.BTC).probPerBlock,1/144);
});
test('six months and four-year warning', () => {
  close(calculatePoolFeeSavingsUSD(5.34,1.5,0,6),14.61825);
  assert.equal(classifyRoi(1461).status,'obsolescence_risk');
  assert.equal(classifyRoi(1460).status,'caution');
});
test('spot DCA and subsidy transition', () => {
  const input = {hardwareCostUSD:100,hashrateTH:1,powerWatts:1000,electricityUSDPerKwh:.25,
    poolFeePercent:0,btcStartPriceUSD:10,btcEndPriceUSD:10,difficulty:network.difficulties.BTC,
    blockRewardBTC:1,currentBlockHeight:1049856,horizonDays:2,includeHalving2028:true,annualDifficultyGrowthPct:0};
  const r = compareMinerVsDca(input);
  close(r.minedBtc,1.5);
  close(r.dcaBtcBought,11.2);
  close(compareMinerVsDca({...input,currentBlockHeight:1050000}).minedBtc,2);
});
test('175 unique countries with separate tariffs', () => {
  assert.equal(new Set(countries.map(c=>c.code)).size,175);
  for(const c of countries) assert.ok(c.residentialKwhUSD >= 0 && c.industrialKwhUSD >= 0);
  const py = countries.find(c=>c.code==='PY');
  assert.deepEqual([py.residentialKwhUSD,py.industrialKwhUSD],[.055,.042]);
});

test('eight hours of operation scale revenue and energy together', () => {
  const r = calculateMiningProfitability(machine,.25,1,network,{...options,hoursPerDay:8});
  close(r.dailyRevenueUSD,3);
  close(r.dailyPowerCostUSD,2);
  close(r.dailyProfitUSD,1);
});
test('BTC outage, secondary price source and cached timestamp', async t => {
  const { getBitcoinNetworkData } = await import('../src/lib/btcApi.ts');
  const fetchMock = t.mock.method(globalThis,'fetch',async () => Response.error());
  assert.equal(await getBitcoinNetworkData(),null);
  fetchMock.mock.mockImplementation(async url => Response.json(
    url.includes('coingecko') ? {bitcoin:{usd:50000,eur:40000,last_updated_at:Date.now()/1000-600}} :
    url.includes('tip/height') ? 1050000 : {currentDifficulty:100,currentHashrate:1e19}));
  const r = await getBitcoinNetworkData();
  assert.equal(r.liveStatus.BTC,false);
  assert.equal(r.btcPriceUSD,50000);
  assert.equal(r.blockReward,1.5625);
});

test('audit limits and constant gross income', async () => {
  const { validBudget } = await import('../src/lib/miningMath.ts');
  for(const fee of [0,10]) assert.ok(validBudget(0,fee,1,.214));
  for(const fee of [10.5,110,NaN,-1]) assert.equal(validBudget(1,fee,1,.214),false);
  assert.equal(validBudget(-500,1,1,.214),false);
  const reference = { ...machine, priceUSD:6200, powerWatts:3645 };
  const n = {...network,prices:{BTC:6.163946/.985}};
  for(const poolFeePercent of [1.5,9]){
    const r=calculateMiningProfitability(reference,.214,1,n,{...options,poolFeePercent});
    close(r.grossRevenueUSD,6.163946/.985);
    close(r.dailyPowerCostUSD,18.72072);
    if(poolFeePercent===1.5) assert.equal(r.netProfitAfter1YearUSD.toFixed(2),'-10783.22');
  }
});
test('frozen URL preserves every DCA input',async()=>{
  const {buildShareableSimUrl}=await import('../src/lib/miningMath.ts');
  const scenario={v:'1',start:'49563',end:'90000',months:'60',fee:'0',height:'980000',diff:'123456789',growth:'15',
    reward:'3.125',halving:'1',watts:'3500',hashrate:'200',hw:'3000',kwh:'0.17'};
  assert.deepEqual(Object.fromEntries(new URL(buildShareableSimUrl('/outils',scenario),'https://localhost').searchParams),scenario);
});

test('Catalogue · prix datés, sources et budgets des configurations', async () => {
  const {readFile}=await import('node:fs/promises');
  const models=JSON.parse(await readFile(new URL('../src/data/asics.json',import.meta.url),'utf8'));
  assert.equal(new Set(models.map(m=>m.id)).size,models.length);
  for (const m of models) {
    assert.ok(Number.isFinite(m.priceUSD)&&m.priceUSD>0,m.id);
    assert.ok(m.priceSource&&m.priceKind,m.id);
    assert.equal(new URL(m.affiliateUrl).protocol,'https:');
    assert.equal(new Date(m.priceDate).toISOString().slice(0,10),m.priceDate);
  }
  const rigs=models.filter(m=>m.id.startsWith('rig-6x-rtx4070'));
  assert.equal(rigs.length,2);
  for (const m of rigs) {
    assert.equal(m.priceUSD,Math.round(4500*1.0695*100)/100);
    assert.equal(m.priceKind,'Budget estimé');
  }
});
