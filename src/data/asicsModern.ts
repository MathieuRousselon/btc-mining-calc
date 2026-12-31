import machines from './asics.json';

export type AsicCategory = 'home_solo' | 'home_quiet' | 'industrial';

export interface ModernAsicItem {
  id: string;
  name: string;
  manufacturer: string;
  category: AsicCategory;
  algorithm: 'SHA-256';
  /** null tant que la fiche fabricant n'a pas été vérifiée manuellement */
  hashrateTH: number | null;
  powerWatts: number | null;
  noiseDb: number | null;
  estimatedPriceUSD: number | null;
  verifiedAt: string | null;
  officialUrl: string;
  notes: string;
}

export const MODERN_ASICS_SHA256: ModernAsicItem[] = machines
  .filter(a => a.coin === 'BTC')
  .map(a => ({
    id: a.id, name: a.name, manufacturer: a.manufacturer,
    category: a.powerWatts > 1000 ? 'industrial' : a.powerWatts > 100 ? 'home_quiet' : 'home_solo',
    algorithm: 'SHA-256', hashrateTH: a.hashrate, powerWatts: a.powerWatts,
    noiseDb: a.noiseDb ?? null, estimatedPriceUSD: a.priceUSD, verifiedAt: a.priceDate,
    officialUrl: a.priceSourceUrl,
    notes: [a.priceKind, a.priceSource, a.priceDate, a.priceNote].filter(Boolean).join(' · '),
  }));
