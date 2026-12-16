import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import TelemetryTracker from '@/components/TelemetryTracker';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://btc-mining-calc.vercel.app';

export const metadata: Metadata = {
<<<<<<< HEAD
  metadataBase: new URL(siteUrl),
  title: {
    default: 'HashAtlas — Simulateur Rentabilité Minage Crypto & Pools 0 % Frais',
    template: '%s | HashAtlas',
  },
  description:
    'Calculateur de rentabilité du minage crypto en temps réel sur 9 algorithmes PoW (Bitcoin, Kaspa, Alephium, Litecoin, Monero, Ravencoin) et 170+ pays. Pools Stratum V2 à 0 % de frais pendant 6 mois.',
  keywords: [
    'calculateur minage crypto',
    'rentabilité minage bitcoin',
    'simulateur minage asic',
    'minage kaspa rentabilité',
    'pool minage 0 frais',
    'stratum v2 pool',
    'coût électricité minage pays',
    'amortissement antminer s21',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    url: siteUrl,
    siteName: 'HashAtlas',
    title: 'HashAtlas — Où est-il rentable de miner de la Crypto ?',
    description:
      'Simulez votre cashflow net, votre ROI matériel et votre récupération de chaleur sur 170+ pays en temps réel. Pools 0 % de frais pendant 6 mois.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HashAtlas — Simulateur Rentabilité Minage Crypto & Pools 0 % Frais',
    description:
      'Calculateur temps réel 9 cryptos PoW • 170+ pays • Pools Stratum V2 à 0 % pendant 6 mois.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
=======
  title: 'HashAtlas — Simulateur de Minage Crypto & Pools 0 % Frais Stratum V2',
  description:
    'Simulez la rentabilité du minage sur 9 cryptomonnaies Proof-of-Work par pays en temps réel, auditez votre sécurité réseau et préparez votre connexion à nos pools 0 % de frais.',
>>>>>>> 5c7e73eabeecadce96d3a3dad651b281d82fdc23
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-amber-200 selection:text-slate-900`}
      >
        <TelemetryTracker />
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
