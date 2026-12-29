'use client';

import machines from '@/data/asics.json';
import AmountInput from './AmountInput';
import {useMoney} from './Preferences';
import { useState } from 'react';
import { calculateSoloLottery } from '@/lib/miningMath';


interface Props {
  initialDifficulty: number | null;
  initialNetworkHashrateEH: number | null;
  initialBlockRewardBTC: number | null;
}

const PRESETS = ['bitaxe-gamma','nerdqaxe-pp','avalon-nano-3s','antminer-s21']
  .map(id=>machines.find(m=>m.id===id)!);

function duration(years:number|null){
  if(years===null || !Number.isFinite(years)) return '—';
  if(years<0.01) return 'Moins de 0,01 an';
  return years.toLocaleString('fr-FR',{maximumFractionDigits:years>=10?0:2})+(years===1?' an':' ans');
}

export default function SoloLotteryTool({
  initialDifficulty,
  initialNetworkHashrateEH,
  initialBlockRewardBTC,
}: Props) {
  const {unit,factor,amount,network}=useMoney();
  const [watts,setWatts] = useState(String(PRESETS[0].powerWatts));
  const [price,setPrice] = useState(0.214);
  const [hashrateTH, setHashrateTH] = useState(String(PRESETS[0].hashrate));
  const active=PRESETS.find(m=>m.hashrate===Number(hashrateTH)&&m.powerWatts===Number(watts));
  const [manualDifficulty,setDifficultyStr]=useState<string|null>(null);
  const difficultyStr=manualDifficulty??String(network?.difficulty??initialDifficulty??'');
  const hashEH=network?.networkHashrateEH??initialNetworkHashrateEH;
  const numHash = Math.max(0, Number(hashrateTH) || 0);
  const numDiff = Math.max(0, Number(difficultyStr) || 0);
  const result = calculateSoloLottery(numHash, numDiff);
  const reward = network?.blockReward ?? initialBlockRewardBTC ?? 3.125;

  const formatPct = (p: number) => {
    const pct = p * 100;
    return pct.toLocaleString('fr-FR',{maximumSignificantDigits:4})+' %';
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
          Estimez la probabilité de trouver un bloc complet ({reward.toLocaleString('fr-FR',{maximumFractionDigits:8})} BTC + frais) en solo avec un Bitaxe, NerdQaxe++ ou ASIC.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={active?.id===p.id}
            onClick={()=>{setHashrateTH(String(p.hashrate));setWatts(String(p.powerWatts));}}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
          >
            {p.name}
          </button>
        ))}
      </div>

      <small className="block" role="status">{active?active.name+' · '+active.powerWatts.toLocaleString('fr-FR')+' W':'Profil personnalisé · vérifiez les deux puissances.'}</small>
      <div className="grid sm:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Votre puissance de calcul Solo (TH/s)</span>
          <input
            type="number" inputMode="decimal"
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
            {hashEH ? `(~${hashEH.toLocaleString('fr-FR',{maximumFractionDigits:2})} EH/s)` : ''}
          </span>
          <input
            type="number" inputMode="decimal"
            min="1"
            step="any" placeholder="Relevé réseau"
            value={difficultyStr}
            onChange={(e) => setDifficultyStr(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>
      </div>

      {numDiff <= 0 || numHash <= 0 ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
          Renseignez votre puissance de calcul et la difficulté réseau pour calculer les probabilités estimées.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-sm space-y-2">
            <label>Puissance (W) <input className="border p-1" type="number" inputMode="decimal" min="0" step="any" value={watts} onChange={e=>setWatts(e.target.value)} /></label>
            <label>Tarif ({unit}/kWh) <AmountInput value={price} scale={factor} digits={5} onValue={setPrice}/></label>
            {!(+watts>0 && Number.isFinite(price) && price>=0) && <p role="alert">Indiquez les watts et un tarif positif ou nul.</p>}
            {+watts>0 && Number.isFinite(price) && price>=0 && <p>Mois sans bloc · {amount(+watts*24*30.4375*price/1000)} de courant.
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
                {duration(result.meanYearsToBlock)}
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


        </div>
      )}
    </section>
  );
}
