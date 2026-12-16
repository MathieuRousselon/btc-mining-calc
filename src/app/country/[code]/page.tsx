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
    title: `Rentabilité Minage Crypto ${country.name} ($${country.industrialKwhUSD}/kWh)`,
    description: `Calculateur de minage Bitcoin, Kaspa et Altcoins en ${country.name}. Tarif industriel : $${country.industrialKwhUSD}/kWh, tarif résidentiel : $${country.residentialKwhUSD}/kWh. ${country.notes}`,
    alternates: {
      canonical: `/country/${country.code.toLowerCase()}`,
    },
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
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://btc-mining-calc.vercel.app';

  const legalLabel =
    country.legalStatus === 'banned'
      ? 'officiellement interdit'
      : country.legalStatus === 'restricted'
        ? 'soumis à des restrictions réglementaires ou énergétiques'
        : 'autorisé';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Simulateur Mondial',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: `Minage Crypto ${country.name}`,
            item: `${siteUrl}/country/${country.code.toLowerCase()}`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `Quel est le prix de l'électricité pour miner de la crypto en ${country.name} ?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `En ${country.name} (${country.code}), le tarif électrique moyen est estimé à $${country.industrialKwhUSD}/kWh pour un contrat industriel et $${country.residentialKwhUSD}/kWh pour un compteur résidentiel.`,
            },
          },
          {
            '@type': 'Question',
            name: `Le minage de Bitcoin et de cryptomonnaies est-il légal en ${country.name} ?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Dans ce pays, le minage de cryptomonnaies est ${legalLabel}. ${country.notes}`,
            },
          },
        ],
      },
    ],
  };

  return (
    <main className="py-10 px-4 sm:px-6">
<<<<<<< HEAD
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

=======
>>>>>>> 5c7e73eabeecadce96d3a3dad651b281d82fdc23
      <div className="max-w-4xl mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900">
          ← Retour au simulateur global
        </Link>

        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono text-sm font-bold">
                {country.code}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Miner de la Crypto : {country.name}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1.5 bg-slate-900 text-white rounded-full text-xs font-bold">
                Industriel : ${country.industrialKwhUSD}/kWh
              </span>
              <span className="px-3 py-1.5 bg-slate-100 text-slate-800 border border-slate-200 rounded-full text-xs font-bold">
                Résidentiel : ${country.residentialKwhUSD}/kWh
              </span>
            </div>
          </div>

          <p className="text-slate-600 text-sm leading-relaxed">{country.notes}</p>

          {country.legalStatus === 'banned' && (
            <div className="p-4 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs sm:text-sm font-medium">
              Statut légal : Le minage de cryptomonnaies est officiellement interdit dans ce pays.
            </div>
          )}

          {country.legalStatus === 'restricted' && (
            <div className="p-4 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs sm:text-sm font-medium">
              Statut légal : Le minage est soumis à des restrictions ou moratoires énergétiques dans ce pays.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
          <div className="p-5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-slate-900 text-sm sm:text-base">
              Rentabilité par machine (Tarif Industriel : ${country.industrialKwhUSD}/kWh)
            </span>
            <Link
              href="/pools"
              className="text-xs font-bold text-amber-700 hover:underline"
            >
              Optimiser avec nos pools à 0 % (6 mois offerts) →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {asics.map((asic) => {
              const coin = COINS[asic.coin];
              const res = calculateMiningProfitability(asic, country.industrialKwhUSD, 1, network);
              return (
                <div key={asic.id} className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 transition">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{asic.name}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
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
                      className={`text-base sm:text-lg font-mono font-extrabold ${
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
