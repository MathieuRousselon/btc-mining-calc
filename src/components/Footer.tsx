import Link from 'next/link';
import { SITE_CONFIG } from '@/config/brand';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200/80 mt-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-24 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-slate-500">
        <div className="space-y-1">
          <div className="font-bold text-slate-800 flex items-center gap-2">
            <span>{SITE_CONFIG.shortName} — Minage Proof-of-Work</span>

          </div>
          <p>
            Données réseau : Mempool.space, <a href="https://www.coingecko.com/en/api" rel="noreferrer" className="underline">Data provided by CoinGecko</a>, Kaspa API &amp; 2Miners. Estimations indicatives — pas de conseil financier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-semibold text-slate-700">
          <Link href="/" className="hover:text-slate-950 transition">
            Simulateur
          </Link>
          <Link href="/outils" className="hover:text-slate-950 transition">
            Outils (DCA / France)
          </Link>
          <Link href="/pools" className="hover:text-amber-700 transition">
            Pools &amp; Hosting
          </Link>
          <Link href="/solo" className="hover:text-slate-950 transition">
            Solo Bitaxe
          </Link>
          <Link href="/securite" className="hover:text-slate-950 transition">
            Sécurité
          </Link>
          <Link href="/api-docs" className="hover:text-slate-950 transition">
            API v1
          </Link>
          <Link href="/sources">Sources et tarifs</Link>
          <Link href="/mentions-legales" className="hover:text-slate-950 transition underline">
            Mentions légales
          </Link>
        </div>
      </div>
    </footer>
  );
}