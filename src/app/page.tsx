import Link from 'next/link';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import MiningCalculator from '@/components/MiningCalculator';
import asicsData from '@/data/asics.json';
import countriesData from '@/data/countries.json';
import { AsicMiner, CountryData } from '@/types/mining';

export default async function HomePage() {
  const networkData = await getBitcoinNetworkData();

  return (
    <main className="min-h-screen bg-slate-100 py-10">
      <div className="max-w-5xl mx-auto px-6 mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900">
            Où est-il rentable de miner de la Crypto ?
          </h1>
          <p className="text-slate-600 mt-2 text-sm md:text-base">
            Simulez vos gains nets, votre délai d&apos;amortissement matériel et le coût de l&apos;électricité par pays en temps réel.
          </p>
        </div>

        <Link
          href="/securite"
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition"
        >
          Cybersécurité & Algorithmes →
        </Link>
      </div>

      <MiningCalculator
        asics={asicsData as AsicMiner[]}
        countries={countriesData as CountryData[]}
        network={networkData}
      />

      <footer className="max-w-5xl mx-auto px-6 mt-12 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
        <span>Données réseau temps réel (Binance WebSocket, Mempool, 2Miners, Kaspa API)</span>
        <Link href="/securite" className="text-slate-700 font-semibold hover:underline">
          Guide Cybersécurité & Cryptographie →
        </Link>
      </footer>
    </main>
  );
}