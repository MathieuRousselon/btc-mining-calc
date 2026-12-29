export const HALVING_2028_BLOCK = 1_050_000;
export const ROI_WARNING_DAYS = 1460; // 4 ans
const TWO_POW_32 = 4_294_967_296;

export function estimateDaysUntilHalving2028(currentBlockHeight: number): number {
  const remaining = Math.max(0, HALVING_2028_BLOCK - currentBlockHeight);
  return Math.round((remaining * 10) / 1440);
}

/**
 * Corrige le bug signalé dans l'audit : "économie 0 % sur 6 mois calculée comme sur 12 mois".
 */
export function calculatePoolFeeSavingsUSD(
  dailyGrossRevenueUSD: number,
  standardFeePercent: number,
  promoFeePercent: number,
  durationMonths: number
): number {
  const feeDiff = Math.max(0, standardFeePercent - promoFeePercent) / 100;
  const days = Math.max(0, durationMonths) * 30.4375;
  return dailyGrossRevenueUSD * feeDiff * days;
}

export function classifyRoi(roiDays: number | null): {
  status: 'unprofitable' | 'healthy' | 'caution' | 'obsolescence_risk';
  label: string;
} {
  if (roiDays === null || !Number.isFinite(roiDays) || roiDays <= 0) {
    return {
      status: 'unprofitable',
      label: 'Non rentable au tarif électrique et cours actuels',
    };
  }
  if (roiDays > ROI_WARNING_DAYS) {
    return {
      status: 'obsolescence_risk',
      label: `> 4 ans (${Math.round(roiDays)} j) — risque élevé d’obsolescence avant amortissement`,
    };
  }
  if (roiDays > 730) {
    return {
      status: 'caution',
      label: `${Math.round(roiDays)} j (~${(roiDays / 365).toFixed(1)} ans) — sensible à la difficulté et au halving`,
    };
  }
  return {
    status: 'healthy',
    label: `${Math.round(roiDays)} j (~${(roiDays / 365).toFixed(1)} ans)`,
  };
}

export function dailyBtcFromSha256(
  hashrateTH: number,
  difficulty: number,
  blockRewardBTC: number,
  poolFeePercent = 0
): number {
  if (hashrateTH <= 0 || difficulty <= 0 || blockRewardBTC <= 0) return 0;
  const gross = (hashrateTH * 1e12 * 86_400 * blockRewardBTC) / (difficulty * TWO_POW_32);
  return gross * Math.max(0, 1 - poolFeePercent / 100);
}

export interface MinerVsDcaInput {
  hardwareCostUSD: number;
  hashrateTH: number;
  powerWatts: number;
  electricityUSDPerKwh: number;
  poolFeePercent: number;
  btcStartPriceUSD: number;
  btcEndPriceUSD: number;
  difficulty: number;
  blockRewardBTC: number;
  currentBlockHeight: number;
  horizonDays: number;
  includeHalving2028: boolean;
  annualDifficultyGrowthPct: number;
}

export interface MinerVsDcaResult {
  horizonDays: number;
  halvingAppliedAtDay: number | null;
  totalElectricityUSD: number;
  totalMiningSpendUSD: number;
  minedBtc: number;
  miningEffectiveCostPerBtcUSD: number | null;
  miningFinalValueUSD: number;
  dcaBtcBought: number;
  dcaFinalValueUSD: number;
  btcDifference: number; // positif = miner gagne en BTC
  verdict: 'mining' | 'buying' | 'tie';
}

