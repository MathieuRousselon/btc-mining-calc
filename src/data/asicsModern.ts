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

/**
 * Générations SHA-256 listées dans l'audit du 26/12/2026.
 * Aucun prix ni spec non vérifié n'est présenté comme officiel :
 * remplis les valeurs vérifiées depuis les fiches fabricants avant de publier.
 */
export const MODERN_ASICS_SHA256: ModernAsicItem[] = [
  {
    id: 'antminer-s23',
    name: 'Antminer S23',
    manufacturer: 'Bitmain',
    category: 'industrial',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://www.bitmain.com',
    notes: 'Génération récente haute efficacité — renseigner variante exacte (Air/Hydro/Immersion), TH/s, W et prix revendeur à jour.',
  },
  {
    id: 'antminer-s21-plus',
    name: 'Antminer S21+',
    manufacturer: 'Bitmain',
    category: 'industrial',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://www.bitmain.com',
    notes: 'Renseigner TH/s, consommation W et prix spot actuel (plus bas que l’ancien prix figé de la v5).',
  },
  {
    id: 'antminer-s21-xp',
    name: 'Antminer S21 XP',
    manufacturer: 'Bitmain',
    category: 'industrial',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://www.bitmain.com',
    notes: 'L’audit a signalé un ancien prix figé à $6 200 trop élevé : mettre à jour avec le prix marché vérifié.',
  },
  {
    id: 'whatsminer-m70',
    name: 'WhatsMiner M70 (série)',
    manufacturer: 'MicroBT',
    category: 'industrial',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://www.whatsminer.com',
    notes: 'Alternative Bitmain robuste — renseigner le modèle exact de la série M70 et son rendement J/TH.',
  },
  {
    id: 'avalon-a16',
    name: 'Avalon A16 (série)',
    manufacturer: 'Canaan',
    category: 'industrial',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://www.canaan.io',
    notes: 'Vérifier les specs exactes Air / Hydro et la disponibilité EU avant publication.',
  },
  {
    id: 'avalon-nano-3s',
    name: 'Avalon Nano 3S',
    manufacturer: 'Canaan',
    category: 'home_quiet',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://www.canaan.io',
    notes: 'Mini-chauffage / home miner silencieux — idéal pour le mode France HC / surplus solaire ou la loterie Solo.',
  },
  {
    id: 'nerdqaxe-pp',
    name: 'NerdQaxe++',
    manufacturer: 'Open-Source Hardware',
    category: 'home_solo',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://github.com/bitaxeorg',
    notes: 'Mineur open source multi-puces basse consommation très populaire pour le Solo mining pédagogique.',
  },
  {
    id: 'bitaxe-gamma',
    name: 'Bitaxe (open source)',
    manufacturer: 'Open-Source Hardware',
    category: 'home_solo',
    algorithm: 'SHA-256',
    hashrateTH: null,
    powerWatts: null,
    noiseDb: null,
    estimatedPriceUSD: null,
    verifiedAt: null,
    officialUrl: 'https://bitaxe.org',
    notes: 'Parfait pour tester ton propre serveur Stratum Solo sur testnet ou mainnet en projet BUT2.',
  },
];
