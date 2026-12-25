export type FranceTariffMode = 'base' | 'hphc' | 'tempo' | 'solar_hybrid';

export interface FranceTariffPreset {
  id: FranceTariffMode;
  name: string;
  shortDesc: string;
  defaultPrimaryEurKwh: number | null;
  defaultOffPeakEurKwh: number | null;
  defaultPeakHoursPerDay: number;
  note: string;
}

/**
 * Valeurs Base & Heures Creuses issues de l'audit du 26/12/2026.
 * Les tarifs HP et Tempo (Bleu / Blanc / Rouge) ne sont PAS pré-remplis en dur :
 * l'utilisateur saisit les centimes exacts de son contrat EDF / grille officielle TTC.
 */
export const FRANCE_AUDIT_DATE = '26 décembre 2026';

export const FRANCE_EDF_BASE_EUR_KWH = 0.2001;
export const FRANCE_EDF_HC_EUR_KWH = 0.1589;

export const FRANCE_TARIFF_PRESETS: FranceTariffPreset[] = [
  {
    id: 'base',
    name: 'Tarif Bleu — Base',
    shortDesc: 'Prix unique 24h/24 (référence audit : 0,2001 €/kWh TTC).',
    defaultPrimaryEurKwh: FRANCE_EDF_BASE_EUR_KWH,
    defaultOffPeakEurKwh: null,
    defaultPeakHoursPerDay: 24,
    note: 'À vérifier sur la grille officielle EDF TTC avant décision d’achat.',
  },
  {
    id: 'hphc',
    name: 'Heures Pleines / Heures Creuses',
    shortDesc: 'Minage 24h/24 ou coupé pendant les HP (référence HC audit : 0,1589 €/kWh TTC).',
    defaultPrimaryEurKwh: FRANCE_EDF_BASE_EUR_KWH,
    defaultOffPeakEurKwh: FRANCE_EDF_HC_EUR_KWH,
    defaultPeakHoursPerDay: 16,
    note: 'Renseigne ton prix HP exact (contrat fournisseur) et le nombre d’heures HC programmées.',
  },
  {
    id: 'tempo',
    name: 'Option Tempo (Bleu / Blanc / Rouge)',
    shortDesc: 'Permet de couper le rig en Jours Rouges HP et calculer un tarif moyen pondéré.',
    defaultPrimaryEurKwh: null,
    defaultOffPeakEurKwh: FRANCE_EDF_HC_EUR_KWH,
    defaultPeakHoursPerDay: 16,
    note: 'Saisis les 6 tarifs exacts Bleu/Blanc/Rouge HP/HC depuis ta facture ou particulier.edf.fr.',
  },
  {
    id: 'solar_hybrid',
    name: 'Surplus solaire + Réseau',
    shortDesc: 'Simule X heures/jour alimentées en surplus solaire gratuit + reste en réseau (HC/Base).',
    defaultPrimaryEurKwh: FRANCE_EDF_HC_EUR_KWH,
    defaultOffPeakEurKwh: 0,
    defaultPeakHoursPerDay: 18,
    note: 'Pense à intégrer le coût d’opportunité de la revente surplus (EDF OA) si applicable.',
  },
];

export const TEMPO_DAYS_PER_YEAR = {
  blue: 300,
  white: 43,
  red: 22,
};
