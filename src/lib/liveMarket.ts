import {bitcoinQuote,COIN_PRICES_URL} from './btcApi.ts';

export interface LiveMarketSnapshot {
  isLive: boolean;
  status: 'live' | 'degraded';
  btcPriceUSD: number | null;
  btcPriceEUR: number | null;
  eurPerUsd: number | null;
  blockHeight: number | null;
  blockRewardBTC: number | null;
  difficulty: number | null;
  networkHashrateEH: number | null;
  difficultyChangePercent: number | null;
  remainingBlocks: number | null;
  estimatedRetargetDate: string | null;
  fastestFeeSatVb: number | null;
  halfHourFeeSatVb: number | null;
  updatedAt: string;
  source: string;
  warnings: string[];
}

const MEMPOOL_BASE = 'https://mempool.space/api';

async function fetchJson<T>(url: string, revalidateSeconds = 300): Promise<T> {
  const res = await fetch(url, {
    next: { revalidate: revalidateSeconds },
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${url}`);
  }
  return (await res.json()) as T;
}

async function fetchText(url: string, revalidateSeconds = 300): Promise<string> {
  const res = await fetch(url, {
    next: { revalidate: revalidateSeconds },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${url}`);
  }
  return res.text();
}

export function getBitcoinBlockReward(blockHeight: number): number {
  const halvings = Math.floor(blockHeight / 210_000);
  if (halvings >= 33) return 0;
  return 50 / 2 ** halvings;
}

/**
 * Récupération serveur en direct SANS aucun prix/ajustement hardcodé silencieux
 * (évite de retomber en secret sur $43 014 / +4,63 % comme signalé dans l'audit).
 */
export async function getLiveMarketSnapshot(): Promise<LiveMarketSnapshot> {
  const warnings: string[] = [];

  const [pricesRes, diffRes, heightRes, hashrateRes, feesRes, alternate] =
    await Promise.allSettled([
      fetchJson<{ USD?: number; EUR?: number; time?: number }>(`${MEMPOOL_BASE}/v1/prices`, 60),
      fetchJson<{
        difficultyChange?: number;
        remainingBlocks?: number;
        estimatedRetargetDate?: number;
      }>(`${MEMPOOL_BASE}/v1/difficulty-adjustment`, 60),
      fetchText(`${MEMPOOL_BASE}/blocks/tip/height`, 60),
      fetchJson<{ currentDifficulty?: number; currentHashrate?: number }>(
        `${MEMPOOL_BASE}/v1/mining/hashrate/1w`,
        60
      ),
      fetchJson<{ fastestFee?: number; halfHourFee?: number }>(
        `${MEMPOOL_BASE}/v1/fees/recommended`,
        120
      ),
      fetchJson<Parameters<typeof bitcoinQuote>[1]>(COIN_PRICES_URL,120),
    ]);

  const {btcPriceUSD,btcPriceEUR,timestamp,source}=bitcoinQuote(
    pricesRes.status==='fulfilled'?pricesRes.value:undefined,
    alternate.status==='fulfilled'?alternate.value:undefined
  );
  if(!timestamp)warnings.push('Cours BTC indisponible.');
  const eurPerUsd=btcPriceUSD&&btcPriceEUR?btcPriceEUR/btcPriceUSD:null;
  const stamp=timestamp?timestamp*1000:null;

  let blockHeight: number | null = null;
  let blockRewardBTC: number | null = null;
  if (heightRes.status === 'fulfilled') {
    const parsed = Number(heightRes.value.trim());
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      blockHeight = parsed;
      blockRewardBTC = getBitcoinBlockReward(parsed);
    }
  } else {
    warnings.push('Hauteur de bloc indisponible.');
  }

  let difficultyChangePercent: number | null = null;
  let remainingBlocks: number | null = null;
  let estimatedRetargetDate: string | null = null;
  if (diffRes.status === 'fulfilled' && diffRes.value) {
    if (typeof diffRes.value.difficultyChange === 'number') {
      difficultyChangePercent = Number(diffRes.value.difficultyChange.toFixed(2));
    }
    if (typeof diffRes.value.remainingBlocks === 'number') {
      remainingBlocks = diffRes.value.remainingBlocks;
    }
    if (typeof diffRes.value.estimatedRetargetDate === 'number' && Math.abs(diffRes.value.estimatedRetargetDate)<8.64e15) {
      estimatedRetargetDate = new Date(
        diffRes.value.estimatedRetargetDate
      ).toISOString();
    }
  } else {
    warnings.push('Ajustement de difficulté indisponible.');
  }

  let difficulty: number | null = null;
  let networkHashrateEH: number | null = null;
  if (hashrateRes.status === 'fulfilled' && hashrateRes.value) {
    if (typeof hashrateRes.value.currentDifficulty === 'number') {
      difficulty = hashrateRes.value.currentDifficulty;
    }
    if (typeof hashrateRes.value.currentHashrate === 'number') {
      networkHashrateEH = Number((hashrateRes.value.currentHashrate / 1e18).toFixed(2));
    }
  } else {
    warnings.push('Difficulté / hashrate réseau indisponible.');
  }

  let fastestFeeSatVb: number | null = null;
  let halfHourFeeSatVb: number | null = null;
  if (feesRes.status === 'fulfilled' && feesRes.value) {
    if (typeof feesRes.value.fastestFee === 'number') {
      fastestFeeSatVb = feesRes.value.fastestFee;
    }
    if (typeof feesRes.value.halfHourFee === 'number') {
      halfHourFeeSatVb = feesRes.value.halfHourFee;
    }
  }

  const isLive = Boolean(stamp && Date.now() - stamp < 300000 && btcPriceUSD && difficulty && blockRewardBTC !== null);

  return {
    isLive,
    status: isLive ? 'live' : 'degraded',
    btcPriceUSD,
    btcPriceEUR,
    eurPerUsd,
    blockHeight,
    blockRewardBTC,
    difficulty,
    networkHashrateEH,
    difficultyChangePercent,
    remainingBlocks,
    estimatedRetargetDate,
    fastestFeeSatVb,
    halfHourFeeSatVb,
    updatedAt: new Date(stamp ?? Date.now()).toISOString(),
    source,
    warnings,
  };
}
