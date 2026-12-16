import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200/80 mt-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-slate-500">
        <div className="space-y-1">
          <div className="font-bold text-slate-800 flex items-center gap-2">
            <span>HashAtlas — Écosystème de Minage Proof-of-Work</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Flux Temps Réel
            </span>
          </div>
          <p>
            Données réseau : Binance WebSocket, Mempool.space, Kaspa API &amp; 2Miners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-semibold text-slate-700">
          <Link href="/" className="hover:text-slate-950 transition">
            Simulateur
          </Link>
          <Link href="/pools" className="hover:text-amber-700 transition flex items-center gap-1">
            <span>Pools 0 % (6 mois offerts)</span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          </Link>
          <Link href="/securite" className="hover:text-slate-950 transition">
            Cybersécurité &amp; Algos
          </Link>
        </div>
      </div>
    </footer>
  );
}
