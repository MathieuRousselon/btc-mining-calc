'use client';

import {useMoney} from './Preferences';
import { useState } from 'react';
import {
  FRANCE_AUDIT_DATE,
  FRANCE_EDF_BASE_EUR_KWH,
  FRANCE_EDF_HC_EUR_KWH,
  FRANCE_TARIFF_PRESETS,
  FranceTariffMode,
  TEMPO_DAYS_PER_YEAR,
} from '@/data/franceTariffs';

export default function FranceEnergySimulator({ onApply }: { onApply?: (price: number, hours: number) => void }) {
  const {rate,currency,unit,amount}=useMoney();
  const scale=currency==='USD'&&rate?1/rate:1;
  const symbol=rate?unit:'€';
  const display=(v:string)=>v===''?'':Number((+v*scale).toFixed(8));
  const euros=(v:string)=>v===''?'':String(+v/scale);
  const cost=(v:number,digits:number)=>rate?amount(v/rate,digits):v.toLocaleString('fr-FR',{minimumFractionDigits:digits,maximumFractionDigits:digits})+' €';
  const [mode, setMode] = useState<FranceTariffMode>('hphc');
  const [watts, setWatts] = useState('800');
  const [baseRate, setBaseRate] = useState(String(FRANCE_EDF_BASE_EUR_KWH));
  const [hcRate, setHcRate] = useState(String(FRANCE_EDF_HC_EUR_KWH));
  const [hpRate, setHpRate] = useState('0.2142');
  const [hcHoursPerDay, setHcHoursPerDay] = useState('8');
  const [solarHoursPerDay, setSolarHoursPerDay] = useState('5');
  const [runDuringPeak, setRunDuringPeak] = useState(false);

  // Saisies Tempo manuelles (pas de valeurs non vérifiées figées en dur)
  const [tempoBlueHc, setTempoBlueHc] = useState('');
  const [tempoBlueHp, setTempoBlueHp] = useState('');
  const [tempoWhiteHc, setTempoWhiteHc] = useState('');
  const [tempoWhiteHp, setTempoWhiteHp] = useState('');
  const [tempoRedHc, setTempoRedHc] = useState('');
  const [tempoRedHp, setTempoRedHp] = useState('');
  const [cutRedPeak, setCutRedPeak] = useState(true);

  const kw = Math.max(0, (Number(watts) || 0) / 1000);
  const numBase = Math.max(0, Number(baseRate) || 0);
  const numHc = Math.max(0, Number(hcRate) || 0);
  const numHp = hpRate.trim() !== '' ? Math.max(0, Number(hpRate) || 0) : numBase;
  const hcHours = Math.min(24, Math.max(0, Number(hcHoursPerDay) || 0));
  const hpHours = 24 - hcHours;
  const solarHours = Math.min(24, Math.max(0, Number(solarHoursPerDay) || 0));

  let effectiveHoursPerDay = 24;
  let dailyCostEur = 0;
  let weightedRateEurKwh = 0;
  let tempoComplete = true;

  if (mode === 'base') {
    effectiveHoursPerDay = 24;
    dailyCostEur = kw * 24 * numBase;
    weightedRateEurKwh = numBase;
  } else if (mode === 'hphc') {
    effectiveHoursPerDay = runDuringPeak ? 24 : hcHours;
    dailyCostEur = kw * hcHours * numHc + (runDuringPeak ? kw * hpHours * numHp : 0);
    weightedRateEurKwh =
      effectiveHoursPerDay > 0 ? dailyCostEur / (kw * effectiveHoursPerDay || 1) : 0;
  } else if (mode === 'solar_hybrid') {
    const gridHours = runDuringPeak ? Math.max(0, 24 - solarHours) : Math.min(hcHours, Math.max(0, 24 - solarHours));
    effectiveHoursPerDay = solarHours + gridHours;
    dailyCostEur = kw * (Math.min(gridHours, hcHours) * numHc + Math.max(0, gridHours - hcHours) * numHp);
    weightedRateEurKwh =
      effectiveHoursPerDay > 0 ? dailyCostEur / (kw * effectiveHoursPerDay || 1) : 0;
  } else if (mode === 'tempo') {
    const vals = [tempoBlueHc, tempoBlueHp, tempoWhiteHc, tempoWhiteHp, tempoRedHc, tempoRedHp];
    tempoComplete = vals.every((v) => v.trim() !== '' && Number(v) >= 0);
    if (tempoComplete) {
      const bHc = Number(tempoBlueHc);
      const bHp = Number(tempoBlueHp);
      const wHc = Number(tempoWhiteHc);
      const wHp = Number(tempoWhiteHp);
      const rHc = Number(tempoRedHc);
      const rHp = Number(tempoRedHp);

      const annualCost =
        TEMPO_DAYS_PER_YEAR.blue * kw * (hcHours * bHc + (runDuringPeak ? hpHours * bHp : 0)) +
        TEMPO_DAYS_PER_YEAR.white * kw * (hcHours * wHc + (runDuringPeak ? hpHours * wHp : 0)) +
        TEMPO_DAYS_PER_YEAR.red *
          kw *
          (hcHours * rHc + (runDuringPeak && !cutRedPeak ? hpHours * rHp : 0));

      const annualHours =
        (TEMPO_DAYS_PER_YEAR.blue + TEMPO_DAYS_PER_YEAR.white) *
          (runDuringPeak ? 24 : hcHours) +
        TEMPO_DAYS_PER_YEAR.red * (runDuringPeak && !cutRedPeak ? 24 : hcHours);

      effectiveHoursPerDay = annualHours / 365;
      dailyCostEur = annualCost / 365;
      weightedRateEurKwh =
        annualHours > 0 && kw > 0 ? annualCost / (annualHours * kw) : 0;
    }
  }

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
      <div className="border-b border-slate-100 pb-4 space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
          Spécial France — EDF Tarif Bleu
        </span>
        <h2 className="text-xl font-extrabold text-slate-900">
          Base, heures creuses, Tempo et surplus solaire
        </h2>
        <p className="text-xs text-slate-600">
          Tarifs de base et heures creuses du {FRANCE_AUDIT_DATE} —{' '}
          <a
            href="https://particulier.edf.fr/fr/accueil/electricite-gaz/offres-electricite/tarif-bleu.html"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold"
          >
            vérifier la grille TTC officielle EDF
          </a>
          .
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
        {FRANCE_TARIFF_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setMode(preset.id)}
            className={`text-left p-3 rounded-xl border text-xs transition cursor-pointer ${
              mode === preset.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <div className="font-bold">{preset.name}</div>
            <div
              className={`text-[11px] mt-1 ${
                mode === preset.id ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {preset.shortDesc}
            </div>
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Puissance machine / heater (W)</span>
          <input
            type="number"
            min="0"
            value={watts}
            onChange={(e) => setWatts(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
          />
        </label>

        {mode === 'base' && (
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Tarif Base ({symbol}/kWh TTC)</span>
            <input
              type="number"
              step="any"
              value={display(baseRate)}
              onChange={(e) => setBaseRate(euros(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
            />
          </label>
        )}

        {(mode === 'hphc' || mode === 'solar_hybrid') && (
          <>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Tarif HC ({symbol}/kWh TTC)</span>
              <input
                type="number"
                step="any"
                value={display(hcRate)}
                onChange={(e) => setHcRate(euros(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Heures Creuses / jour</span>
              <input
                type="number"
                min="0"
                max="24"
                value={hcHoursPerDay}
                onChange={(e) => setHcHoursPerDay(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
              />
            </label>
          </>
        )}

        {(mode === 'hphc' || mode === 'solar_hybrid') && (
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Tarif HP ({symbol}/kWh, à vérifier)</span>
            <input
              type="number"
              step="any"
              placeholder={String(display(baseRate))}
              value={display(hpRate)}
              onChange={(e) => setHpRate(euros(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
            />
          </label>
        )}

        {mode === 'solar_hybrid' && (
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Heures surplus solaire / jour</span>
            <input
              type="number"
              min="0"
              max="24"
              value={solarHoursPerDay}
              onChange={(e) => setSolarHoursPerDay(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-900"
            />
          </label>
        )}
      </div>

      {mode === 'tempo' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
          {[
            ['Bleu HC (€)', tempoBlueHc, setTempoBlueHc],
            ['Bleu HP (€)', tempoBlueHp, setTempoBlueHp],
            ['Blanc HC (€)', tempoWhiteHc, setTempoWhiteHc],
            ['Blanc HP (€)', tempoWhiteHp, setTempoWhiteHp],
            ['Rouge HC (€)', tempoRedHc, setTempoRedHc],
            ['Rouge HP (€)', tempoRedHp, setTempoRedHp],
          ].map(([label, val, setter]) => (
            <label key={(label as string).replace('€',symbol)} className="space-y-1">
              <span className="font-semibold text-slate-700">{(label as string).replace('€',symbol)}</span>
              <input
                type="number"
                step="any"
                placeholder="ex. facture"
                value={display(val as string)}
                onChange={(e) => (setter as (v: string) => void)(euros(e.target.value))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white font-mono text-slate-900"
              />
            </label>
          ))}
        </div>
      )}

      {mode !== 'base' && (
        <div className="flex flex-wrap gap-6 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={runDuringPeak}
              onChange={(e) => setRunDuringPeak(e.target.checked)}
            />
            <span>Laisser tourner aussi en Heures Pleines (24h/24)</span>
          </label>
          {mode === 'tempo' && runDuringPeak && (
            <label className="inline-flex items-center gap-2 font-semibold text-rose-700 cursor-pointer">
              <input
                type="checkbox"
                checked={cutRedPeak}
                onChange={(e) => setCutRedPeak(e.target.checked)}
              />
              <span>Couper automatiquement les 22 Jours Rouges HP</span>
            </label>
          )}
        </div>
      )}

      {mode === 'tempo' && !tempoComplete ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
          Saisissez les 6 tarifs Tempo exacts de votre contrat EDF pour obtenir la moyenne pondérée annuelle (300 j Bleus / 43 j Blancs / 22 j Rouges).
        </div>
      ) : (
        <div className="grid sm:grid-cols-3 gap-4 text-center">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Tarif moyen pondéré
            </div>
            <div className="font-mono text-xl font-extrabold text-slate-900 mt-1">
              {cost(weightedRateEurKwh,4)}/kWh
              {onApply && <button type="button" className="block text-xs underline" disabled={!kw || !effectiveHoursPerDay}
                onClick={() => onApply(weightedRateEurKwh, effectiveHoursPerDay)}>Appliquer ce tarif et ces horaires</button>}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">
              Fonctionnement / jour
            </div>
            <div className="font-mono text-xl font-extrabold text-slate-900 mt-1">
              {effectiveHoursPerDay.toFixed(1)} h / 24 h
            </div>
          </div>
          <div className="rounded-xl bg-slate-900 text-white p-4">
            <div className="text-[11px] uppercase tracking-wider text-amber-300">
              Facture estimée / mois (30,4375 j)
            </div>
            <div className="font-mono text-xl font-extrabold mt-1">
              {cost(dailyCostEur * 30.4375,2)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
