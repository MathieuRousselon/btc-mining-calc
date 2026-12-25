import Link from 'next/link';
import { getMaintenanceState } from '@/lib/maintenance';

export const dynamic = 'force-dynamic';

export default async function MaintenancePage() {
  const state = await getMaintenanceState();

  return (
    <main className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full bg-slate-900 text-white rounded-3xl p-8 sm:p-10 border border-slate-800 shadow-xl text-center space-y-6">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
          <svg
            className="w-7 h-7 animate-pulse"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
          <span>Mode Maintenance Actif</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Le site revient dans quelques instants
        </h1>

        <p className="text-slate-300 text-sm leading-relaxed">
          {state.message}
        </p>

        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Maintenance planifiée</span>
          <Link
            href="/"
            className="text-amber-400 hover:text-amber-300 font-semibold transition"
          >
            Réessayer l&apos;accès →
          </Link>
        </div>
      </div>
    </main>
  );
}