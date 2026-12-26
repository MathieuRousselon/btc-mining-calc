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
    noiseDb: a.noiseDb ?? null, estimatedPriceUSD: a.priceUSD, verifiedAt: ['bitaxe-gamma','antminer-s21','antminer-s21-xp','antminer-s23','avalon-a16','avalon-nano-3s'].includes(a.id) ? '2026-12-26' : null,
    officialUrl: a.affiliateUrl,
    notes: ['bitaxe-gamma','antminer-s21','antminer-s23','antminer-s21-xp','avalon-a16','avalon-nano-3s'].includes(a.id)
      ? 'Prix indicatif ASIC Miner Value, 26 décembre 2026. Vérifier la variante et le vendeur.'
      : 'Budget de simulation sans offre confirmée. Bruit indicatif selon ventilation.',
  }));
