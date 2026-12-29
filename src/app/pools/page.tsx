import { redirect } from 'next/navigation';
import { poolsEnabled } from '@/config/features';
import Feedback from '@/components/Feedback';
import MiningPools from '@/components/MiningPools';
import Link from 'next/link';
import { Metadata } from 'next';
import PoolComparator from '@/components/PoolComparator';
import FinancialDisclaimer from '@/components/FinancialDisclaimer';

export const metadata: Metadata = {
  alternates: { canonical: '/pools' },
  title: 'Comparateur de Pools Bitcoin & Hosting (Stratum V1/V2)',
  description:
    'Comparateur neutre des pools Bitcoin existantes (FPPS, PPLNS, SOLO, Stratum V2, Lightning, KYC), distinction tarifs Hosting vs Résidentiel et explication du protocole Stratum.',
};

export default function PoolsPage() {
  if (!poolsEnabled) redirect('/');
  return (
    <main className="py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-8 sm:p-10 shadow-md border border-slate-800 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
            <span>Comparateur neutre — Transparence</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Comparer les pools Bitcoin existantes et l&apos;hébergement industriel
          </h1>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl">
            Comparez les frais, les modalités de paiement et les protocoles avant de connecter votre matériel.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/solo"
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition"
            >
              Loterie Solo Mining (Bitaxe)
            </Link>
            <Link
              href="/outils"
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 transition"
            >
              Miner vs Acheter (DCA)
            </Link>
          </div>
        </div>

        <MiningPools />
        <Feedback pool />
        <PoolComparator />

        {/* Mise au point technique Stratum */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Mise au point technique
          </span>
          <h2 className="text-xl font-extrabold text-slate-900">
            Connecter un mineur à une pool
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            Vérifiez la compatibilité du matériel et du protocole, puis saisissez l’adresse Stratum et l’identifiant fournis par la pool dans votre mineur. Ne communiquez jamais la phrase de récupération de votre portefeuille.
          </p>
        </section>

        <FinancialDisclaimer />
      </div>
    </main>
  );
}
