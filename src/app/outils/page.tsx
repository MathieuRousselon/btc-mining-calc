import { Metadata } from 'next';
import Link from 'next/link';
import { getLiveMarketSnapshot } from '@/lib/liveMarket';
import OutdatedDataBanner from '@/components/OutdatedDataBanner';
import MinerVsDcaTool from '@/components/MinerVsDcaTool';
import FranceEnergySimulator from '@/components/FranceEnergySimulator';
import { Simulator } from '@/components/Simulator';
import HeatTool from '@/components/HeatTool';
import FinancialDisclaimer from '@/components/FinancialDisclaimer';

export const revalidate = 120;

export const metadata: Metadata = {
  alternates: { canonical: '/outils' },
  title: 'Outils de minage, électricité et chauffage',
  description:
    'Comparez le minage Bitcoin face au DCA avec Halving 2028, simulez votre contrat électricité France (Base, HP/HC, Tempo, surplus solaire) et estimez la chaleur récupérable.',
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
  const sp=await searchParams;
  const tabs=[
    ['dca','Miner ou acheter du Bitcoin'],
    ['france','Électricité française'],
    ['chaleur','Récupération de chaleur'],
    ['avance','Simulation avancée']
  ];
  const tab=tabs.find(([id])=>id===sp.tab)?.[0]??'dca';
  const market=tab==='dca'?await getLiveMarketSnapshot():null;

  const frozen = sp.v === '1';
  const snapshot = frozen ? sp : { fee: sp.fee };
  const broken = frozen && ['fee','months','growth','start','end','height','diff','reward','kwh','hw','watts','hashrate','halving']
    .some(k => typeof sp[k] !== 'string' || !sp[k]?.trim() || !Number.isFinite(Number(sp[k])));
  return (
    <main className="wrap page stack" data-tool={tab}>
      <h1>Outils</h1>
      <nav className="tabs" aria-label="Choisir un outil">
        {tabs.map(([id,label])=><Link key={id} href={'/outils?tab='+id} aria-current={tab===id?'page':undefined}>{label}</Link>)}
      </nav>
      {tab==='france'&&<FranceEnergySimulator/>}
      {tab==='chaleur'&&<HeatTool/>}
      {tab==='avance'&&<Simulator view="advanced"/>}
      {market&&<>
        {frozen ? <p>Simulation figée · valeurs du lien sans actualisation des cours.</p> : <OutdatedDataBanner market={market} />}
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

      </>}
      <FinancialDisclaimer/>
    </main>
  );
}
