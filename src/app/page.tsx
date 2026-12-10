import Link from 'next/link';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import MiningCalculator from '@/components/MiningCalculator';
import asicsData from '@/data/asics.json';
import countriesData from '@/data/countries.json';
import { AsicMiner, CountryData } from '@/types/mining';

export default async function HomePage() {
  const networkData = await getBitcoinNetworkData();

  return (
    <main className="pb-10">
      {/* En-tête éditorial épuré */}
      <div className="bg-gradient-to-b from-white via-slate-50 to-slate-50 border-b border-slate-200/70 pt-8 pb-6 mb-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>9 Algorithmes PoW • 30 Pays • Données Temps Réel</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Où est-il rentable de miner de la Crypto ?
            </h1>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Calculez votre cashflow net, votre délai d&apos;amortissement matériel et comparez l&apos;impact des frais de pool en direct.
            </p>
          </div>

          <Link
            href="/pools"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200/90 text-xs font-bold transition self-start md:self-auto"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Nos pools Stratum V2 à 0 % pendant 6 mois →</span>
          </Link>
        </div>
      </div>

      <MiningCalculator
        asics={asicsData as AsicMiner[]}
        countries={countriesData as CountryData[]}
        network={networkData}
      />
    </main>
  );
}
