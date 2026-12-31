import Link from 'next/link';
import { SITE_CONFIG } from '@/config/brand';
import { poolsEnabled } from '@/config/features';
import {ManageAds} from './Advertising';
import {Statistics} from './Statistics';
import Feedback from './Feedback';

export default function Footer(){
  return <footer className="foot"><div className="wrap">
    <nav aria-label="Ressources">
      <Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} href="/securite">Sécurité</Link><Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} href="/api-docs">Documentation API</Link>
      <Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} href="/sources">Sources et tarifs</Link><Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} href="/mentions-legales">Mentions légales</Link>
      {poolsEnabled && <Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} href="/pools">Pools</Link>}
      <Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} href="/mentions-legales#contact">Contact</Link><Feedback/><ManageAds/>
    </nav>
    <Statistics/>
    <p>{SITE_CONFIG.shortName} · Estimations indicatives, sans conseil financier. Données de <a href="https://docs.coingecko.com/reference/introduction" rel="noreferrer">CoinGecko</a> et mempool.space.</p>
  </div></footer>;
}
