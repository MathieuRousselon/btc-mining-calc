import { CoinId, NetworkData } from '@/types/mining';
import { COINS } from '@/data/coins';

// Ratio de secours relevé sur mempool.space le 26/12/2026 (évite EUR=88000 incohérent ou division par 0)
const FALLBACK_USD_PER_EUR = 1.0694;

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

export async function getBitcoinNetworkData(): Promise<NetworkData> {
  const [
    prices,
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
    fetchJsonSafe('https://mempool.space/api/v1/mining/hashrate/1w', 60),
    fetchJsonSafe('https://mempool.space/api/v1/difficulty-adjustment', 60),
    fetchJsonSafe(
      'https://api.coingecko.com/api/v3/simple/price?ids=kaspa,alephium,litecoin,dogecoin,monero,zcash,ethereum-classic,ravencoin,ergo&vs_currencies=usd',
      90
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

  const liveBtcUsd = positiveNumber(prices?.USD);
  const liveBtcEur = positiveNumber(prices?.EUR);
  const liveBtcDiff = positiveNumber(btcHashrate?.currentDifficulty);
  const liveBtcHashrate = positiveNumber(btcHashrate?.currentHashrate);

  const btcPriceUSD = liveBtcUsd ?? COINS.BTC.defaultPriceUSD;
  const btcPriceEUR = liveBtcEur ?? Number((btcPriceUSD / FALLBACK_USD_PER_EUR).toFixed(2));
  const btcDiff = liveBtcDiff ?? COINS.BTC.defaultDifficulty;
  const btcIsFullyLive = Boolean(liveBtcUsd && liveBtcEur && liveBtcDiff);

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

  const updatedAt =
    btcIsFullyLive && typeof prices?.time === 'number'
      ? new Date(prices.time * 1000).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Paris',
      })
      : 'Mode secours (flux live indisponible)';

  return {
    btcPriceUSD,
    btcPriceEUR,
    difficulty: btcDiff,
    networkHashrateEH: liveBtcHashrate
      ? liveBtcHashrate / 1e18
      : COINS.BTC.defaultNetworkHashrate / 1e18,
    difficultyChangePercent:
      typeof btcDiffAdj?.difficultyChange === 'number' && Number.isFinite(btcDiffAdj.difficultyChange)
        ? btcDiffAdj.difficultyChange
        : 0,
    remainingBlocks:
      typeof btcDiffAdj?.remainingBlocks === 'number' && Number.isFinite(btcDiffAdj.remainingBlocks)
        ? btcDiffAdj.remainingBlocks
        : 0,
    blockReward: COINS.BTC.blockReward,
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
      BTC: COINS.BTC.blockReward,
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