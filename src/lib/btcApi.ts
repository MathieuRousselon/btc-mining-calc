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
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,kaspa,alephium,litecoin,dogecoin,monero,zcash,ethereum-classic,ravencoin,ergo&vs_currencies=usd,eur&include_last_updated_at=true',
      360
    ),
    fetchJsonSafe('https://api.kaspa.org/info/network', 90),
    fetchJsonSafe('https://api.kaspa.org/info/blockreward', 300),
    fetchJsonSafe('https://litecoinspace.org/api/v1/mining/hashrate/1w', 90),
    fetchJsonSafe('https://api.blockchair.com/dogecoin/stats', 120),
    fetchJsonSafe('https://xmr.2miners.com/api/stats', 90),
    fetchJsonSafe('https://zec.2miners.com/api/stats', 90),
    fetchJsonSafe('https://etc.2miners.com/api/stats', 90),
    fetchJsonSafe('https://rvn.2miners.com/api/stats', 90),
    fetchJsonSafe('https://erg.2miners.com/api/stats', 90),
    fetchJsonSafe('https://api.ergoplatform.com/api/v1/blocks?limit=1', 300),
    fetchJsonSafe('https://alph.2miners.com/api/stats', 90),
  ]);

  const parse2MinersDiff = (stats: { nodes?: { difficulty?: string | number }[] } | null) =>
    positiveNumber(stats?.nodes?.[0]?.difficulty);

  const parse2MinersHashrate = (stats: { nodes?: { networkhashps?: string | number }[] } | null) =>
    positiveNumber(stats?.nodes?.[0]?.networkhashps);

  const usePrimary = positiveNumber(prices?.USD) && positiveNumber(prices?.EUR) && positiveNumber(prices?.time);
  const btcPriceUSD = positiveNumber(usePrimary ? prices.USD : altPrices?.bitcoin?.usd);
  const btcPriceEUR = positiveNumber(usePrimary ? prices.EUR : altPrices?.bitcoin?.eur);
  const timestamp = positiveNumber(usePrimary ? prices.time : altPrices?.bitcoin?.last_updated_at);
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

  const xmrDiffLive = parse2MinersDiff(xmrStats);
  const zecDiffLive = parse2MinersDiff(zecStats);
  const etcDiffLive = parse2MinersDiff(etcStats);
  const rvnDiffLive = parse2MinersDiff(rvnStats);
  const ergDiffLive = parse2MinersDiff(ergStats);

  const ergRewardRaw = positiveNumber(ergBlocks?.items?.[0]?.minerReward);
  const ergBlockReward = ergRewardRaw ? ergRewardRaw / 1e9 : COINS.ERG.blockReward;

  const alphHashrateLive = parse2MinersHashrate(alphStats);
  const alphDiffLive = parse2MinersDiff(alphStats);

  const liveStatus: Record<CoinId, boolean> = {
    BTC: btcIsFullyLive,
    KAS: Boolean(kasPrice && positiveNumber(kasNet?.difficulty)),
    ALPH: Boolean(alphPrice && alphHashrateLive),
    LTC: Boolean(ltcPrice && positiveNumber(ltcHashrate?.currentDifficulty)),
    XMR: Boolean(xmrPrice && xmrDiffLive),
    ZEC: Boolean(zecPrice && zecDiffLive),
    ETC: Boolean(etcPrice && etcDiffLive),
    RVN: Boolean(rvnPrice && rvnDiffLive),
    ERG: Boolean(ergPrice && ergDiffLive),
  };

  const sampledAt = Date.now();
  const quoteTimes: Partial<Record<CoinId, number>> = { BTC: timestamp * 1000 };
  const names = { KAS:'kaspa', ALPH:'alephium', LTC:'litecoin', XMR:'monero', ZEC:'zcash',
    ETC:'ethereum-classic', RVN:'ravencoin', ERG:'ergo' };
  for (const [symbol, key] of Object.entries(names)) {
    const coin = symbol as CoinId;
    const time = positiveNumber(altPrices?.[key]?.last_updated_at);
    if (time && time*1000 <= sampledAt + 300000) quoteTimes[coin] = time*1000;
    liveStatus[coin] = liveStatus[coin] && !!quoteTimes[coin] && sampledAt - quoteTimes[coin]! < 300000;
  }
  const updatedAt = new Date(timestamp * 1000).toLocaleString('fr-FR', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris',
  });

  return {
    blockHeight: height, quoteTimes, sampledAt,
    btcSource: usePrimary ? 'mempool.space' : 'CoinGecko',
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
      ALPH: alphDiffLive ?? COINS.ALPH.defaultDifficulty,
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