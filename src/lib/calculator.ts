import { AsicMiner, CalculationResult, NetworkData, SimulationOptions } from '@/types/mining';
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
    heatingOffsetPercent: 70,
  }
): CalculationResult {
  const coinConfig = COINS[asic.coin];
  const totalHashrateBase = asic.hashrate * coinConfig.unitMultiplier * quantity;
  const secondsPerDay = 86400;
  const currentPriceUSD = network.prices[asic.coin] || coinConfig.defaultPriceUSD;
  const currentBlockReward = network.blockRewards?.[asic.coin] || coinConfig.blockReward;
  const effectiveFee = options.isSoloMining ? 0 : options.poolFeePercent / 100;

  let rawDailyCoins = 0;
  let expectedBlocksPerDay = 0;

  if (coinConfig.calcMode === 'networkHashrate') {
    const netHash = network.networkHashrates?.[asic.coin] || coinConfig.defaultNetworkHashrate;
    const share = totalHashrateBase / netHash;
    const blocksPerDay = secondsPerDay;
    rawDailyCoins = share * currentBlockReward * blocksPerDay;
    expectedBlocksPerDay = share * blocksPerDay;
  } else {
    const currentDifficulty = network.difficulties?.[asic.coin] || coinConfig.defaultDifficulty;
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

  const dailyKwh = ((asic.powerWatts * quantity) / 1000) * 24;
  const dailyPowerCostUSD = dailyKwh * kwhPriceUSD;

  const effectiveDailyPowerCostUSD = options.useHeatRecovery
    ? dailyPowerCostUSD * (1 - options.heatingOffsetPercent / 100)
    : dailyPowerCostUSD;

  const dailyProfitUSD = dailyRevenueUSD - effectiveDailyPowerCostUSD;
  const monthlyProfitUSD = dailyProfitUSD * 30.42;
  const yearlyProfitUSD = dailyProfitUSD * 365;

  // Prise en compte du prix d'achat réel du matériel
  const unitPrice =
    options.customHardwarePriceUSD !== undefined ? options.customHardwarePriceUSD : asic.priceUSD;
  const totalHardwareCostUSD = unitPrice * quantity;
  const netProfitAfter1YearUSD = yearlyProfitUSD - totalHardwareCostUSD;

  // Nombre exact de jours avant que la machine soit remboursée
  const roiDays =
    dailyProfitUSD > 0 ? Math.ceil(totalHardwareCostUSD / dailyProfitUSD) : null;

  const heatMultiplier = options.useHeatRecovery ? 1 - options.heatingOffsetPercent / 100 : 1;
  const breakEvenKwhUSD =
    dailyKwh > 0 && heatMultiplier > 0 ? dailyRevenueUSD / (dailyKwh * heatMultiplier) : 0;

  const breakEvenCoinPriceUSD =
    dailyRevenueUSD > 0 ? currentPriceUSD * (effectiveDailyPowerCostUSD / dailyRevenueUSD) : 0;

  const soloBlockDays =
    expectedBlocksPerDay > 0 ? Math.max(1, Math.round(1 / expectedBlocksPerDay)) : null;

  return {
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