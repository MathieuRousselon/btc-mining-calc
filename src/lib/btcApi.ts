import { CoinId, NetworkData } from '@/types/mining';
import { COINS } from '@/data/coins';

async function fetchJsonSafe(url: string, revalidate = 90) {
  try {
    const res = await fetch(url, { next: { revalidate } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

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

  const parse2MinersDiff = (stats: { nodes?: { difficulty?: string | number }[] } | null) => {
    const raw = stats?.nodes?.[0]?.difficulty;
    return raw ? Number(raw) : null;
  };

  const parse2MinersHashrate = (stats: { nodes?: { networkhashps?: string | number }[] } | null) => {
    const raw = stats?.nodes?.[0]?.networkhashps;
    return raw ? Number(raw) : null;
  };

  const btcPriceUSD = prices?.USD ?? COINS.BTC.defaultPriceUSD;
  const btcDiff = btcHashrate?.currentDifficulty ?? COINS.BTC.defaultDifficulty;

  const kasDiff = kasNet?.difficulty ? Number(kasNet.difficulty) : COINS.KAS.defaultDifficulty;
  const kasBlockReward = kasReward?.blockreward ? Number(kasReward.blockreward) : COINS.KAS.blockReward;

  const ltcDiff = ltcHashrate?.currentDifficulty ? Number(ltcHashrate.currentDifficulty) : COINS.LTC.defaultDifficulty;
  const dogeDiff = dogeStats?.data?.difficulty ? Number(dogeStats.data.difficulty) : 25000000;

  const xmrDiff = parse2MinersDiff(xmrStats) ?? COINS.XMR.defaultDifficulty;
  const zecDiff = parse2MinersDiff(zecStats) ?? COINS.ZEC.defaultDifficulty;
  const etcDiff = parse2MinersDiff(etcStats) ?? COINS.ETC.defaultDifficulty;
  const rvnDiff = parse2MinersDiff(rvnStats) ?? COINS.RVN.defaultDifficulty;
  const ergDiff = parse2MinersDiff(ergStats) ?? COINS.ERG.defaultDifficulty;

  const ergRewardRaw = ergBlocks?.items?.[0]?.minerReward;
  const ergBlockReward = ergRewardRaw ? Number(ergRewardRaw) / 1e9 : COINS.ERG.blockReward;

  const alphHashrate = parse2MinersHashrate(alphStats) ?? COINS.ALPH.defaultNetworkHashrate;
  const alphDiff = parse2MinersDiff(alphStats) ?? COINS.ALPH.defaultDifficulty;

  const liveStatus: Record<CoinId, boolean> = {
    BTC: Boolean(prices?.USD && btcHashrate?.currentDifficulty),
    KAS: Boolean(altPrices?.kaspa?.usd && kasNet?.difficulty),
    ALPH: Boolean(altPrices?.alephium?.usd && parse2MinersHashrate(alphStats)),
    LTC: Boolean(altPrices?.litecoin?.usd && ltcHashrate?.currentDifficulty),
    XMR: Boolean(altPrices?.monero?.usd && parse2MinersDiff(xmrStats)),
    ZEC: Boolean(altPrices?.zcash?.usd && parse2MinersDiff(zecStats)),
    ETC: Boolean(altPrices?.['ethereum-classic']?.usd && parse2MinersDiff(etcStats)),
    RVN: Boolean(altPrices?.ravencoin?.usd && parse2MinersDiff(rvnStats)),
    ERG: Boolean(altPrices?.ergo?.usd && parse2MinersDiff(ergStats)),
  };

  const updatedAt = prices?.time
    ? new Date(prices.time * 1000).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Paris',
      })
    : 'En direct';

  return {
    btcPriceUSD,
    btcPriceEUR: prices?.EUR ?? 88000,
    difficulty: btcDiff,
    networkHashrateEH: btcHashrate?.currentHashrate ? btcHashrate.currentHashrate / 1e18 : 750,
    difficultyChangePercent: btcDiffAdj?.difficultyChange ?? 0,
    remainingBlocks: btcDiffAdj?.remainingBlocks ?? 1000,
    blockReward: COINS.BTC.blockReward,
    updatedAt,
    prices: {
      BTC: btcPriceUSD,
      KAS: altPrices?.kaspa?.usd ?? COINS.KAS.defaultPriceUSD,
      ALPH: altPrices?.alephium?.usd ?? COINS.ALPH.defaultPriceUSD,
      LTC: altPrices?.litecoin?.usd ?? COINS.LTC.defaultPriceUSD,
      XMR: altPrices?.monero?.usd ?? COINS.XMR.defaultPriceUSD,
      ZEC: altPrices?.zcash?.usd ?? COINS.ZEC.defaultPriceUSD,
      ETC: altPrices?.['ethereum-classic']?.usd ?? COINS.ETC.defaultPriceUSD,
      RVN: altPrices?.ravencoin?.usd ?? COINS.RVN.defaultPriceUSD,
      ERG: altPrices?.ergo?.usd ?? COINS.ERG.defaultPriceUSD,
    },
    dogePriceUSD: altPrices?.dogecoin?.usd ?? 0.20,
    difficulties: {
      BTC: btcDiff,
      KAS: kasDiff,
      ALPH: alphDiff,
      LTC: ltcDiff,
      XMR: xmrDiff,
      ZEC: zecDiff,
      ETC: etcDiff,
      RVN: rvnDiff,
      ERG: ergDiff,
    },
    dogeDifficulty: dogeDiff,
    networkHashrates: {
      ALPH: alphHashrate,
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