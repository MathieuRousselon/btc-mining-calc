'use client';

import {useMoney} from './Preferences';
import { useState } from 'react';
import {
  classifyRoi,
  compareMinerVsDca,
  dailyBtcFromSha256,
} from '@/lib/miningMath';
import { RESOURCES } from '@/config/resources';
import ShareSimButton from '@/components/ShareSimButton';

interface Props {
  snapshot: Record<string,string | undefined>;
  initialBtcPriceUSD: number | null;
  initialDifficulty: number | null;
  initialBlockRewardBTC: number | null;
  initialBlockHeight: number | null;
  initialKwhUSD?: string;
  initialHashrateTH?: string;
  initialWatts?: string;
  initialHwCostUSD?: string;
  initialHalving?: boolean;
}

export default function MinerVsDcaTool({
  snapshot, initialBtcPriceUSD,
  initialDifficulty,
  initialBlockRewardBTC,
  initialBlockHeight,
  initialKwhUSD = '0.17',
  initialHashrateTH = '200',
  initialWatts = '3500',
  initialHwCostUSD = '3000',
  initialHalving = true,
}: Props) {
  const {unit,factor,amount}=useMoney();
  const display=(v:string)=>v===''?'':Number((+v*factor).toFixed(8));
  const dollars=(v:string)=>v===''?'':String(+v/factor);
  const [hwCostUSD, setHwCostUSD] = useState(initialHwCostUSD);
  const [hashrateTH, setHashrateTH] = useState(initialHashrateTH);
  const [watts, setWatts] = useState(initialWatts);
  const [kwhUSD, setKwhUSD] = useState(initialKwhUSD);
  const [poolFeePct, setPoolFeePct] = useState(snapshot.fee ?? '1');
  const [horizonMonths, setHorizonMonths] = useState(snapshot.months ?? '36');
  const [includeHalving2028, setIncludeHalving2028] = useState(initialHalving);
  const [diffGrowthPct, setDiffGrowthPct] = useState(snapshot.growth ?? '15');
  const [btcStartUSD, setBtcStartUSD] = useState(snapshot.start ?? String(initialBtcPriceUSD ?? ''));
  const [btcEndUSD, setBtcEndUSD] = useState(snapshot.end ?? String(initialBtcPriceUSD ?? ''));
  const [difficultyStr, setDifficultyStr] = useState(snapshot.diff ?? String(initialDifficulty ?? ''));

  const numHw = Number(hwCostUSD) || 0;
  const numHash = Number(hashrateTH) || 0;
  const numWatts = Number(watts) || 0;
  const numKwh = Number(kwhUSD) || 0;
  const numFee = Number(poolFeePct) || 0;
  const numHorizonDays = Math.max(30, Math.round(Math.min(120, Math.max(1, Number(horizonMonths) || 1)) * 30.4375));
  const numDiffGrowth = Number(diffGrowthPct) || 0;
  const numStart = Number(btcStartUSD) || 0;
  const numEnd = Number(btcEndUSD) || numStart;
  const numDiff = Number(difficultyStr) || 0;
  const reward = Number(snapshot.reward ?? initialBlockRewardBTC ?? 3.125);
  const height = Number(snapshot.height ?? initialBlockHeight ?? 0);

  const ready = [hwCostUSD, hashrateTH, watts, kwhUSD, poolFeePct, horizonMonths, btcStartUSD, btcEndUSD, difficultyStr]
    .every(x => typeof x === 'string' && x.trim() && Number.isFinite(Number(x)) && Number(x) >= 0 && Number(x) < 1e30)
    && numStart >= 1 && Number(btcEndUSD) >= 1 && numDiff >= 1 && numHash > 0 && numWatts > 0 && numFee <= 10
    && Number.isInteger(+horizonMonths) && +horizonMonths >= 1 && +horizonMonths <= 120
    && ['0','15','30','50'].includes(diffGrowthPct) && Number.isSafeInteger(height) && height >= 0 && reward > 0 && reward <= 50;
  const result = ready
    ? compareMinerVsDca({
        hardwareCostUSD: numHw,
        hashrateTH: numHash,
        powerWatts: numWatts,
        electricityUSDPerKwh: numKwh,
        poolFeePercent: numFee,
        btcStartPriceUSD: numStart,
        btcEndPriceUSD: numEnd,
        difficulty: numDiff,
        blockRewardBTC: reward,
        currentBlockHeight: height,
        horizonDays: numHorizonDays,
        includeHalving2028: includeHalving2028 && height > 0,
        annualDifficultyGrowthPct: numDiffGrowth,
      })
    : null;

  const spotDailyBtc = ready ? dailyBtcFromSha256(numHash, numDiff, reward, numFee) : 0;
  const spotDailyPowerCost = ((numWatts * 24) / 1000) * numKwh;
  const spotDailyProfit = spotDailyBtc * numStart - spotDailyPowerCost;
  const spotRoiDays = spotDailyProfit > 0 ? numHw / spotDailyProfit : null;
  const roiInfo = classifyRoi(spotRoiDays);

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
            Projection à hypothèses constantes ou personnalisées
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
            Miner vs Acheter du Bitcoin (DCA)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Comparez l&apos;achat d&apos;un ASIC + factures d&apos;électricité face à l&apos;achat direct du même montant en BTC.
          </p>
        </div>

        {ready && <ShareSimButton
          basePath="/outils"
          params={{
            v: '1', months: horizonMonths, start: btcStartUSD, end: btcEndUSD, fee: poolFeePct,
            diff: difficultyStr, growth: diffGrowthPct, height: String(height), reward: String(reward),
            kwh: kwhUSD,
            hashrate: hashrateTH,
            watts,
            hw: hwCostUSD,
            halving: includeHalving2028 ? '1' : '0',
          }}
        />}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Prix machine ({unit})</span>
          <input
            type="number"
            min="0"
            value={display(hwCostUSD)}
            onChange={(e) => setHwCostUSD(dollars(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Hashrate (TH/s)</span>
          <input
            type="number"
            min="0"
            step="0.1"
            value={hashrateTH}
            onChange={(e) => setHashrateTH(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Puissance (Watts)</span>
          <input
            type="number"
            min="0"
            value={watts}
            onChange={(e) => setWatts(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Électricité ({unit}/kWh)</span>
          <input
            type="number"
            min="0"
            step="any"
            value={display(kwhUSD)}
            onChange={(e) => setKwhUSD(dollars(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Cours BTC départ ({unit})</span>
          <input
            type="number"
            min="1"
            placeholder="Ex: cours"
            value={display(btcStartUSD)}
            onChange={(e) => setBtcStartUSD(dollars(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Cours BTC fin de période ({unit})</span>
          <input
            type="number"
            min="1"
            placeholder="Ex: cours cible"
            value={display(btcEndUSD)}
            onChange={(e) => setBtcEndUSD(dollars(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Difficulté réseau</span>
          <input
            type="number"
            min="1"
            placeholder="Cours du relevé"
            value={difficultyStr}
            onChange={(e) => setDifficultyStr(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Frais pool (%) / Horizon (mois)</span>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              step="0.1"
              aria-label="Frais de pool de 0 à 10 %" max="10" value={poolFeePct}
              onChange={(e) => setPoolFeePct(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
            />
            <input
              type="number"
              min="1"
              max="120"
              step="1"
              aria-label="Durée en mois de 1 à 120" value={horizonMonths}
              onChange={(e) => setHorizonMonths(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
            />
          </div>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-6 text-xs bg-slate-50 rounded-xl p-4 border border-slate-200">
        <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            disabled={!height} checked={includeHalving2028 && !!height}
            onChange={(e) => setIncludeHalving2028(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>{!height && "Hauteur indisponible · option désactivée. "}Inclure le Halving 2028 (3,125 → 1,5625 BTC au bloc 1 050 000)</span>
        </label>

        <label className="inline-flex items-center gap-2 font-semibold text-slate-700">
          <span>Croissance difficulté/an :</span>
          <select
            value={diffGrowthPct}
            onChange={(e) => setDiffGrowthPct(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-mono"
          >
            <option value="0">0 % (stable)</option>
            <option value="15">+15 % / an</option>
            <option value="30">+30 % / an</option>
            <option value="50">+50 % / an</option>
          </select>
        </label>
      </div>

      {!ready ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
          Remplissez tous les champs. Frais de 0 à 10 %, durée de 1 à 120 mois entiers, prix et tarif non négatifs, cours et difficulté ≥ 1, puissance et débit positifs.
        </div>
      ) : (
        result && (
          <div className="space-y-4">
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                roiInfo.status === 'healthy'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : roiInfo.status === 'caution'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              Amortissement machine instantané (hors hausse de difficulté &amp; revente) : {roiInfo.label}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 p-5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Scénario 1 — Miner ({horizonMonths} mois)
                </div>
                <div className="text-2xl font-mono font-extrabold text-slate-900">
                  {result.minedBtc.toFixed(6)} BTC
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>Valeur fin de période : {amount(result.miningFinalValueUSD)}</div>
                  <div>Coût total (machine + électricité) : {amount(result.totalMiningSpendUSD)}</div>
                  <div>
                    Prix de revient / BTC :{' '}
                    {result.miningEffectiveCostPerBtcUSD
                      ? amount(result.miningEffectiveCostPerBtcUSD)
                      : '—'}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-900 bg-slate-900 text-white p-5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Scénario 2 — Acheter du BTC (Spot + DCA élec)
                </div>
                <div className="text-2xl font-mono font-extrabold">
                  {result.dcaBtcBought.toFixed(6)} BTC
                  <div className="text-sm">À cours initial constant, même budget : {(result.totalMiningSpendUSD / numStart).toFixed(6)} BTC</div>
                </div>
                <div className="text-xs text-slate-300 space-y-1">
                  <div>Valeur fin de période : {amount(result.dcaFinalValueUSD)}</div>
                  <div>
                    Même budget investi : {amount(result.totalMiningSpendUSD)} (sans bruit ni panne)
                  </div>
                  <div className="font-bold text-amber-300 pt-1">
                    Verdict :{' '}
                    {result.verdict === 'mining'
                      ? `Miner accumule +${result.btcDifference.toFixed(6)} BTC`
                      : result.verdict === 'buying'
                        ? `Acheter (DCA) accumule +${Math.abs(result.btcDifference).toFixed(6)} BTC`
                        : 'Égalité parfaite'}
                  </div>
                </div>
              </div>
            </div>

            {result.halvingAppliedAtDay !== null && (
              <p className="text-[11px] text-slate-500">
                Halving 2028 simulé à partir du jour {result.halvingAppliedAtDay} (estimation à 10 min/bloc depuis la hauteur {height.toLocaleString('fr-FR')}).
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-1 text-xs">
              <a
                href={RESOURCES.ledgerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-700 transition"
              >
                Sécuriser ses BTC (Ledger)
              </a>
              <a
                href={RESOURCES.trezorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 font-bold hover:bg-slate-50 transition"
              >
                Sécuriser ses BTC (Trezor)
              </a>

            </div>
          </div>
        )
      )}
    </section>
  );
}
