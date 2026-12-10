export const AFFILIATE_CONFIG = {
  // 1. Amazon Partenaires (https://partenaires.amazon.fr)
  // Mets ton identifiant partenaire ici (ex: "hashatlas-21"), il s'ajoutera automatiquement à tous les liens Amazon !
  amazonTag: '',

  // 2. Wallets Matériels (Programmes d'affiliation Ledger & Trezor : 10% à 15% de commission par vente)
  ledgerUrl: 'https://shop.ledger.com',
  trezorUrl: 'https://trezor.io',

  // 3. Hébergement & Revendeurs ASIC (Ex: MillionMiner, CoinMiningCentral, Compass Mining, etc.)
  paraguayHostingUrl: 'https://www.asicminervalue.com/hosting',
  defaultAsicResellerUrl: '', // Si rempli, remplace les liens génériques asicminervalue par ton lien affilié revendeur

  // 4. Accessoires récupération de chaleur (Amazon)
  wattmeterUrl: 'https://www.amazon.fr/s?k=prise+connectee+wattmetre+16a',
  insulatedDuctUrl: 'https://www.amazon.fr/s?k=gaine+ventilation+isolee+150mm',
  extractorFanUrl: 'https://www.amazon.fr/s?k=extracteur+air+silencieux+150mm',
};

export function formatAffiliateUrl(url: string): string {
  // Si c'est un lien générique asicminervalue et que tu as configuré un revendeur affilié global
  if (
    AFFILIATE_CONFIG.defaultAsicResellerUrl &&
    url.includes('asicminervalue.com/miners')
  ) {
    return AFFILIATE_CONFIG.defaultAsicResellerUrl;
  }

  if (!AFFILIATE_CONFIG.amazonTag) return url;
  if (url.includes('amazon.')) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}tag=${AFFILIATE_CONFIG.amazonTag}`;
  }
  return url;
}
