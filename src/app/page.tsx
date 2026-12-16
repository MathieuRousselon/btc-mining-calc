import Link from 'next/link';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import MiningCalculator from '@/components/MiningCalculator';
import asicsData from '@/data/asics.json';
import countriesData from '@/data/countries.json';
import { AsicMiner, CountryData } from '@/types/mining';

export default async function HomePage() {
  const networkData = await getBitcoinNetworkData();
  const countries = countriesData as CountryData[];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://btc-mining-calc.vercel.app';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'HashAtlas — Simulateur de Rentabilité du Minage Crypto',
        url: siteUrl,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Web',
        inLanguage: 'fr',
        description: `Simulateur interactif de rentabilité du minage sur 9 cryptomonnaies Proof-of-Work et ${countries.length} pays avec cours et difficultés réseau en temps réel.`,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Comment calculer la rentabilité du minage de Bitcoin ou de crypto en 2026 ?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'La rentabilité nette dépend de trois paramètres : le hashrate et la consommation électrique (Watts) de votre machine ASIC/GPU, la difficulté et la récompense du réseau en temps réel, et le coût du kWh dans votre pays (résidentiel ou industriel).',
            },
          },
          {
            '@type': 'Question',
            name: 'Dans quels pays le minage de cryptomonnaies est-il le plus rentable ?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Les pays disposant de surplus hydroélectriques, géothermiques ou gaziers offrant un tarif industriel inférieur à 0,06 $/kWh (comme le Paraguay, l’Éthiopie, l’Islande, la Norvège, Oman ou certains États américains) offrent les meilleurs délais d’amortissement.',
            },
          },
          {
            '@type': 'Question',
            name: 'Le minage domestique est-il rentable en France avec la récupération de chaleur ?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'En France, le tarif électrique résidentiel élevé rend le minage pur difficile à équilibrer, sauf en utilisant un surplus photovoltaïque ou en récupérant la chaleur émise par l’ASIC pour remplacer un chauffage électrique domestique.',
            },
          },
        ],
      },
    ],
  };

  return (
    <main className="pb-10">
<<<<<<< HEAD
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* En-tête éditorial épuré */}
      <div className="bg-gradient-to-b from-white via-slate-50 to-slate-50 border-b border-slate-200/70 pt-8 pb-6 mb-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>9 Algorithmes PoW • {countries.length} Pays • Données Temps Réel</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Où est-il rentable de miner de la Crypto ?
            </h1>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Calculez votre cashflow net, votre délai d&apos;amortissement matériel et comparez l&apos;impact des frais de pool en direct sur {countries.length} pays.
            </p>
          </div>

=======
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

>>>>>>> 5c7e73eabeecadce96d3a3dad651b281d82fdc23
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
        countries={countries}
        network={networkData}
      />
<<<<<<< HEAD

      {/* Section FAQ éditoriale SEO */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 mt-10">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Questions fréquentes sur la rentabilité du minage crypto
          </h2>
          <div className="grid md:grid-cols-3 gap-5 text-xs sm:text-sm">
            <div className="space-y-1.5">
              <h3 className="font-bold text-slate-900">
                Comment est calculé le profit net ?
              </h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Le simulateur interroge en direct la difficulté et la récompense de chaque bloc (BTC, KAS, ALPH, LTC+DOGE, XMR, ZEC, ETC, RVN, ERG), déduit les frais de pool et soustrait le coût électrique exact selon le tarif du pays choisi.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-bold text-slate-900">
                Pourquoi le tarif du kWh est-il décisif ?
              </h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                L&apos;électricité représente 70 % à 90 % des coûts opérationnels d&apos;une ferme de minage. Un écart de 0,04 $/kWh contre 0,25 $/kWh détermine directement si un ASIC est amorti en 14 mois ou déficitaire.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-bold text-slate-900">
                Comment réduire les frais de pool à 0 % ?
              </h3>
              <p className="text-slate-600 text-xs leading-relaxed">
                Les pools classiques prélèvent 1 % à 2,5 % de vos récompenses. En réservant votre accès sur{' '}
                <Link href="/pools" className="text-amber-700 font-semibold hover:underline">
                  nos futures pools Stratum V2
                </Link>
                , vous bénéficiez de 0 % de frais pendant les 6 premiers mois.
              </p>
            </div>
          </div>
        </div>
      </section>
=======
>>>>>>> 5c7e73eabeecadce96d3a3dad651b281d82fdc23
    </main>
  );
}
