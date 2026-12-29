import { Metadata } from 'next';
import { getLiveMarketSnapshot } from '@/lib/liveMarket';
import OutdatedDataBanner from '@/components/OutdatedDataBanner';
import SoloLotteryTool from '@/components/SoloLotteryTool';
import FinancialDisclaimer from '@/components/FinancialDisclaimer';

export const revalidate = 120;

export const metadata: Metadata = {
  alternates: { canonical: '/solo' },
  title: 'Loterie Solo Mining Bitcoin (Bitaxe / NerdQaxe++)',
  description:
    'Calculez vos probabilités estimées de trouver un bloc Bitcoin en solo avec un Bitaxe, NerdQaxe++ ou ASIC, et découvrez le fonctionnement d’un serveur Stratum solo.',
};

export default async function SoloPage() {
  const market = await getLiveMarketSnapshot();

  return (
    <main className="wrap page">
      <div className="stack">
        <h1>Minage en solo</h1>
        <OutdatedDataBanner market={market}/>
        <SoloLotteryTool
          initialDifficulty={market.difficulty}
          initialNetworkHashrateEH={market.networkHashrateEH}
          initialBlockRewardBTC={market.blockRewardBTC}
        />

        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-3 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-extrabold text-slate-900">
            Comment tester un serveur Stratum en local ?
          </h2>
          <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm">
            <li>Déployer un nœud complet Bitcoin Core (testnet ou signet pour apprendre sans gros SSD NVMe) sur un serveur Linux non-root.</li>
            <li>Coder ou déployer un serveur Stratum V1/V2 (Go, Rust, Node.js) relié en local à <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">getblocktemplate</code>.</li>
            <li>Pointer un petit mineur type Bitaxe vers le port Stratum et observer la validation réelle des shares.</li>
          </ol>

        </section>

        <FinancialDisclaimer />
      </div>
    </main>
  );
}
