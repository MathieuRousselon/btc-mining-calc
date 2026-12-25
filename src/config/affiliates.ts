export const AFFILIATE_CONFIG = {
  // 1. Amazon Partenaires (https://partenaires.amazon.fr)
  // Mets ton identifiant partenaire ici (ex: "monprojet-21"), ajouté automatiquement aux liens Amazon.
  amazonTag: '',

  // 2. Wallets Matériels (Ledger / Trezor)
  ledgerUrl: 'https://shop.ledger.com',
  trezorUrl: 'https://trezor.io',

  // 3. Hébergement & Revendeurs ASIC
  paraguayHostingUrl: 'https://www.asicminervalue.com/hosting',
  defaultAsicResellerUrl: '', // Si rempli, remplace les liens génériques asicminervalue par ton lien affilié

  // 4. Accessoires récupération de chaleur (Amazon)
  wattmeterUrl: 'https://www.amazon.fr/s?k=prise+connectee+wattmetre+16a',
  insulatedDuctUrl: 'https://www.amazon.fr/s?k=gaine+ventilation+isolee+150mm',
  extractorFanUrl: 'https://www.amazon.fr/s?k=extracteur+air+silencieux+150mm',

  // 5. Nouveaux emplacements v7 (Miner vs DCA, Home-mining EU, Pools, Hosting)
  exchangeDcaUrl: '', // Lien affilié plateforme d'achat BTC / DCA
  homeMiningEuUrl: '', // Lien affilié revendeur EU (Bitaxe, NerdQaxe++, Avalon Nano 3S)
  poolAffiliateUrls: {} as Record<string, string>, // ex: { braiins: 'https://...', viabtc: 'https://...' }
  hostingAffiliateUrls: {} as Record<string, string>, // ex: { paraguay_example: 'https://...' }
};

export function formatAffiliateUrl(url: string): string {
  if (
    AFFILIATE_CONFIG.defaultAsicResellerUrl &&
    url.includes('asicminervalue.com/miners')
  ) {
    return AFFILIATE_CONFIG.defaultAsicResellerUrl;
  }

  if (!AFFILIATE_CONFIG.amazonTag) return url;
  if (url.includes('amazon.')) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}tag=${encodeURIComponent(AFFILIATE_CONFIG.amazonTag)}`;
  }
  return url;
}

export function getPoolAffiliateUrl(poolId: string, fallbackUrl: string): string {
  return AFFILIATE_CONFIG.poolAffiliateUrls[poolId] || fallbackUrl;
}
