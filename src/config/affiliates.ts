export const AFFILIATE_CONFIG = {
  // Tu rempliras ces champs plus tard quand tu ouvriras tes comptes partenaires
  ledgerUrl: 'https://shop.ledger.com',
  trezorUrl: 'https://trezor.io',
  paraguayHostingUrl: 'https://www.asicminervalue.com/hosting',
  amazonTag: '', // Ex: 'tonpseudo-21'

  // Accessoires pour la récupération de chaleur
  wattmeterUrl: 'https://www.amazon.fr/s?k=prise+connectee+wattmetre+16a',
  insulatedDuctUrl: 'https://www.amazon.fr/s?k=gaine+ventilation+isolee+150mm',
  extractorFanUrl: 'https://www.amazon.fr/s?k=extracteur+air+silencieux+150mm',
};

export function formatAffiliateUrl(url: string): string {
  if (!AFFILIATE_CONFIG.amazonTag) return url;
  if (url.includes('amazon.')) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}tag=${AFFILIATE_CONFIG.amazonTag}`;
  }
  return url;
}