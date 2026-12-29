import type { AsicMiner, CalculationResult, NetworkData, SimulationOptions } from '@/types/mining';
import { COINS } from '@/data/coins';

export function calculateMiningProfitability(
  asic: AsicMiner,
  kwhPriceUSD: number,
  quantity: number,
  network: NetworkData,
  options: SimulationOptions = {
    poolFeePercent: 1.5,
    isSoloMining: false,
    useHeatRecovery: false,
    heatCreditPerKwhUSD: 0,
  }
): CalculationResult {
  if (![kwhPriceUSD, quantity, options.poolFeePercent, options.customHardwarePriceUSD ?? asic.priceUSD].every(Number.isFinite)
      || kwhPriceUSD < 0 || !Number.isInteger(quantity) || quantity <= 0 || options.poolFeePercent < 0
      || options.poolFeePercent > 10 || (options.customHardwarePriceUSD ?? asic.priceUSD) < 0) throw new RangeError('Paramètres invalides');
  const coinConfig = COINS[asic.coin];
  const totalHashrateBase = asic.hashrate * coinConfig.unitMultiplier * quantity;
  const hours = options.hoursPerDay ?? 24;
  if (!(hours >= 0 && hours <= 24) || !Number.isFinite(totalHashrateBase) || totalHashrateBase <= 0 ||
      !Number.isFinite(asic.powerWatts) || asic.powerWatts <= 0 ||
      (options.useHeatRecovery && !(Number.isFinite(options.heatCreditPerKwhUSD) && options.heatCreditPerKwhUSD>=0)))
    throw new RangeError('Puissance, horaires ou récupération invalides');
  const secondsPerDay = hours * 3600;
  const currentPriceUSD = network.prices[asic.coin];
  const currentBlockReward = network.blockRewards?.[asic.coin] ?? coinConfig.blockReward;
  const effectiveFee = options.isSoloMining ? 0 : options.poolFeePercent / 100;

  if (!(currentPriceUSD>0 && currentBlockReward>=0 && Number.isFinite(currentPriceUSD) && Number.isFinite(currentBlockReward)))
    throw new RangeError('Cours ou récompense indisponible');
  let rawDailyCoins = 0;
  let expectedBlocksPerDay = 0;

  if (coinConfig.calcMode === 'networkHashrate') {
    const netHash = network.networkHashrates?.[asic.coin] || coinConfig.defaultNetworkHashrate;
    const share = totalHashrateBase / netHash;
    // Alephium Danube : 16 chaînes, un bloc par chaîne toutes les 8 s.
    const blocksPerDay = secondsPerDay * 16 / 8;
    rawDailyCoins = share * currentBlockReward * blocksPerDay;
    expectedBlocksPerDay = share * blocksPerDay;
  } else {
    const currentDifficulty = network.difficulties?.[asic.coin];
    if (!Number.isFinite(currentDifficulty) || currentDifficulty<=0) throw new RangeError('Difficulté indisponible');
    rawDailyCoins =
      (totalHashrateBase * currentBlockReward * secondsPerDay) /
      (currentDifficulty * coinConfig.difficultyFactor);
    expectedBlocksPerDay =
      (totalHashrateBase * secondsPerDay) / (currentDifficulty * coinConfig.difficultyFactor);
  }

  const dailyCoins = rawDailyCoins * (1 - effectiveFee);
  let dailyRevenueUSD = dailyCoins * currentPriceUSD;
  let dailySecondaryCoins: number | undefined = undefined;

  if (asic.coin === 'LTC') {
    const dogeDiff = network.dogeDifficulty || 25000000;
    const dogePrice = network.dogePriceUSD || 0.20;
    const rawDailyDoge = (totalHashrateBase * 10000 * secondsPerDay) / (dogeDiff * 4294967296);
    dailySecondaryCoins = rawDailyDoge * (1 - effectiveFee);
    dailyRevenueUSD += dailySecondaryCoins * dogePrice;
  }

  const dailyKwh = ((asic.powerWatts * quantity) / 1000) * hours;
  const dailyPowerCostUSD = dailyKwh * kwhPriceUSD;

  const credit = options.useHeatRecovery ? options.heatCreditPerKwhUSD : 0;
  const effectiveDailyPowerCostUSD = dailyPowerCostUSD - dailyKwh * credit;

  const dailyProfitUSD = dailyRevenueUSD - effectiveDailyPowerCostUSD;
  const monthlyProfitUSD = dailyProfitUSD * 30.4375;
  const yearlyProfitUSD = dailyProfitUSD * 365;

  // Prise en compte du prix d'achat réel du matériel
  const unitPrice =
    options.customHardwarePriceUSD !== undefined ? options.customHardwarePriceUSD : asic.priceUSD;
  const totalHardwareCostUSD = unitPrice * quantity;
  const netProfitAfter1YearUSD = yearlyProfitUSD - totalHardwareCostUSD;

  // Nombre exact de jours avant que la machine soit remboursée
  const roiDays =
    dailyProfitUSD > 0 ? Math.ceil(totalHardwareCostUSD / dailyProfitUSD) : null;

  const breakEvenKwhUSD = dailyKwh > 0 ? dailyRevenueUSD / dailyKwh + credit : 0;
  const secondaryRevenue = dailyRevenueUSD - dailyCoins * currentPriceUSD;
  const breakEvenCoinPriceUSD = dailyCoins > 0
    ? Math.max(0, (effectiveDailyPowerCostUSD - secondaryRevenue) / dailyCoins) : 0;

  const soloBlockDays =
    expectedBlocksPerDay > 0 ? Math.max(1, Math.round(1 / expectedBlocksPerDay)) : null;

  return {
    grossRevenueUSD: dailyRevenueUSD / (1 - effectiveFee),
    expectedBlocksPerDay,
    dailyCoins,
    dailySecondaryCoins,
    dailyRevenueUSD,
    dailyPowerCostUSD,
    effectiveDailyPowerCostUSD,
    dailyProfitUSD,
    monthlyProfitUSD,
    yearlyProfitUSD,
    totalHardwareCostUSD,
    netProfitAfter1YearUSD,
    roiDays,
    isProfitable: dailyProfitUSD > 0,
    breakEvenKwhUSD,
    breakEvenCoinPriceUSD,
    soloBlockDays,
  };
}