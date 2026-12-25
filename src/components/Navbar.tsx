'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SITE_CONFIG } from '@/config/brand';

export default function Navbar() {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Simulateur' },
    { href: '/outils', label: 'Outils' },
    { href: '/pools', label: 'Pools' },
    { href: '/solo', label: 'Solo' },
    { href: '/securite', label: 'Sécurité' },
  ];

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-white/85 border-b border-slate-200/80">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-amber-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <svg
              className="w-5 h-5 text-amber-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 2 2 7 12 12 22 7 12 2" />
              <polyline points="2 17 12 22 22 17" />
              <polyline points="2 12 12 17 22 12" />
            </svg>
          </div>
          <div>
            <div className="font-extrabold text-slate-900 tracking-tight text-base leading-none flex items-center gap-1.5">
              <span>{SITE_CONFIG.shortName}</span>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                PoW
              </span>
            </div>
            <span className="text-[11px] text-slate-500 hidden md:block">
              Rentabilité • Énergie • Comparateur Pools
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/' || pathname.startsWith('/country/')
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}