export function compareMinerVsDca(input: MinerVsDcaInput): MinerVsDcaResult {
  const days = Math.max(1, Math.round(input.horizonDays));
  const dailyPowerKwh = (Math.max(0, input.powerWatts) * 24) / 1000;
  const dailyPowerCostUSD = dailyPowerKwh * Math.max(0, input.electricityUSDPerKwh);
  const daysToHalving = input.currentBlockHeight >= HALVING_2028_BLOCK ? Infinity : estimateDaysUntilHalving2028(input.currentBlockHeight);
  const dailyDiffFactor =
    Math.pow(1 + Math.max(-0.5, input.annualDifficultyGrowthPct / 100), 1 / 365);

  let minedBtc = 0;
  let dcaBtcBought =
    input.btcStartPriceUSD > 0
      ? Math.max(0, input.hardwareCostUSD) / input.btcStartPriceUSD
      : 0;
  let halvingAppliedAtDay: number | null = null;

  for (let d = 0; d < days; d++) {
    const progress = days > 1 ? d / (days - 1) : 0;
    const priceToday =
      input.btcStartPriceUSD +
      (input.btcEndPriceUSD - input.btcStartPriceUSD) * progress;

    const rewardToday =
      input.includeHalving2028 && d >= daysToHalving
        ? input.blockRewardBTC / 2
        : input.blockRewardBTC;

    if (input.includeHalving2028 && d === daysToHalving && halvingAppliedAtDay === null) {
      halvingAppliedAtDay = d;
    }

    const diffToday = input.difficulty * Math.pow(dailyDiffFactor, d);
    minedBtc += dailyBtcFromSha256(
      input.hashrateTH,
      diffToday,
      rewardToday,
      input.poolFeePercent
    );

    if (priceToday > 0 && dailyPowerCostUSD > 0) {
      dcaBtcBought += dailyPowerCostUSD / priceToday;
    }
  }

  const totalElectricityUSD = dailyPowerCostUSD * days;
  const totalMiningSpendUSD = Math.max(0, input.hardwareCostUSD) + totalElectricityUSD;
  const miningEffectiveCostPerBtcUSD =
    minedBtc > 0 ? totalMiningSpendUSD / minedBtc : null;
  const miningFinalValueUSD = minedBtc * input.btcEndPriceUSD;
  const dcaFinalValueUSD = dcaBtcBought * input.btcEndPriceUSD;
  const btcDifference = minedBtc - dcaBtcBought;

  const eps = 1e-8;
  const verdict: 'mining' | 'buying' | 'tie' =
    btcDifference > eps ? 'mining' : btcDifference < -eps ? 'buying' : 'tie';

  return {
    horizonDays: days,
    halvingAppliedAtDay,
    totalElectricityUSD,
    totalMiningSpendUSD,
    minedBtc,
    miningEffectiveCostPerBtcUSD,
    miningFinalValueUSD,
    dcaBtcBought,
    dcaFinalValueUSD,
    btcDifference,
    verdict,
  };
}

export interface SoloLotteryResult {
  expectedBlocksPerDay: number;
  oddsPerBlockOneIn: number | null;
  probPerBlock: number;
  prob1Day: number;
  prob1Month: number;
  prob1Year: number;
  prob5Years: number;
  meanDaysToBlock: number | null;
  meanYearsToBlock: number | null;
}

export function calculateSoloLottery(
  hashrateTH: number,
  difficulty: number
): SoloLotteryResult {
  if (!Number.isFinite(hashrateTH) || !Number.isFinite(difficulty) || hashrateTH <= 0 || difficulty <= 0) {
    return {
      expectedBlocksPerDay: 0,
      oddsPerBlockOneIn: null,
      probPerBlock: 0,
      prob1Day: 0,
      prob1Month: 0,
      prob1Year: 0,
      prob5Years: 0,
      meanDaysToBlock: null,
      meanYearsToBlock: null,
    };
  }

  const lambdaDay = (hashrateTH * 1e12 * 86_400) / (difficulty * TWO_POW_32);
  const lambdaBlock = lambdaDay / 144;
  const probPerBlock = Math.min(1, lambdaBlock);

  return {
    expectedBlocksPerDay: lambdaDay,
    oddsPerBlockOneIn: probPerBlock > 0 ? 1 / probPerBlock : null,
    probPerBlock,
    prob1Day: -Math.expm1(-lambdaDay),
    prob1Month: -Math.expm1(-lambdaDay * 30.4375),
    prob1Year: -Math.expm1(-lambdaDay * 365.25),
    prob5Years: -Math.expm1(-lambdaDay * 365.25 * 5),
    meanDaysToBlock: lambdaDay > 0 ? 1 / lambdaDay : null,
    meanYearsToBlock: lambdaDay > 0 ? 1 / (lambdaDay * 365.25) : null,
  };
}

export interface ShareableSimParams {
  v?: string; start?: string; end?: string; fee?: string; diff?: string; growth?: string; height?: string; reward?: string; months?: string;
  country?: string;
  kwh?: string;
  hashrate?: string;
  watts?: string;
  hw?: string;
  halving?: '0' | '1';
}

export function buildShareableSimUrl(
  basePath: string,
  params: ShareableSimParams
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) qs.set(key, key === 'country' ? value.toLowerCase() : value);
  }
  const query = qs.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function validBudget(price: number, fee: number, qty: number, tariff: number) {
  return [price, fee, qty, tariff].every(Number.isFinite) && price >= 0 && price <= 1e9 &&
    fee >= 0 && fee <= 10 && Number.isInteger(qty) && qty >= 1 && qty <= 50 && tariff >= 0 && tariff <= 100;
}
