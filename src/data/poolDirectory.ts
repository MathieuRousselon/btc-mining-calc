export interface PoolDirectoryEntry {
  id: string;
  name: string;
  url: string;
  payoutModels: string[];
  stratumV2: boolean | 'partial';
  lightningPayouts: boolean | 'unknown';
  kycPolicy: 'required' | 'optional_or_none' | 'verify';
  soloAvailable: boolean;
  feeLabel: string;
  regionFocus: string;
  bestFor: string;
  verifiedAt: string | null; // null = afficher un rappel de vérification officielle
  notes: string;
}

/**
 * Comparateur neutre de pools existantes (remplace la promesse "Nos pools bientôt").
 * IMPORTANT : aucun pourcentage de frais ni seuil de paiement non vérifié n'est figé en dur.
 * Vérifie chaque fiche sur le site officiel avant de passer `verifiedAt` à une date réelle (ex. "2026-12-26").
 */
export const POOL_DIRECTORY: PoolDirectoryEntry[] = [
  {
    id: 'foundry',
    name: 'Foundry USA Pool',
    url: 'https://foundrydigital.com',
    payoutModels: ['FPPS'],
    stratumV2: false,
    lightningPayouts: false,
    kycPolicy: 'required',
    soloAvailable: false,
    feeLabel: 'À vérifier (grille institutionnelle)',
    regionFocus: 'Amérique du Nord / Global',
    bestFor: 'Fermes industrielles & gros hashrate',
    verifiedAt: null,
    notes: 'Acteur majeur du hashrate Bitcoin mondial ; orientation institutionnelle avec onboarding dédié.',
  },
  {
    id: 'antpool',
    name: 'AntPool',
    url: 'https://www.antpool.com',
    payoutModels: ['FPPS', 'PPLNS', 'SOLO'],
    stratumV2: false,
    lightningPayouts: 'unknown',
    kycPolicy: 'verify',
    soloAvailable: true,
    feeLabel: 'À vérifier sur le site officiel',
    regionFocus: 'Global (Asie / EU / US)',
    bestFor: 'Multi-algorithmes & utilisateurs Bitmain',
    verifiedAt: null,
    notes: 'Couvre BTC et plusieurs autres réseaux PoW ; vérifier les frais selon le schéma choisi.',
  },
  {
    id: 'viabtc',
    name: 'ViaBTC',
    url: 'https://www.viabtc.com',
    payoutModels: ['PPS+', 'PPLNS', 'SOLO'],
    stratumV2: false,
    lightningPayouts: 'unknown',
    kycPolicy: 'verify',
    soloAvailable: true,
    feeLabel: 'À vérifier sur le site officiel',
    regionFocus: 'Global',
    bestFor: 'Multi-coins & mineurs intermédiaires',
    verifiedAt: null,
    notes: 'Propose plusieurs modes de rémunération dont PPS+, PPLNS et SOLO sur différents algorithmes.',
  },
  {
    id: 'f2pool',
    name: 'F2Pool',
    url: 'https://www.f2pool.com',
    payoutModels: ['PPS+', 'PPLNS'],
    stratumV2: false,
    lightningPayouts: 'unknown',
    kycPolicy: 'verify',
    soloAvailable: false,
    feeLabel: 'À vérifier sur le site officiel',
    regionFocus: 'Global',
    bestFor: 'Ancienneté & support multi-coins',
    verifiedAt: null,
    notes: 'Une des plus anciennes pools multi-algorithmes ; vérifier le seuil minimal et les frais courants.',
  },
  {
    id: 'braiins',
    name: 'Braiins Pool',
    url: 'https://braiins.com/pool',
    payoutModels: ['FPPS'],
    stratumV2: true,
    lightningPayouts: true,
    kycPolicy: 'verify',
    soloAvailable: false,
    feeLabel: 'À vérifier (0 % parfois lié à Braiins OS)',
    regionFocus: 'EU / US / Global',
    bestFor: 'Support Stratum V2 & petits mineurs Lightning',
    verifiedAt: null,
    notes: 'Pionnier du protocole Stratum V2 (chiffré) et des paiements Lightning à vérifier selon conditions actives.',
  },
  {
    id: 'ocean',
    name: 'OCEAN',
    url: 'https://ocean.xyz',
    payoutModels: ['TIDES'],
    stratumV2: 'partial',
    lightningPayouts: true,
    kycPolicy: 'optional_or_none',
    soloAvailable: false,
    feeLabel: 'À vérifier sur ocean.xyz',
    regionFocus: 'Global',
    bestFor: 'Décentralisation & modèles de blocs transparents',
    verifiedAt: null,
    notes: 'Conçu pour limiter la garde des fonds (paiements directs coinbase / BOLT12 à vérifier).',
  },
  {
    id: 'ckpool-solo',
    name: 'CKPool (Solo)',
    url: 'https://solo.ckpool.org',
    payoutModels: ['SOLO'],
    stratumV2: false,
    lightningPayouts: false,
    kycPolicy: 'optional_or_none',
    soloAvailable: true,
    feeLabel: 'À vérifier sur solo.ckpool.org',
    regionFocus: 'Global / EU',
    bestFor: 'Loterie Solo Bitaxe / NerdQaxe++ sans compte',
    verifiedAt: null,
    notes: 'Aucune inscription requise : la récompense part directement vers ton adresse BTC en cas de bloc trouvé.',
  },
];
