import countriesRaw from '@/data/countries.json';
import { CountryData } from '@/types/mining';

export interface CountryEnrichment {
  rankIndustrial: number;
  rankResidential: number;
  totalCountries: number;
  worldAvgResidentialUSD: number;
  worldAvgIndustrialUSD: number;
  deltaResidentialPct: number;
  deltaIndustrialPct: number;
  similarTariffCountries: CountryData[];
  faqItems: Array<{ question: string; answer: string }>;
}

export interface CountryCustomOverride {
  utilityName?: string;
  regulationNote?: string;
  sourceLabel?: string;
  sourceUrl?: string;
}

/**
 * Compléments éditoriaux vérifiés à la main (évite de publier des infos juridiques fictives sur 175 pays).
 */
export const COUNTRY_CUSTOM_OVERRIDES: Record<string, CountryCustomOverride> = {
  FR: {
    utilityName: 'EDF (Tarif Bleu réglementé) & fournisseurs alternatifs',
    regulationNote:
      'En France, les particuliers peuvent choisir entre Base, Heures Pleines / Heures Creuses ou Tempo. L’électricité est fortement fiscalisée par rapport aux hubs hydroélectriques, ce qui oriente le minage domestique vers les heures creuses, le surplus solaire ou la récupération de chaleur.',
    sourceLabel: 'EDF Particuliers — Tarif Bleu TTC',
    sourceUrl:
      'https://particulier.edf.fr/fr/accueil/electricite-gaz/offres-electricite/tarif-bleu.html',
  },
  PY: {
    utilityName: 'ANDE (tarifs résidentiels vs contrats industriels/hosting)',
    regulationNote:
      'Ne pas confondre le tarif résidentiel local avec le prix tout-compris facturé par un hébergeur privé (rack, refroidissement, maintenance et marge commerciale). Toujours vérifier la réglementation énergétique en vigueur avant un contrat.',
    sourceLabel: 'Guide hosting / tarifs contractuels',
    sourceUrl: 'https://www.globalpetrolprices.com/electricity_prices/',
  },
};

const ALL_COUNTRIES = countriesRaw as CountryData[];

export function getCountryEnrichment(countryCode: string): CountryEnrichment | null {
  const code = countryCode.toUpperCase();
  const target = ALL_COUNTRIES.find((c) => c.code.toUpperCase() === code);
  if (!target) return null;

  const sortedRes = [...ALL_COUNTRIES].sort(
    (a, b) => a.residentialKwhUSD - b.residentialKwhUSD
  );
  const sortedInd = [...ALL_COUNTRIES].sort(
    (a, b) => a.industrialKwhUSD - b.industrialKwhUSD
  );

  const rankResidential =
    sortedRes.findIndex((c) => c.code.toUpperCase() === code) + 1;
  const rankIndustrial =
    sortedInd.findIndex((c) => c.code.toUpperCase() === code) + 1;

  const worldAvgResidentialUSD =
    ALL_COUNTRIES.reduce((acc, c) => acc + c.residentialKwhUSD, 0) /
    Math.max(1, ALL_COUNTRIES.length);
  const worldAvgIndustrialUSD =
    ALL_COUNTRIES.reduce((acc, c) => acc + c.industrialKwhUSD, 0) /
    Math.max(1, ALL_COUNTRIES.length);

  const deltaResidentialPct =
    ((target.residentialKwhUSD - worldAvgResidentialUSD) / worldAvgResidentialUSD) * 100;
  const deltaIndustrialPct =
    ((target.industrialKwhUSD - worldAvgIndustrialUSD) / worldAvgIndustrialUSD) * 100;

  // 5 pays au tarif industriel le plus proche (maillage interne SEO utile)
  const similarTariffCountries = ALL_COUNTRIES.filter(
    (c) => c.code.toUpperCase() !== code
  )
    .sort(
      (a, b) =>
        Math.abs(a.industrialKwhUSD - target.industrialKwhUSD) -
        Math.abs(b.industrialKwhUSD - target.industrialKwhUSD)
    )
    .slice(0, 5);

  const rawStatus = String(target.legalStatus || '').toLowerCase();
  const statusText =
    rawStatus === 'legal'
      ? 'autorisé / toléré (vérifier la fiscalité locale)'
      : rawStatus === 'restricted'
        ? 'encadré ou soumis à restrictions'
        : rawStatus === 'banned'
          ? 'interdit ou fortement restreint'
          : 'à vérifier localement';

  const override = COUNTRY_CUSTOM_OVERRIDES[code];

  const faqItems: Array<{ question: string; answer: string }> = [
    {
      question: `Quel est le prix indicatif du kWh pour miner en ${target.name} ?`,
      answer: `Le jeu de données indique environ $${target.residentialKwhUSD.toFixed(3)}/kWh en tarif résidentiel et $${target.industrialKwhUSD.toFixed(3)}/kWh en tarif industriel. Ces valeurs sont indicatives : vérifie toujours ta facture locale ou ton contrat hosting.`,
    },
    {
      question: `Comment se classe ${target.name} par rapport aux ${ALL_COUNTRIES.length} pays suivis ?`,
      answer: `${target.name} se classe ${rankIndustrial}e / ${ALL_COUNTRIES.length} sur le tarif industriel (${deltaIndustrialPct >= 0 ? '+' : ''}${deltaIndustrialPct.toFixed(0)} % vs moyenne mondiale) et ${rankResidential}e / ${ALL_COUNTRIES.length} sur le tarif résidentiel.`,
    },
    {
      question: `Le minage crypto est-il légal en ${target.name} ?`,
      answer: `Statut indicatif enregistré : ${statusText}. ${override?.regulationNote || 'Ce résumé n’est pas un avis juridique ; consulte un professionnel local avant d’investir.'}`,
    },
  ];

  return {
    rankIndustrial,
    rankResidential,
    totalCountries: ALL_COUNTRIES.length,
    worldAvgResidentialUSD,
    worldAvgIndustrialUSD,
    deltaResidentialPct,
    deltaIndustrialPct,
    similarTariffCountries,
    faqItems,
  };
}
