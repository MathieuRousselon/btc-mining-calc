import Link from 'next/link';
import { SITE_CONFIG } from '@/config/brand';
import { poolsEnabled } from '@/config/features';
import Feedback from './Feedback';

export default function Footer(){
  return <footer className="foot"><div className="wrap">
    <nav aria-label="Ressources">
      <Link href="/securite">Sécurité</Link><Link href="/api-docs">Documentation API</Link>
      <Link href="/sources">Sources et tarifs</Link><Link href="/mentions-legales">Mentions légales</Link>
      {poolsEnabled && <Link href="/pools">Pools</Link>}
      <Link href="/mentions-legales#contact">Contact</Link><Feedback/>
    </nav>
    <p>{SITE_CONFIG.shortName} · Estimations indicatives, sans conseil financier. Données de <a href="https://docs.coingecko.com/reference/introduction" rel="noreferrer">CoinGecko</a> et mempool.space.</p>
  </div></footer>;
}
