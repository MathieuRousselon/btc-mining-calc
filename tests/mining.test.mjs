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
  close(calculatePoolFeeSavingsUSD(5.34,1.5,0,6),14.6282625);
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
    assert.equal(new URL(m.priceSourceUrl).protocol,'https:');
    assert.equal(new Date(m.priceDate).toISOString().slice(0,10),m.priceDate);
  }
  const rigs=models.filter(m=>m.id.startsWith('rig-6x-rtx4070'));
  assert.equal(rigs.length,2);
  for (const m of rigs) {
    assert.equal(m.priceUSD,Math.round(4500*1.0695*100)/100);
    assert.equal(m.priceKind,'Budget estimé');
  }
});

test('20 machines · 9 réseaux, unités, énergie, frais, DOGE et année après achat', async()=>{
  const models=(await import('../src/data/asics.json',{with:{type:'json'}})).default;
  const {COINS}=await import('../src/data/coins.ts');
  // Unités du catalogue, travail par unité de difficulté, récompense de référence.
  const refs={BTC:[1e12,2**32,3.125],LTC:[1e9,2**32,6.25],ZEC:[1e3,24576,1.25],
    ETC:[1e9,1,1.6384],XMR:[1e3,1,.6],ERG:[1e6,1,3],RVN:[1e6,2**32,1250],
    KAS:[1e12,2,1.8354048],ALPH:[1e12,null,.1433]};
  assert.equal(models.length,20);
  assert.deepEqual(new Set(models.map(m=>m.coin)),new Set(Object.keys(refs)));
  for(const m of models){
    const c=m.coin,[unit,work,reward]=refs[c];
    assert.equal(COINS[c].blockReward,reward);
    assert.ok(m.priceUSD>0&&m.powerWatts>0&&m.hashrate>0);
    const diff=c==='BTC'?1e14:COINS[c].defaultDifficulty;
    const net={prices:{[c]:2},difficulties:{[c]:diff},networkHashrates:{ALPH:5e15},dogeDifficulty:3e7,dogePriceUSD:.06};
    const r=calculateMiningProfitability(m,.214,2,net,{...options,hoursPerDay:12});
    const hashes=m.hashrate*unit*86400;
    const blocks=c==='ALPH'?hashes/5e15*2:hashes/(diff*work);
    const doge=c==='LTC'?hashes/(3e7*2**32)*10000*.9:0;
    const cost=24*m.powerWatts*.214/1000;
    close(r.expectedBlocksPerDay,blocks);
    close(r.dailyCoins,blocks*reward*.9);
    close(r.dailySecondaryCoins??0,doge);
    close(r.dailyRevenueUSD,blocks*reward*.9*2+doge*.06);
    close(r.dailyPowerCostUSD,cost);
    close(r.monthlyProfitUSD,(r.dailyRevenueUSD-cost)*30.4375);
    close(r.yearlyProfitUSD-r.netProfitAfter1YearUSD,m.priceUSD*2);
    close(calculateMiningProfitability(m,r.breakEvenKwhUSD,2,net,{...options,hoursPerDay:12}).dailyProfitUSD,0);
  }
});
test('API en panne, données partielles et cours de secours plus récent',async t=>{
  const {getBitcoinNetworkData}=await import('../src/lib/btcApi.ts');
  const {getLiveMarketSnapshot}=await import('../src/lib/liveMarket.ts');
  const mock=t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')});
  assert.equal(await getBitcoinNetworkData(),null);
  const missing=await getLiveMarketSnapshot();
  assert.equal(missing.isLive,false);
  assert.equal(missing.btcPriceUSD,null);
  const now=Date.now()/1000;
  mock.mock.mockImplementation(async url=>Response.json(
    url.includes('coingecko')?{bitcoin:{usd:50000,eur:40000,last_updated_at:now},litecoin:{usd:10,last_updated_at:now},kaspa:{last_updated_at:now}}:
    url.endsWith('/prices')?{USD:47000,EUR:40000,time:now-600}:
    url.includes('tip/height')?980000:{currentDifficulty:100,currentHashrate:1e19}));
  const n=await getBitcoinNetworkData();
  const publicRates=await getLiveMarketSnapshot();
  assert.equal(publicRates.btcPriceUSD,n.btcPriceUSD);
  assert.equal(publicRates.eurPerUsd,.8);
  assert.equal(publicRates.source,n.btcSource);
  assert.equal(n.btcSource,'CoinGecko');
  assert.equal(n.prices.BTC,50000);
  assert.equal(n.liveStatus.LTC,false);
  assert.equal(n.quoteTimes.KAS,undefined);
  assert.equal(n.liveStatus.ERG,false);
  for(const v of Object.values(n.prices))assert.ok(Number.isFinite(v)&&v>0);
});
