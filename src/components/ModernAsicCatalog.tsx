'use client';

import { useState } from 'react';
import { AsicCategory, MODERN_ASICS_SHA256 } from '@/data/asicsModern';

export default function ModernAsicCatalog() {
  const [categoryFilter, setCategoryFilter] = useState<'all' | AsicCategory>('all');
  const [maxWatts, setMaxWatts] = useState('');
  const [maxNoiseDb, setMaxNoiseDb] = useState('');

  const limitWatts = maxWatts.trim() !== '' ? Number(maxWatts) : null;
  const limitNoise = maxNoiseDb.trim() !== '' ? Number(maxNoiseDb) : null;

  const filtered = MODERN_ASICS_SHA256.filter((item) => {
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (limitWatts !== null && (item.powerWatts === null || item.powerWatts > limitWatts)) {
      return false;
    }
    if (limitNoise !== null && (item.noiseDb === null || item.noiseDb > limitNoise)) {
      return false;
    }
    return true;
  });

  const catLabel = (cat: AsicCategory) =>
    cat === 'home_solo'
      ? 'Home / Solo'
      : cat === 'home_quiet'
        ? 'Home silencieux'
        : 'Industriel';

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5">
      <p className="text-sm">{filtered.length} modèles affichés · {MODERN_ASICS_SHA256.filter(a => (limitNoise !== null && a.noiseDb === null) || (limitWatts !== null && a.powerWatts === null)).length} exclus pour données manquantes.</p>
      <div className="border-b border-slate-100 pb-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
          Générations récentes SHA-256
        </span>
        <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
          Catalogue matériel filtrable (puissance &amp; bruit)
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Les budgets sont modifiables dans le simulateur. Vérifiez la variante, le bruit et le prix livré avant tout achat.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 text-xs items-end">
        <div className="space-y-1">
          <div className="font-semibold text-slate-700">Catégorie</div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | AsicCategory)}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
          >
            <option value="all">Toutes ({MODERN_ASICS_SHA256.length})</option>
            <option value="home_solo">Home / Solo (Bitaxe, NerdQaxe++)</option>
            <option value="home_quiet">Home silencieux (Avalon Nano 3S)</option>
            <option value="industrial">Industriel (S23, S21+, M70, A16)</option>
          </select>
        </div>

        <label className="space-y-1">
          <span className="block font-semibold text-slate-700">Puissance max (W)</span>
          <input
            type="number"
            min="0"
            placeholder="ex. 500"
            value={maxWatts}
            onChange={(e) => setMaxWatts(e.target.value)}
            className="w-32 px-3 py-2 rounded-xl border border-slate-300 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="block font-semibold text-slate-700">Bruit max (dB)</span>
          <input
            type="number"
            min="0"
            placeholder="ex. 45"
            value={maxNoiseDb}
            onChange={(e) => setMaxNoiseDb(e.target.value)}
            className="w-32 px-3 py-2 rounded-xl border border-slate-300 font-mono"
          />
        </label>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{item.name}</div>
                  <div className="text-[11px] text-slate-500">{item.manufacturer}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-semibold">
                  {catLabel(item.category)}
                </span>
              </div>

              <div className="font-mono text-[11px] text-slate-700 space-y-0.5 pt-1">
                <div>Hashrate : {item.hashrateTH !== null ? `${item.hashrateTH} TH/s` : 'Non documenté'}</div>
                <div>Conso : {item.powerWatts !== null ? `${item.powerWatts} W` : 'Non documenté'}</div>
                <div>Bruit : {item.noiseDb !== null ? `${item.noiseDb} dB` : 'Non documenté'}</div>
                <div>
                  Prix :{' '}
                  {item.estimatedPriceUSD !== null
                    ? `$${item.estimatedPriceUSD.toLocaleString('fr-FR')}`
                    : 'À vérifier'}
                </div>
              </div>

              <p className="text-[11px] text-slate-600 leading-relaxed">{item.notes}</p>
            </div>

            <a
              href={item.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-slate-900 underline hover:text-amber-700"
            >
              Voir la référence
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
