'use client';

import { useState, useEffect } from 'react';
import poolsData from '@/data/pools.json';
import { PoolConfig } from '@/types/mining';

interface Props {
  initialCoin?: string;
}

export default function PoolPreviewSection({ initialCoin = 'BTC' }: Props) {
  const pools = poolsData as PoolConfig[];
  const defaultPool =
    pools.find((p) => p.coin.toUpperCase() === initialCoin.toUpperCase()) || pools[0];

  const [selectedCoin, setSelectedCoin] = useState<string>(defaultPool.coin);
  const [payoutMode, setPayoutMode] = useState<'PPLNS' | 'SOLO'>('PPLNS');
  const [workerName, setWorkerName] = useState<string>('rig-01');
  const [copied, setCopied] = useState<boolean>(false);

  // Formulaire liste d'attente connecté à /api/waitlist
  const [email, setEmail] = useState<string>('');
  const [hashrateNote, setHashrateNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    updated: boolean;
    totalRegistered: number;
  } | null>(null);
  const [waitlistCount, setWaitlistCount] = useState<number | null>(null);

  useEffect(() => {
    fetch('/api/waitlist')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.count === 'number') {
          setWaitlistCount(data.count);
        }
      })
      .catch(() => {});
  }, []);

  const currentPool = pools.find((p) => p.coin === selectedCoin) || pools[0];
  const poolHostWithPort = `${currentPool.host}:${currentPool.port}`;
  const fullUrl = `${currentPool.protocol}://${poolHostWithPort}`;
  const activeFee = payoutMode === 'PPLNS' ? currentPool.feePplns : currentPool.feeSolo;

  const handleCopy = () => {
    navigator.clipboard?.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          coin: currentPool.coin,
          payoutMode,
          workerName: workerName || 'rig-01',
          hashrateNote,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMessage(data.error || 'Une erreur est survenue.');
      } else {
        setSubmittedInfo({
          updated: Boolean(data.updated),
          totalRegistered: Number(data.totalRegistered || 1),
        });
        if (typeof data.totalRegistered === 'number') {
          setWaitlistCount(data.totalRegistered);
        }
      }
    } catch {
      setErrorMessage('Impossible de joindre le serveur. Vérifiez votre connexion.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: PoolConfig['status']) => {
    if (status === 'live') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold">
          En ligne
        </span>
      );
    }
    if (status === 'beta') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[11px] font-bold">
          Bêta ouverte
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-slate-700 text-slate-300 text-[11px] font-semibold">
        Phase 2
      </span>
    );
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8 items-start">
      {/* Colonne gauche : Aperçu technique & Générateur Stratum (7 cols) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
              Configurateur Dynamique Stratum
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
              Préparez la connexion de vos machines
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold">
            {payoutMode === 'PPLNS'
              ? '0 % Frais (6 mois offerts)'
              : `${activeFee.toString().replace('.', ',')} % Frais SOLO`}
          </span>
        </div>

        {/* Sélection Crypto depuis src/data/pools.json */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            1. Choisissez la pool cible ({pools.length} réseaux configurés)
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {pools.map((poolItem) => {
              const active = selectedCoin === poolItem.coin;
              return (
                <button
                  key={poolItem.coin}
                  type="button"
                  onClick={() => {
                    setSelectedCoin(poolItem.coin);
                    setSubmittedInfo(null);
                  }}
                  className={`relative py-2.5 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {poolItem.isNewLaunch && (
                    <span className="absolute -top-2 -right-1 px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[9px] font-extrabold uppercase shadow-2xs">
                      New
                    </span>
                  )}
                  <div>{poolItem.coin}</div>
                  <div
                    className={`text-[9px] font-normal truncate mt-0.5 ${
                      active ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {poolItem.status === 'live'
                      ? 'LIVE • 0%'
                      : poolItem.status === 'beta'
                        ? 'BÊTA • 0%'
                        : 'BIENTÔT'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode de rémunération & Nom du Worker */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              2. Schéma de récompense
            </label>
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setPayoutMode('PPLNS')}
                className={`py-2 rounded-lg transition cursor-pointer ${
                  payoutMode === 'PPLNS'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                PPLNS ({currentPool.feePplns}%)
              </button>
              <button
                type="button"
                onClick={() => setPayoutMode('SOLO')}
                className={`py-2 rounded-lg transition cursor-pointer ${
                  payoutMode === 'SOLO'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                SOLO ({currentPool.feeSolo}%)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              3. Identifiant Worker
            </label>
            <input
              type="text"
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
              placeholder="rig-01"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl bg-slate-50 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* Terminal d'aperçu Stratum */}
        <div className="bg-slate-950 text-slate-200 rounded-xl p-4 sm:p-5 font-mono text-xs space-y-3 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              <span className="text-slate-300 ml-1 font-sans font-semibold">
                {currentPool.name} ({currentPool.algorithm})
              </span>
              {getStatusBadge(currentPool.status)}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-amber-400 font-sans font-semibold text-[11px] transition cursor-pointer"
            >
              {copied ? 'Copié !' : 'Copier l’URL'}
            </button>
          </div>

          <div className="space-y-1.5 leading-relaxed">
            <div>
              <span className="text-slate-500">URL Pool : </span>
              <span className="text-emerald-400 break-all">{fullUrl}</span>
            </div>
            <div>
              <span className="text-slate-500">Worker   : </span>
              <span className="text-amber-300">
                VOTRE_ADRESSE_COLD_WALLET.{workerName || 'rig-01'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Password : </span>
              <span className="text-slate-300">
                {payoutMode === 'SOLO' ? 'm=solo' : 'x'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Paiement : </span>
              <span className="text-slate-300">Auto dès {currentPool.minPayout}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-sans flex flex-wrap items-center justify-between gap-2">
            <span>{currentPool.notes}</span>
            <span className="text-amber-400/90 font-semibold">EU-West (Paris / Francfort)</span>
          </div>
        </div>
      </div>

      {/* Colonne droite : Liste d'accès prioritaire reliée à /api/waitlist (5 cols) */}
      <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-md border border-slate-800 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Offre Lancement • 0 % frais 6 mois</span>
          </div>
          {waitlistCount !== null && waitlistCount > 0 && (
            <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-400/20 px-2.5 py-0.5 rounded-full">
              {waitlistCount} inscrit{waitlistCount > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <h3 className="text-2xl font-extrabold leading-tight">
          Soyez alerté dès l&apos;ouverture de la pool {currentPool.coin}
        </h3>

        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
          Enregistrez votre adresse email pour recevoir les accès Stratum en avant-première et profiter de{' '}
          <strong className="text-emerald-400">0 % de frais pendant 6 mois complets</strong> dès le lancement.
        </p>

        {submittedInfo ? (
          <div className="p-5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 space-y-2.5">
            <div className="font-bold text-emerald-300 text-sm">
              {submittedInfo.updated
                ? `Préférences mises à jour pour ${currentPool.coin} !`
                : `Inscription enregistrée pour la pool ${currentPool.coin} !`}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Votre contact <span className="font-mono text-white">{email}</span> est bien sauvegardé
              (inscription #{submittedInfo.totalRegistered}). Vous recevrez les identifiants de{' '}
              <span className="font-mono text-amber-300">{poolHostWithPort}</span> dès son ouverture.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmittedInfo(null);
                setHashrateNote('');
              }}
              className="text-xs text-emerald-300 underline pt-1 cursor-pointer"
            >
              Inscrire une autre crypto ou machine
            </button>
          </div>
        ) : (
          <form onSubmit={handleWaitlistSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Email de notification
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mineur@domaine.fr"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Matériel &amp; Hashrate envisagé (optionnel)
              </label>
              <input
                type="text"
                value={hashrateNote}
                onChange={(e) => setHashrateNote(e.target.value)}
                placeholder={`Ex: 2x Antminer (${currentPool.coin})`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            {errorMessage && (
              <div className="p-2.5 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-sm transition shadow-sm cursor-pointer"
            >
              {isSubmitting
                ? 'Enregistrement en cours...'
                : `Réserver mon accès Bêta ${currentPool.coin} (0 % frais 6 mois) →`}
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="p-2 rounded-lg bg-slate-950/50">
            <div className="font-mono font-bold text-emerald-400">0 %</div>
            <div className="text-slate-400">6 premiers mois</div>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/50">
            <div className="font-mono font-bold text-white">Stratum V2</div>
            <div className="text-slate-400">Chiffré</div>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/50">
            <div className="font-mono font-bold text-amber-400">{pools.length} Pools</div>
            <div className="text-slate-400">Multi-PoW</div>
          </div>
        </div>
      </div>
    </div>
  );
}
