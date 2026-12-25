export interface HostingListing {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  tariffCategory: 'hosting_contract' | 'industrial_grid';
  rateLabel: string;
  note: string;
  url: string;
  verifiedAt: string | null;
}

/**
 * Sépare explicitement les tarifs "Hosting contractuel" (clé en main : élec + rack + maintenance)
 * des tarifs "Résidentiel" affichés dans countries.json (corrige la confusion Paraguay $0.042 vs $0.055).
 */
export const HOSTING_LISTINGS: HostingListing[] = [
  {
    id: 'paraguay-hosting-note',
    name: 'Hébergement hydroélectrique Paraguay (exemple indicatif)',
    countryCode: 'PY',
    countryName: 'Paraguay',
    tariffCategory: 'hosting_contract',
    rateLabel: 'Selon contrat (ne pas confondre avec le tarif résidentiel)',
    note: 'Les offres de colocation/hosting incluent souvent le rack, le refroidissement et la marge hébergeur : compare toujours le prix tout-compris ($/kWh all-in) et la durée minimale d’engagement.',
    url: 'https://www.asicminervalue.com/hosting',
    verifiedAt: null,
  },
  {
    id: 'directory-global',
    name: 'Annuaire comparatif d’hébergeurs mondiaux',
    countryCode: 'GLOBAL',
    countryName: 'International',
    tariffCategory: 'hosting_contract',
    rateLabel: 'Devis sur demande',
    note: 'Avant d’envoyer une machine à l’étranger : vérifie les contrats juridiques, l’assurance matériel, le SLA uptime et la fiscalité locale.',
    url: 'https://www.asicminervalue.com/hosting',
    verifiedAt: null,
  },
];
