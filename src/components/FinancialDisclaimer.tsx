import Link from 'next/link';
import { FINANCIAL_DISCLAIMER } from '@/config/energySources';

export default function FinancialDisclaimer() {
  return (
    <aside className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 leading-relaxed flex flex-wrap items-center justify-between gap-2">
      <p>{FINANCIAL_DISCLAIMER}</p>
      <Link
        href="/mentions-legales"
        className="font-bold underline text-amber-900 hover:text-amber-700 whitespace-nowrap"
      >
        Mentions légales &amp; sources
      </Link>
    </aside>
  );
}
