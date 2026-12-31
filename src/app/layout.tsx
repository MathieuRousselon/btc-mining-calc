import Advertising from '@/components/Advertising';
import Audience from '@/components/Audience';
import { Preferences } from '@/components/Preferences';
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { platform, SITE_CONFIG } from '@/config/brand';
import { buildWebsiteJsonLd } from '@/lib/seoSchemas';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  referrer: 'no-referrer',
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: `${SITE_CONFIG.shortName} — Simulateur Rentabilité Minage Crypto & Outils Solo`,
    template: `%s | ${SITE_CONFIG.shortName}`,
  },
  description: SITE_CONFIG.description,
  keywords: [
    'calculateur minage crypto',
    'rentabilité minage bitcoin',
    'miner vs acheter bitcoin dca',
    'tarif edf minage france tempo hc',
    'loterie solo mining bitaxe',
    'carte mondiale du minage',
    'coût électricité minage pays',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: SITE_CONFIG.locale,

    siteName: SITE_CONFIG.shortName,
    title: `${SITE_CONFIG.shortName} — Où est-il rentable de miner de la Crypto ?`,
    description: SITE_CONFIG.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_CONFIG.shortName} — Simulateur Minage Crypto, DCA & Solo`,
    description: SITE_CONFIG.description,
  },
  robots: {
    index: process.env.NEXT_PUBLIC_NOINDEX !== 'true',
    follow: true,
    googleBot: {
      index: process.env.NEXT_PUBLIC_NOINDEX !== 'true',
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const websiteSchema = buildWebsiteJsonLd();

  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-amber-200 selection:text-slate-900`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteSchema).replace(/</g, '\\u003c'),
          }}
        />

        <Preferences>
        <a className="skip" href="#contenu">Aller au contenu</a>
        <Navbar />
        <div className="flex-1" id="contenu" tabIndex={-1}>{children}</div>
        <Advertising />
        <Footer />
        </Preferences>
        {platform === 'vercel' && <Audience />}
      </body>
    </html>
  );
}