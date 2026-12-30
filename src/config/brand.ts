// Ces deux variables publiques sont intégrées lors de la compilation Next.js.
export const platform = process.env.NEXT_PUBLIC_HOST_PLATFORM || 'vercel';
const name = process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || (platform === 'vercel' ? 'MiningCalc' : 'Hashuneo');
const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://btc-mining-calc.vercel.app';
const site = new URL(rawSiteUrl);
if (!['http:', 'https:'].includes(site.protocol) || site.username || site.password ||
    site.pathname !== '/' || site.search || site.hash) {
  throw new Error('NEXT_PUBLIC_SITE_URL doit contenir seulement le protocole et le domaine.');
}

// Seule la variable explicitement publique peut apparaître sur le site.
const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? '';
const publicContact = /^[^@\s<>]+@[^@\s<>]+\.[a-z]{2,}$/i.test(email) &&
  !/@(?:example\.(?:com|org|net)|localhost\..+)$|\.(?:example|invalid|test)$/i.test(email)
  ? email : null;

export const SITE_CONFIG = {
  name,
  shortName: name,
  url: site.origin,
  contactEmail: publicContact,
  tagline: 'Simulateur de minage, carte mondiale et comparateur de matériel',
  description:
    'Calculateur de rentabilité du minage crypto (BTC & 9 algorithmes), simulateur Miner vs DCA, mode énergie France (Base / HP-HC / Tempo / Solaire) et loterie Solo Bitaxe.',
  locale: 'fr_FR',
};
