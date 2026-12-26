// Source unique d'identité de marque — modifie ce fichier lors du changement de nom
// pour éviter la collision avec hashatlas.pages.dev.

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://btc-mining-calc.vercel.app';

// Seule la variable explicitement publique peut apparaître sur le site.
const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? '';
const publicContact = /^[^@\s<>]+@[^@\s<>]+\.[a-z]{2,}$/i.test(email) &&
  !/@(?:example\.(?:com|org|net)|localhost\..+)$|\.(?:example|invalid|test)$/i.test(email)
  ? email : null;

export const SITE_CONFIG = {
  // Remplace par ton nouveau nom définitif dès qu'il est choisi (et déposé / libre en domaine)
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'MiningCalc',
  shortName: process.env.NEXT_PUBLIC_BRAND_NAME || 'MiningCalc',
  url: rawSiteUrl.replace(/\/+$/, ''),
  contactEmail: publicContact,
  tagline: 'Simulateur de rentabilité minage PoW, comparateur pools & outils Solo',
  description:
    'Calculateur de rentabilité du minage crypto (BTC & 9 algorithmes), simulateur Miner vs DCA, mode énergie France (Base / HP-HC / Tempo / Solaire) et loterie Solo Bitaxe.',
  locale: 'fr_FR',
};

export const BRAND_RENAME_REMINDER =
  'Pense à choisir un nom distinct de HashAtlas (collision avec hashatlas.pages.dev) avant d’acheter ton domaine définitif.';
