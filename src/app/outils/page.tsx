import { Metadata } from 'next';
import Link from 'next/link';
import { getLiveMarketSnapshot } from '@/lib/liveMarket';
import OutdatedDataBanner from '@/components/OutdatedDataBanner';
import MinerVsDcaTool from '@/components/MinerVsDcaTool';
import FranceEnergySimulator from '@/components/FranceEnergySimulator';
import ModernAsicCatalog from '@/components/ModernAsicCatalog';
import FinancialDisclaimer from '@/components/FinancialDisclaimer';

export const revalidate = 120;

export const metadata: Metadata = {
  alternates: { canonical: '/outils' },
  title: 'Outils Minage : Miner vs DCA, Mode France EDF & Catalogue ASIC',
  description:
    'Comparez le minage Bitcoin face au DCA avec Halving 2028, simulez votre contrat électricité France (Base, HP/HC, Tempo, surplus solaire) et filtrez les ASICs récents.',
};

interface PageProps {
  searchParams: Promise<{
    [key: string]: string | undefined;
    kwh?: string;
    hashrate?: string;
    watts?: string;
    hw?: string;
    halving?: string;
  }>;
}

export default async function OutilsPage({ searchParams }: PageProps) {
  const [market, sp] = await Promise.all([getLiveMarketSnapshot(), searchParams]);

  const frozen = sp.v === '1';
  const snapshot = frozen ? sp : { fee: sp.fee };
  const broken = frozen && ['fee','months','growth','start','end','height','diff','reward','kwh','hw','watts','hashrate','halving']
    .some(k => typeof sp[k] !== 'string' || !sp[k]?.trim() || !Number.isFinite(Number(sp[k])));
  return (
    <main className="py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 border border-slate-800 space-y-4">
          {frozen ? <p>Simulation figée · valeurs du lien, sans actualisation des cours.</p> : <OutdatedDataBanner market={market} />}
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Outils avancés de décision minage
          </h1>
          <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
            Des simulations honnêtes pour éviter les mauvaises surprises : amortissement au-delà de 4 ans, halving d&apos;avril 2028, tarification électrique française et comparaison directe face à l&apos;achat de BTC.
          </p>
          <div className="flex flex-wrap gap-3 text-xs font-bold pt-1">
            <Link
              href="/solo"
              className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 transition"
            >
              Loterie Solo Mining
            </Link>
            <Link
              href="/api-docs"
              className="px-3.5 py-2 rounded-xl bg-slate-800 text-white border border-slate-700 hover:bg-slate-700 transition"
            >
              API REST /api/v1/rates
            </Link>
          </div>
        </div>

        {broken || (sp.v && !frozen) ? <p role="alert">Lien de simulation incomplet ou incompatible.</p> : <MinerVsDcaTool
          key={JSON.stringify(sp)} snapshot={snapshot}
          initialBtcPriceUSD={market.btcPriceUSD}
          initialDifficulty={market.difficulty}
          initialBlockRewardBTC={market.blockRewardBTC}
          initialBlockHeight={market.blockHeight}
          initialKwhUSD={sp.kwh}
          initialHashrateTH={sp.hashrate}
          initialWatts={sp.watts}
          initialHwCostUSD={sp.hw}
          initialHalving={sp.halving !== '0'}
        />}

        <div id="france"><FranceEnergySimulator /></div>

        <ModernAsicCatalog />

        <FinancialDisclaimer />
      </div>
    </main>
  );
}
