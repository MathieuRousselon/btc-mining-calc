'use client';

import { useState } from 'react';
import { calculateSoloLottery } from '@/lib/miningMath';


interface Props {
  initialDifficulty: number | null;
  initialNetworkHashrateEH: number | null;
  initialBlockRewardBTC: number | null;
}

const PRESETS = [
  { label: 'Bitaxe (saisie libre ~1,2 TH)', value: '1.2' },
  { label: 'NerdQaxe++ (saisie libre ~4,8 TH)', value: '4.8' },
  { label: 'Mini-miner maison (6 TH)', value: '6' },
  { label: 'ASIC classique (200 TH)', value: '200' },
];

export default function SoloLotteryTool({
  initialDifficulty,
  initialNetworkHashrateEH,
  initialBlockRewardBTC,
}: Props) {
  const [watts,setWatts] = useState('17');
  const [price,setPrice] = useState('0.214');
  const [hashrateTH, setHashrateTH] = useState('1.2');
  const [difficultyStr, setDifficultyStr] = useState(
    initialDifficulty ? String(Math.round(initialDifficulty)) : ''
  );

  const numHash = Math.max(0, Number(hashrateTH) || 0);
  const numDiff = Math.max(0, Number(difficultyStr) || 0);
  const result = calculateSoloLottery(numHash, numDiff);
  const reward = initialBlockRewardBTC ?? 3.125;

  const formatPct = (p: number) => {
    const pct = p * 100;
    if (pct >= 1) return `${pct.toFixed(2)} %`;
    if (pct >= 0.01) return `${pct.toFixed(4)} %`;
    return `${pct.toExponential(2)} %`;
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
      <div className="space-y-1 border-b border-slate-100 pb-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
          Estimations (Poisson)
        </span>
        <h2 className="text-xl font-extrabold text-slate-900">
          Calculateur de loterie Solo Mining
        </h2>
        <p className="text-xs text-slate-600">
          Estimez la probabilité de trouver un bloc complet ({reward} BTC + frais) en solo avec un Bitaxe, NerdQaxe++ ou ASIC.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setHashrateTH(p.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Votre puissance de calcul Solo (TH/s)</span>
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
          <span className="font-semibold text-slate-700">
            Difficulté réseau{' '}
            {initialNetworkHashrateEH ? `(~${initialNetworkHashrateEH} EH/s live)` : ''}
          </span>
          <input
            type="number"
            min="1"
            placeholder="Auto si flux live dispo"
            value={difficultyStr}
            onChange={(e) => setDifficultyStr(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
      </div>

      {numDiff <= 0 || numHash <= 0 ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
          Renseignez votre puissance de calcul et la difficulté réseau pour calculer les cotes exactes.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-sm space-y-2">
            <label>Puissance (W) <input className="border p-1" type="number" min="0" value={watts} onChange={e=>setWatts(e.target.value)} /></label>
            <label> Tarif ($/kWh) <input className="border p-1" type="number" min="0" step="any" value={price} onChange={e=>setPrice(e.target.value)} /></label>
            {watts && price && +watts>0 && +price>=0 && <p>Mois sans bloc · {(+watts*24*30.4375*+price/1000).toFixed(2)} $ de courant.
            Probabilité mensuelle de trouver un bloc · {formatPct(result.prob1Month)}. Frais de transaction variables, exclus des estimations.</p>}
          </div>
          <div className="rounded-2xl bg-slate-900 text-white p-6 grid sm:grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-amber-300">
                Cote par bloc (~10 min)
              </div>
              <div className="font-mono text-2xl font-extrabold mt-1">
                1 sur{' '}
                {result.oddsPerBlockOneIn
                  ? Math.round(result.oddsPerBlockOneIn).toLocaleString('fr-FR')
                  : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-emerald-300">
                Temps moyen statistique
              </div>
              <div className="font-mono text-2xl font-extrabold mt-1">
                {result.meanYearsToBlock !== null
                  ? result.meanYearsToBlock >= 10
                    ? `${Math.round(result.meanYearsToBlock).toLocaleString('fr-FR')} ans`
                    : `${result.meanYearsToBlock.toFixed(1)} ans`
                  : '—'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
            {[
              ['En 24 h', formatPct(result.prob1Day)],
              ['En 1 mois', formatPct(result.prob1Month)],
              ['En 1 an', formatPct(result.prob1Year)],
              ['En 5 ans', formatPct(result.prob5Years)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="text-slate-500">{label}</div>
                <div className="font-mono font-bold text-slate-900 mt-1">{value}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 text-xs pt-1">
            <a
              href="https://solo.ckpool.org"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-700 transition"
            >
              Découvrir solo.ckpool.org
            </a>

          </div>
        </div>
      )}
    </section>
  );
}
