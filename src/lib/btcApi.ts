import type { CoinId, NetworkData } from '@/types/mining';
import { COINS } from '@/data/coins';

async function fetchJsonSafe(url: string, revalidate = 90) {
  try {
    const res = await fetch(url, {
      next: { revalidate },
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const positiveNumber = (val: unknown): number | null => {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
};

export const COIN_PRICES_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,kaspa,alephium,litecoin,dogecoin,monero,zcash,ethereum-classic,ravencoin,ergo&vs_currencies=usd,eur&include_last_updated_at=true';

export function bitcoinQuote(prices?:{USD?:number;EUR?:number;time?:number},altPrices?:{
  bitcoin?:{usd?:number;eur?:number;last_updated_at?:number}
}){
  const usable = (usd:unknown,eur:unknown,time:unknown) => {
    const seconds=positiveNumber(time);
    return positiveNumber(usd) && positiveNumber(eur) && seconds && seconds<=Date.now()/1000+300 ? seconds : 0;
  };
  const primaryTime=usable(prices?.USD,prices?.EUR,prices?.time);
  const backupTime=usable(altPrices?.bitcoin?.usd,altPrices?.bitcoin?.eur,altPrices?.bitcoin?.last_updated_at);
  const usePrimary=primaryTime>0 && (Date.now()/1000-primaryTime<300 || primaryTime>=backupTime);
  const btcPriceUSD = positiveNumber(usePrimary ? prices?.USD : altPrices?.bitcoin?.usd);
  const btcPriceEUR = positiveNumber(usePrimary ? prices?.EUR : altPrices?.bitcoin?.eur);
  const timestamp = positiveNumber(usePrimary ? prices?.time : altPrices?.bitcoin?.last_updated_at);
  if(!primaryTime&&!backupTime)return {btcPriceUSD:null,btcPriceEUR:null,timestamp:null,source:'indisponible'};
  return {btcPriceUSD,btcPriceEUR,timestamp,source:usePrimary?'mempool.space':'CoinGecko'};
}

export async function getBitcoinNetworkData(): Promise<NetworkData | null> {
  const [
    prices, height,
    btcHashrate,
    btcDiffAdj,
    altPrices,
    kasNet,
    kasReward,
    ltcHashrate,
    dogeStats,
    xmrStats,
    zecStats,
    etcStats,
    rvnStats,
    ergStats,
    ergBlocks,
    alphStats,
  ] = await Promise.all([
    fetchJsonSafe('https://mempool.space/api/v1/prices', 60),
    fetchJsonSafe('https://mempool.space/api/blocks/tip/height', 60),
    fetchJsonSafe('https://mempool.space/api/v1/mining/hashrate/1w', 60),
    fetchJsonSafe('https://mempool.space/api/v1/difficulty-adjustment', 60),
    fetchJsonSafe(
      COIN_PRICES_URL,
      120
    ),
    fetchJsonSafe('https://api.kaspa.org/info/network', 90),
    fetchJsonSafe('https://api.kaspa.org/info/blockreward', 300),
    fetchJsonSafe('https://litecoinspace.org/api/v1/mining/hashrate/1w', 90),
    fetchJsonSafe('https://api.blockchair.com/dogecoin/stats', 120),
    fetchJsonSafe('https://api.blockchair.com/monero/stats', 90),
    fetchJsonSafe('https://zec.2miners.com/api/stats', 90),
    fetchJsonSafe('https://etc.2miners.com/api/stats', 90),
    fetchJsonSafe('https://rvn.2miners.com/api/stats', 90),
    fetchJsonSafe('https://erg.2miners.com/api/stats', 90),
    fetchJsonSafe('https://api.ergoplatform.com/api/v1/blocks?limit=1', 300),
    fetchJsonSafe('https://backend.mainnet.alephium.org/blocks?limit=1', 90),
  ]);

  const parse2MinersDiff = (stats: { nodes?: { difficulty?: string | number }[] } | null) =>
    positiveNumber(stats?.nodes?.[0]?.difficulty);

  const {btcPriceUSD,btcPriceEUR,timestamp,source}=bitcoinQuote(prices,altPrices);
  const btcDiff = positiveNumber(btcHashrate?.currentDifficulty);
  const hashrate = positiveNumber(btcHashrate?.currentHashrate);
  if (!timestamp || timestamp > Date.now()/1000 + 300 || !btcPriceUSD || !btcPriceEUR ||
      !btcDiff || !hashrate || !Number.isSafeInteger(height) || height <= 0) return null;
  const reward = 50 / 2 ** Math.floor(height / 210000);
  const btcIsFullyLive = Date.now() - timestamp * 1000 < 300000;

  const kasPrice = positiveNumber(altPrices?.kaspa?.usd);
  const alphPrice = positiveNumber(altPrices?.alephium?.usd);
  const ltcPrice = positiveNumber(altPrices?.litecoin?.usd);
  const xmrPrice = positiveNumber(altPrices?.monero?.usd);
  const zecPrice = positiveNumber(altPrices?.zcash?.usd);
  const etcPrice = positiveNumber(altPrices?.['ethereum-classic']?.usd);
  const rvnPrice = positiveNumber(altPrices?.ravencoin?.usd);
  const ergPrice = positiveNumber(altPrices?.ergo?.usd);

  const kasDiff = positiveNumber(kasNet?.difficulty) ?? COINS.KAS.defaultDifficulty;
  const kasBlockReward = positiveNumber(kasReward?.blockreward) ?? COINS.KAS.blockReward;
  const ltcDiff = positiveNumber(ltcHashrate?.currentDifficulty) ?? COINS.LTC.defaultDifficulty;
  const dogeDiff = positiveNumber(dogeStats?.data?.difficulty) ?? 25000000;

  const xmrDiffLive = positiveNumber(xmrStats?.data?.difficulty);
  const zecDiffLive = parse2MinersDiff(zecStats);
  const etcDiffLive = parse2MinersDiff(etcStats);
  const rvnDiffLive = parse2MinersDiff(rvnStats);
  const ergDiffLive = parse2MinersDiff(ergStats);

  const ergRewardRaw = positiveNumber(ergBlocks?.items?.[0]?.minerReward);
  const ergBlockReward = ergRewardRaw ? ergRewardRaw / 1e9 : COINS.ERG.blockReward;

  const alphHashrateLive = positiveNumber(alphStats?.blocks?.[0]?.hashRate);


  const liveStatus: Record<CoinId, boolean> = {
    BTC: btcIsFullyLive,
    KAS: Boolean(kasPrice && positiveNumber(kasNet?.difficulty) && positiveNumber(kasReward?.blockreward)),
    ALPH: false, // Récompense indicative même si le débit est disponible.
    LTC: Boolean(ltcPrice && positiveNumber(ltcHashrate?.currentDifficulty) && positiveNumber(dogeStats?.data?.difficulty) && positiveNumber(altPrices?.dogecoin?.usd) && Math.abs(Date.now()-Number(altPrices?.dogecoin?.last_updated_at)*1000)<300000),
    XMR: Boolean(xmrPrice && xmrDiffLive),
    ZEC: Boolean(zecPrice && zecDiffLive),
    ETC: Boolean(etcPrice && etcDiffLive),
    RVN: Boolean(rvnPrice && rvnDiffLive),
    ERG: Boolean(ergPrice && ergDiffLive && ergRewardRaw),
  };

  const sampledAt = Date.now();
  const quoteTimes: Partial<Record<CoinId, number>> = { BTC: timestamp * 1000 };
  const names = { KAS:'kaspa', ALPH:'alephium', LTC:'litecoin', XMR:'monero', ZEC:'zcash',
    ETC:'ethereum-classic', RVN:'ravencoin', ERG:'ergo' };
  for (const [symbol, key] of Object.entries(names)) {
    const coin = symbol as CoinId;
    const time = positiveNumber(altPrices?.[key]?.last_updated_at);
    if (positiveNumber(altPrices?.[key]?.usd) && time && time*1000 <= sampledAt + 300000) quoteTimes[coin] = time*1000;
    liveStatus[coin] = liveStatus[coin] && !!quoteTimes[coin] && sampledAt - quoteTimes[coin]! < 300000;
  }
  for(const [id,stats] of [['ZEC',zecStats],['ETC',etcStats],['RVN',rvnStats],['ERG',ergStats]] as const){
    const beat=positiveNumber(stats?.nodes?.[0]?.lastBeat);
    if(!beat || Math.abs(sampledAt-beat*1000)>300000) liveStatus[id]=false;
  }
  const updatedAt = new Date(timestamp * 1000).toLocaleString('fr-FR', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris',
  });

  return {
    blockHeight: height, quoteTimes, sampledAt,
    btcSource: source,
    btcPriceUSD,
    btcPriceEUR,
    difficulty: btcDiff,
    networkHashrateEH: hashrate / 1e18,
    difficultyChangePercent:
      typeof btcDiffAdj?.difficultyChange === 'number' && Number.isFinite(btcDiffAdj.difficultyChange)
        ? btcDiffAdj.difficultyChange
        : 0,
    remainingBlocks:
      typeof btcDiffAdj?.remainingBlocks === 'number' && Number.isFinite(btcDiffAdj.remainingBlocks)
        ? btcDiffAdj.remainingBlocks
        : 0,
    blockReward: reward,
    updatedAt,
    prices: {
      BTC: btcPriceUSD,
      KAS: kasPrice ?? COINS.KAS.defaultPriceUSD,
      ALPH: alphPrice ?? COINS.ALPH.defaultPriceUSD,
      LTC: ltcPrice ?? COINS.LTC.defaultPriceUSD,
      XMR: xmrPrice ?? COINS.XMR.defaultPriceUSD,
      ZEC: zecPrice ?? COINS.ZEC.defaultPriceUSD,
      ETC: etcPrice ?? COINS.ETC.defaultPriceUSD,
      RVN: rvnPrice ?? COINS.RVN.defaultPriceUSD,
      ERG: ergPrice ?? COINS.ERG.defaultPriceUSD,
    },
    dogePriceUSD: positiveNumber(altPrices?.dogecoin?.usd) ?? 0.20,
    difficulties: {
      BTC: btcDiff,
      KAS: kasDiff,
      ALPH: COINS.ALPH.defaultDifficulty,
      LTC: ltcDiff,
      XMR: xmrDiffLive ?? COINS.XMR.defaultDifficulty,
      ZEC: zecDiffLive ?? COINS.ZEC.defaultDifficulty,
      ETC: etcDiffLive ?? COINS.ETC.defaultDifficulty,
      RVN: rvnDiffLive ?? COINS.RVN.defaultDifficulty,
      ERG: ergDiffLive ?? COINS.ERG.defaultDifficulty,
    },
    dogeDifficulty: dogeDiff,
    networkHashrates: {
      ALPH: alphHashrateLive ?? COINS.ALPH.defaultNetworkHashrate,
    },
    blockRewards: {
      BTC: reward,
      KAS: kasBlockReward,
      ALPH: COINS.ALPH.blockReward,
      LTC: COINS.LTC.blockReward,
      XMR: COINS.XMR.blockReward,
      ZEC: COINS.ZEC.blockReward,
      ETC: COINS.ETC.blockReward,
      RVN: COINS.RVN.blockReward,
      ERG: ergBlockReward,
    },
    liveStatus,
  };
}