import {Money} from '@/components/Preferences';
import { Suspense } from 'react';
import CountryScenario from '@/components/CountryScenario';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import countriesData from '@/data/countries.json';
import asicsData from '@/data/asics.json';
import { COINS } from '@/data/coins';
import { SITE_CONFIG } from '@/config/brand';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import { calculateMiningProfitability } from '@/lib/calculator';
import { classifyRoi } from '@/lib/miningMath';
import CountrySeoSection from '@/components/CountrySeoSection';
import FinancialDisclaimer from '@/components/FinancialDisclaimer';
import { AsicMiner, CountryData } from '@/types/mining';

export const revalidate = 300;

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
    title: `Minage et tarifs électriques · ${country.name}`,
    description: `Calculateur de minage Bitcoin, Kaspa et Altcoins en ${country.name}. Tarif industriel : $${country.industrialKwhUSD}/kWh, tarif résidentiel : $${country.residentialKwhUSD}/kWh. ${country.notes}`,
    alternates: {
      canonical: `/pays/${country.code.toLowerCase()}`,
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
  const top = network ? asics.filter(a => a.coin === 'BTC')
    .map(a => ({ name: a.name, profit: calculateMiningProfitability(a, country.industrialKwhUSD, 1, network).dailyProfitUSD }))
    .filter(a => a.profit > 0).sort((a,b) => b.profit - a.profit).slice(0, 3) : [];

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Simulateur Mondial',
        item: SITE_CONFIG.url,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: `Minage Crypto ${country.name}`,
        item: `${SITE_CONFIG.url}/pays/${country.code.toLowerCase()}`,
      },
    ],
  };

  return (
    <main className="py-10 px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
        >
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
                Industriel : <Money usd={country.industrialKwhUSD} digits={4}/>/kWh
              </span>
              <span className="px-3 py-1.5 bg-slate-100 text-slate-800 border border-slate-200 rounded-full text-xs font-bold">
                Résidentiel : <Money usd={country.residentialKwhUSD} digits={4}/>/kWh
              </span>
            </div>
          </div>

          <p className="text-slate-600 text-sm leading-relaxed">{country.notes}</p>

          {network && <Suspense fallback={null}><CountryScenario country={country} network={network} /></Suspense>}
          {country.legalStatus === 'banned' && (
            <div className="p-4 bg-rose-50 border border-rose-300 text-rose-800 rounded-xl text-xs sm:text-sm font-medium">
              Interdiction signalée, à confirmer auprès des autorités locales avant toute installation.
            </div>
          )}

          {country.legalStatus === 'restricted' && (
            <div className="p-4 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs sm:text-sm font-medium">
              Restrictions possibles, à confirmer localement.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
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
              BTC · {network.liveStatus?.BTC ? 'Relevé' : 'Cache'} {network.updatedAt} (Paris).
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
                      <span className="font-bold text-slate-900 text-sm">{asic.name}{!network.liveStatus[asic.coin] && ' · Cache ou estimation'}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {coin.symbol} ({coin.algorithm})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {asic.hashrate} {coin.hashrateUnit} • {asic.powerWatts}W • Électricité : <Money usd={res.dailyPowerCostUSD} digits={2}/>/j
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
        </div>

        <CountrySeoSection countryCode={country.code} countryName={country.name} />

        <FinancialDisclaimer />
      </div>
    </main>
  );
}