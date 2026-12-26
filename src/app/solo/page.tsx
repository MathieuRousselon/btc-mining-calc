import { Metadata } from 'next';
import Link from 'next/link';
import { getLiveMarketSnapshot } from '@/lib/liveMarket';
import OutdatedDataBanner from '@/components/OutdatedDataBanner';
import SoloLotteryTool from '@/components/SoloLotteryTool';
import FinancialDisclaimer from '@/components/FinancialDisclaimer';

export const revalidate = 120;

export const metadata: Metadata = {
  alternates: { canonical: '/solo' },
  title: 'Loterie Solo Mining Bitcoin (Bitaxe / NerdQaxe++)',
  description:
    'Calculez vos probabilités exactes de trouver un bloc Bitcoin en solo avec un Bitaxe, NerdQaxe++ ou ASIC, et découvrez le fonctionnement d’un serveur Stratum solo.',
};

export default async function SoloPage() {
  const market = await getLiveMarketSnapshot();

  return (
    <main className="py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 border border-slate-800 space-y-4">
          <OutdatedDataBanner market={market} />
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Solo Mining &amp; Loterie Bitaxe
          </h1>
          <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
            En solo mining non-custodial, aucun fonds n&apos;est gardé par une pool : si votre mineur résout un bloc valide, la récompense part directement vers votre adresse Bitcoin. C&apos;est aussi le meilleur projet pédagogique pour comprendre Stratum et Bitcoin Core.
          </p>
        </div>

        <SoloLotteryTool
          initialDifficulty={market.difficulty}
          initialNetworkHashrateEH={market.networkHashrateEH}
          initialBlockRewardBTC={market.blockRewardBTC}
        />

        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-3 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-extrabold text-slate-900">
            Comment monter sa propre mini-pool Solo pédagogique ?
          </h2>
          <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm">
            <li>Déployer un nœud complet Bitcoin Core (testnet ou signet pour apprendre sans gros SSD NVMe) sur un serveur Linux non-root.</li>
            <li>Coder ou déployer un serveur Stratum V1/V2 (Go, Rust, Node.js, CKPool ou Public Pool) relié en local à <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">getblocktemplate</code>.</li>
            <li>Pointer un petit mineur type Bitaxe vers le port Stratum et observer la validation réelle des shares.</li>
          </ol>
          <div className="pt-2">
            <Link
              href="/pools"
              className="text-xs font-bold text-slate-900 underline hover:text-amber-700"
            >
              Comparer les pools existantes (dont CKPool Solo)
            </Link>
          </div>
        </section>

        <FinancialDisclaimer />
      </div>
    </main>
  );
}
