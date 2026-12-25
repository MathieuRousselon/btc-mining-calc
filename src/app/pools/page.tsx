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
            Gérer une pool publique FPPS/PPS+ pour des clients demande une trésorerie, une défense anti-DDoS 24/7 et une garde sécurisée des clés privées. En attendant une éventuelle pool Solo pédagogique open source, ce comparateur te permet de choisir une pool établie en connaissance de cause.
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

        <PoolComparator />

        {/* Mise au point technique Stratum */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Mise au point technique
          </span>
          <h2 className="text-xl font-extrabold text-slate-900">
            Stratum n&apos;est pas une entreprise concurrente, c&apos;est le protocole standard
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            Comme HTTP pour les sites web ou SMTP pour les emails, <strong>Stratum V1 et V2</strong> sont des protocoles ouverts et gratuits. Tous les ASICs (Bitmain, MicroBT, Canaan, Bitaxe) sont programmés en usine pour communiquer en Stratum : si tu codes ta propre pool Solo pédagogique (en Go, Rust ou Node.js connectée à Bitcoin Core via <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">getblocktemplate</code>), ton serveur doit justement implémenter Stratum.
          </p>
        </section>

        <FinancialDisclaimer />
      </div>
    </main>
  );
}
