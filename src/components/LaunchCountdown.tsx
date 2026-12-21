'use client';

import { useSyncExternalStore } from 'react';

interface Props {
  targetDateIso?: string | null;
  label?: string;
}

function subscribe(callback: () => void) {
  const id = setInterval(callback, 1000);
  return () => clearInterval(id);
}

function getClientTimestamp() {
  return Math.floor(Date.now() / 1000) * 1000;
}

function getServerTimestamp() {
  return null;
}

export default function LaunchCountdown({
  targetDateIso,
  label = 'Ouverture de la première pool Bêta (0 % frais)',
}: Props) {
  const now = useSyncExternalStore<number | null>(
    subscribe,
    getClientTimestamp,
    getServerTimestamp
  );

  const rawTarget = (targetDateIso ?? process.env.NEXT_PUBLIC_POOL_LAUNCH_DATE ?? '').trim();
  const targetMs = rawTarget ? Date.parse(rawTarget) : Number.NaN;

  // Aucune fausse date : si NEXT_PUBLIC_POOL_LAUNCH_DATE n'est pas configurée, on ne rend rien.
  if (!rawTarget || Number.isNaN(targetMs)) {
    return null;
  }

  const remainingMs = now !== null ? targetMs - now : null;
  const isLaunched = remainingMs !== null && remainingMs <= 0;

  if (isLaunched) {
    return (
      <div className="inline-flex flex-wrap items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-bold">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span>Ouverture atteinte — la première phase Bêta est prête.</span>
      </div>
    );
  }

  const totalSeconds = remainingMs !== null ? Math.floor(remainingMs / 1000) : null;
  const days = totalSeconds !== null ? Math.floor(totalSeconds / 86400) : null;
  const hours = totalSeconds !== null ? Math.floor((totalSeconds % 86400) / 3600) : null;
  const minutes = totalSeconds !== null ? Math.floor((totalSeconds % 3600) / 60) : null;
  const seconds = totalSeconds !== null ? totalSeconds % 60 : null;

  const pad = (val: number | null) => (val === null ? '--' : String(val).padStart(2, '0'));

  const targetDisplay = new Date(targetMs).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Paris',
  });

  const blocks = [
    { unit: 'Jours', value: days === null ? '--' : String(days).padStart(2, '0') },
    { unit: 'Heures', value: pad(hours) },
    { unit: 'Min', value: pad(minutes) },
    { unit: 'Sec', value: pad(seconds) },
  ];

  return (
    <div className="rounded-2xl bg-slate-950/60 border border-slate-700/80 p-4 inline-flex flex-col gap-3 max-w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <span className="inline-flex items-center gap-2 font-bold uppercase tracking-wider text-amber-300">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span>{label}</span>
        </span>
        <span className="text-slate-400 font-medium">Cible : {targetDisplay}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3" role="timer" aria-live="off">
        {blocks.map((item) => (
          <div
            key={item.unit}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-center min-w-[60px]"
          >
            <div className="font-mono text-xl sm:text-2xl font-extrabold text-white tabular-nums leading-none">
              {item.value}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mt-1">
              {item.unit}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
