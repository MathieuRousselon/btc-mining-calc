import Link from 'next/link';
import { Metadata } from 'next';
import PoolPreviewSection from '@/components/PoolPreviewSection';
import LaunchCountdown from '@/components/LaunchCountdown';
import { COINS } from '@/data/coins';
import { CoinId } from '@/types/mining';

export const metadata: Metadata = {
  alternates: { canonical: '/pools' },
  title: 'Pools de Minage 0 % Frais pendant 6 mois — HashAtlas Stratum V2',
  description:
    'Préparez la migration de vos ASICs, GPUs et CPUs vers nos futures pools de minage haute performance : 0 % de frais pendant les 6 premiers mois, Stratum V2 chiffré et paiements transparents.',
};

interface PageProps {
  searchParams: Promise<{ coin?: string }>;
}

export default async function PoolsPage({ searchParams }: PageProps) {
  const { coin } = await searchParams;
  const upperCoin = coin?.toUpperCase() as CoinId | undefined;
  const validCoin: CoinId = upperCoin && COINS[upperCoin] ? upperCoin : 'BTC';
  const launchDateIso = process.env.NEXT_PUBLIC_POOL_LAUNCH_DATE || null;

  return (
    <main className="py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-8 sm:p-10 shadow-md border border-slate-800">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              <span>Offre de Lancement</span>
              <span>•</span>
              <span>0 % de frais pendant 6 mois</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Gardez 100 % de vos récompenses sur nos{' '}
              <span className="text-amber-400">Pools à 0 % de frais</span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Pour accompagner le lancement de notre infrastructure, toutes nos pools PPLNS seront à{' '}
              <strong className="text-emerald-400">0 % de frais pendant les 6 premiers mois</strong> (puis 0,5 % seulement). Équipées nativement de{' '}
              <strong className="text-white">Stratum V2</strong> et reliées à votre tableau de bord de rentabilité.
            </p>

            <div className="pt-1">
              <LaunchCountdown targetDateIso={launchDateIso} />
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/"
                className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold transition"
              >
                ← Simuler mes gains à 0 % de frais
              </Link>
              <Link
                href="/securite"
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition"
              >
                Préparer mon réseau (Audit VLAN &amp; Cold Wallet) →
              </Link>
            </div>
          </div>
        </div>

        {/* Module interactif : Configurateur Stratum + Waitlist */}
        <PoolPreviewSection initialCoin={validCoin} />

        {/* Parcours de transition en 3 étapes */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">
              Comment préparer votre transition dès aujourd&apos;hui
            </h2>
            <span className="text-xs font-semibold text-slate-500">3 étapes simples</span>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 font-mono font-bold text-sm flex items-center justify-center">
                01
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                Calibrez votre rentabilité à 0 %
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dans le simulateur, activez le préréglage <strong>« Notre Pool (0% • 6 mois) »</strong> pour mesurer le gain net par rapport aux pools facturant 1,5 % à 2,5 %.
              </p>
              <Link href="/" className="inline-block text-xs font-bold text-blue-600 hover:underline pt-1">
                Ouvrir le simulateur →
              </Link>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 font-mono font-bold text-sm flex items-center justify-center">
                02
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                Isolez vos machines &amp; UTXO
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Configurez un VLAN dédié et préparez une adresse de réception sur <strong>Hardware Wallet</strong> pour recevoir vos paiements automatiques sans intermédiaire.
              </p>
              <Link href="/securite" className="inline-block text-xs font-bold text-blue-600 hover:underline pt-1">
                Lancer l&apos;audit de sécurité →
              </Link>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 font-mono font-bold text-sm flex items-center justify-center">
                03
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                Basculez en 1 clic à l&apos;ouverture
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dès l&apos;ouverture des nœuds européens, copiez simplement l&apos;URL Stratum ci-dessus dans l&apos;interface de votre ASIC ou de votre logiciel de minage.
              </p>
              <span className="inline-block text-xs font-bold text-emerald-700 pt-1">
                Compatibilité Bitmain, WhatsMiner, IceRiver, HiveOS
              </span>
            </div>
          </div>
        </section>

        {/* Architecture & Engagements */}
        <section className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-xs space-y-6">
          <h2 className="text-xl font-extrabold text-slate-900 border-b border-slate-100 pb-3">
            Architecture technique des futures pools
          </h2>

          <div className="grid sm:grid-cols-2 gap-5 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-slate-900">Stratum V2 &amp; Job Negotiation</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Protection cryptographique contre le vol de hashrate (Man-in-the-Middle) et possibilité pour les mineurs BTC de composer leurs propres modèles de blocs.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-slate-900">0 % Frais PPLNS pendant 6 mois</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Preuve de parts vérifiable en temps réel, redistribution intégrale des frais de transaction inclus dans les blocs et zéro frais pendant 180 jours.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-slate-900">Infrastructure Européenne Basse Latence</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Nœuds dédiés à Paris et Francfort (&lt; 15 ms en Europe) réduisant drastiquement le taux de <em>stale shares</em> (parts périmées).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="font-bold text-slate-900">Minage Fusionné LTC + DOGE inclus</div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sur Scrypt, vos machines mineront simultanément Litecoin et Dogecoin avec versement automatique des deux récompenses.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
