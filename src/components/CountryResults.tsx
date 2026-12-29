'use client';
import {useMoney} from './Preferences';
import type {NetworkData,CountryData,AsicMiner} from '@/types/mining';
import {Money} from '@/components/Preferences';
import Link from 'next/link';
import asicsData from '@/data/asics.json';
import { COINS } from '@/data/coins';
import { calculateMiningProfitability } from '@/lib/calculator';
import { classifyRoi } from '@/lib/miningMath';
export default function CountryResults({country,initial}:{country:CountryData;initial:NetworkData|null}){
  const {network:shared,now,offline}=useMoney();
  const network=shared??initial;
  const asics = asicsData as AsicMiner[];
  const top = network ? asics.filter(a => a.coin === 'BTC')
    .map(a => ({ name: a.name, profit: calculateMiningProfitability(a, country.industrialKwhUSD, 1, network).dailyProfitUSD }))
    .filter(a => a.profit > 0).sort((a,b) => b.profit - a.profit).slice(0, 3) : [];

  return <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
          <div className="p-5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-slate-900 text-sm sm:text-base">
              Rentabilité par machine (tarif industriel : <Money usd={country.industrialKwhUSD} digits={4}/>/kWh)
            </span>
            <Link href="/materiel" className="text-xs font-bold text-amber-700 hover:underline">
              Comparer les machines →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            <div className="p-5 text-sm">{network ? <>
              BTC · {network.btcSource} · {network.liveStatus.BTC&&!offline&&now-(network.quoteTimes.BTC??0)<300000 ? 'Relevé' : 'Cache'} {network.updatedAt} (Paris).
              Meilleures marges BTC par jour avant achat, au tarif industriel de {country.name} :
              {top.length ? top.map(a => <p key={a.name}>{a.name} · +<Money usd={a.profit} digits={2}/></p>) : ' aucune machine rentable.'}
            </> : 'Rentabilités indisponibles, données réseau manquantes.'}</div>
            {network && asics.map((asic) => {
              const coin = COINS[asic.coin];
              const res = calculateMiningProfitability(
                asic,
                country.industrialKwhUSD,
                1,
                network
              );
              const roiInfo = classifyRoi(res.roiDays ?? null);

              return (
                <div
                  key={asic.id}
                  className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{asic.name}{(offline||!network.liveStatus[asic.coin]||now-(network.quoteTimes[asic.coin]??0)>=300000) && ' · Cache ou estimation'}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {coin.symbol} ({coin.algorithm})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {asic.hashrate.toLocaleString('fr-FR')} {coin.hashrateUnit} • {asic.powerWatts.toLocaleString('fr-FR')} W{asic.id.startsWith('rig-')&&' (cartes seules)'} • Électricité : <Money usd={res.dailyPowerCostUSD} digits={2}/>/j
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`text-base sm:text-lg font-mono font-extrabold ${res.isProfitable ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                    >
                      {res.monthlyProfitUSD >= 0 ? '+' : ''}<Money usd={res.monthlyProfitUSD} digits={2}/> / mois
                    </div>
                    <div
                      className={`text-xs ${roiInfo.status === 'obsolescence_risk'
                          ? 'text-amber-700 font-semibold'
                          : 'text-slate-500'
                        }`}
                    >
                      {res.roiDays
                        ? roiInfo.status === 'obsolescence_risk'
                          ? `Amortissement au-delà de 4 ans (${res.roiDays} j — risque d’obsolescence)`
                          : `Amortissement estimé · ${res.roiDays} jours`
                        : 'Déficitaire'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>;
}
