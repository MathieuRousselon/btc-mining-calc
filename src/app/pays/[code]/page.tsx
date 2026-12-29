import {Money} from '@/components/Preferences';
import { Suspense } from 'react';
import CountryResults from '@/components/CountryResults';
import CountryScenario from '@/components/CountryScenario';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import countriesData from '@/data/countries.json';
import { SITE_CONFIG } from '@/config/brand';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import CountrySeoSection from '@/components/CountrySeoSection';
import FinancialDisclaimer from '@/components/FinancialDisclaimer';
import { CountryData } from '@/types/mining';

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

          <Suspense fallback={null}><CountryScenario country={country} initial={network} /></Suspense>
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

        <CountryResults country={country} initial={network}/>

        <CountrySeoSection countryCode={country.code} countryName={country.name} />

        <FinancialDisclaimer />
      </div>
    </main>
  );
}