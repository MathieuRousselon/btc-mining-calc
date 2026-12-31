export type CoinId = 'BTC' | 'KAS' | 'ALPH' | 'LTC' | 'XMR' | 'ZEC' | 'ETC' | 'RVN' | 'ERG';
export type TariffType = 'residential' | 'industrial';

export interface CoinConfig {
  id: CoinId;
  name: string;
  symbol: string;
  algorithm: string;
  hardwareType: 'ASIC' | 'CPU' | 'GPU';
  hashrateUnit: 'TH/s' | 'GH/s' | 'MH/s' | 'kH/s' | 'kSol/s';
  unitMultiplier: number;
  calcMode: 'difficulty' | 'networkHashrate';
  difficultyFactor: number;
  blockReward: number;
  defaultDifficulty: number;
  defaultNetworkHashrate: number;
  defaultPriceUSD: number;
}

export interface AsicMiner {
  id: string;
  coin: CoinId;
  name: string;
  manufacturer: string;
  hashrate: number;
  powerWatts: number;
  priceUSD: number;
  noiseDb?: number;
  priceSourceUrl: string;
}

export interface CountryData {
  code: string;
  name: string;
  residentialKwhUSD: number;
  industrialKwhUSD: number;
  legalStatus: 'legal' | 'restricted' | 'banned';
  notes: string;
}

export interface NetworkData {
  blockHeight: number;
  btcSource: string;
  quoteTimes: Partial<Record<CoinId, number>>;
  sampledAt: number;
  btcPriceUSD: number;
  btcPriceEUR: number;
  difficulty: number;
  networkHashrateEH: number;
  difficultyChangePercent: number;
  remainingBlocks: number;
  blockReward: number;
  updatedAt: string;
  prices: Record<CoinId, number>;
  dogePriceUSD: number;
  difficulties: Record<CoinId, number>;
  dogeDifficulty: number;
  networkHashrates: Partial<Record<CoinId, number>>;
  blockRewards: Record<CoinId, number>;
  liveStatus: Record<CoinId, boolean>;
}

export interface SimulationOptions {
  poolFeePercent: number;
  isSoloMining: boolean;
  useHeatRecovery: boolean;
  hoursPerDay?: number;
  heatCreditPerKwhUSD: number;
  customHardwarePriceUSD?: number;
}

export interface CalculationResult {
  grossRevenueUSD: number;
  expectedBlocksPerDay: number;
  dailyCoins: number;
  dailySecondaryCoins?: number;
  dailyRevenueUSD: number;
  dailyPowerCostUSD: number;
  effectiveDailyPowerCostUSD: number;
  dailyProfitUSD: number;
  monthlyProfitUSD: number;
  yearlyProfitUSD: number;
  totalHardwareCostUSD: number;
  netProfitAfter1YearUSD: number; // Gain sur 365j MOINS le prix d'achat de la machine
  roiDays: number | null;
  isProfitable: boolean;
  breakEvenKwhUSD: number;
  breakEvenCoinPriceUSD: number;
  soloBlockDays: number | null;
}

export interface PoolConfig {
  coin: string;
  name: string;
  algorithm: string;
  port: number;
  protocol: string;
  host: string;
  feePplns: number;
  feeSolo: number;
  minPayout: string;
  status: 'live' | 'beta' | 'coming_soon';
  isNewLaunch?: boolean;
  notes: string;
}

export interface WaitlistEntry {
  id: string;
  email: string;
  coin: string;
  payoutMode: 'PPLNS' | 'SOLO';
  workerName: string;
  hashrateNote: string;
  createdAt: string;
}
