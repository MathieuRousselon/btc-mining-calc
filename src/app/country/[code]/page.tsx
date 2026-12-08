import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import countriesData from '@/data/countries.json';
import asicsData from '@/data/asics.json';
import { COINS } from '@/data/coins';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import { calculateMiningProfitability } from '@/lib/calculator';
import { AsicMiner, CountryData } from '@/types/mining';

interface PageProps {
  params: Promise<{ code: string }>;
}

export async function generateStaticParams() {
  return (countriesData as CountryData[]).map((country) => ({
    code: country.code.toLowerCase(),
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params;
  const country = (countriesData as CountryData[]).find(
    (c) => c.code.toLowerCase() === code.toLowerCase()
  );

  if (!country) return { title: 'Pays introuvable' };

  return {
    title: `Rentabilité minage Crypto : ${country.name} ($${country.industrialKwhUSD} - $${country.residentialKwhUSD}/kWh)`,
    description: `Calculateur de minage en temps réel pour ${country.name}. Tarif industriel : $${country.industrialKwhUSD}/kWh, tarif résidentiel : $${country.residentialKwhUSD}/kWh. ${country.notes}`,
  };
}

export default async function CountryPage({ params }: PageProps) {
  const { code } = await params;
  const country = (countriesData as CountryData[]).find(
    (c) => c.code.toLowerCase() === code.toLowerCase()
  );

  if (!country) notFound();

  const network = await getBitcoinNetworkData();
  const asics = asicsData as AsicMiner[];

  return (
    <main className="min-h-screen bg-slate-100 py-10 px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        <Link href="/" className="text-sm font-medium text-blue-600 hover:underline">
          ← Retour au simulateur global
        </Link>

        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-extrabold text-slate-900">
              Miner de la Crypto : {country.name}
            </h1>
            <div className="flex gap-2">
              <span className="px-3 py-1.5 bg-slate-900 text-white rounded-full text-xs font-bold">
                Industriel : ${country.industrialKwhUSD}/kWh
              </span>
              <span className="px-3 py-1.5 bg-slate-200 text-slate-800 rounded-full text-xs font-bold">
                Résidentiel : ${country.residentialKwhUSD}/kWh
              </span>
            </div>
          </div>

          <p className="text-slate-600">{country.notes}</p>

          {country.legalStatus === 'banned' && (
            <div className="p-4 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-sm font-medium">
              Statut légal : Le minage de cryptomonnaies est officiellement interdit dans ce pays.
            </div>
          )}

          {country.legalStatus === 'restricted' && (
            <div className="p-4 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-sm font-medium">
              Statut légal : Le minage est soumis à des restrictions ou moratoires énergétiques dans ce pays.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-5 bg-slate-50 border-b border-slate-200 font-bold text-slate-800">
            Rentabilité par machine (base Tarif Industriel : ${country.industrialKwhUSD}/kWh)
          </div>
          <div className="divide-y divide-slate-100">
            {asics.map((asic) => {
              const coin = COINS[asic.coin];
              const res = calculateMiningProfitability(asic, country.industrialKwhUSD, 1, network);
              return (
                <div key={asic.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{asic.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {coin.symbol} ({coin.algorithm})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {asic.hashrate} {coin.hashrateUnit} • {asic.powerWatts}W • Coût élec : $
                      {res.dailyPowerCostUSD.toFixed(2)}/j
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`text-lg font-extrabold ${
                        res.isProfitable ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {res.monthlyProfitUSD >= 0 ? '+' : ''}${res.monthlyProfitUSD.toFixed(2)} / mois
                    </div>
                    <div className="text-xs text-slate-500">
                      {res.roiDays ? `ROI : ${res.roiDays} jours` : 'Déficitaire'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}