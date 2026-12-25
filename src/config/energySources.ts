export interface EnergySourceReference {
  scope: string;
  label: string;
  url: string;
  note: string;
}

export const ENERGY_SOURCE_REFERENCES: EnergySourceReference[] = [
  {
    scope: 'France (EDF Tarif Bleu)',
    label: 'Tarifs réglementés de vente TTC — EDF Particuliers',
    url: 'https://particulier.edf.fr/fr/accueil/electricite-gaz/offres-electricite/tarif-bleu.html',
    note: 'Vérifier systématiquement la dernière grille officielle Base / HP-HC / Tempo après chaque révision tarifaire.',
  },
  {
    scope: 'France (Régulation)',
    label: 'Commission de régulation de l’énergie (CRE)',
    url: 'https://www.cre.fr',
    note: 'Référence institutionnelle pour l’évolution du TRVE en France.',
  },
  {
    scope: 'Monde (175 pays)',
    label: 'GlobalPetrolPrices / Eurostat / régulateurs nationaux',
    url: 'https://www.globalpetrolprices.com/electricity_prices/',
    note: 'Les tarifs nationaux affichés sont des moyennes indicatives : distinguer impérativement le tarif résidentiel du tarif industriel ou hosting contractuel.',
  },
  {
    scope: 'Réseau Bitcoin',
    label: 'Mempool.space Public REST API',
    url: 'https://mempool.space/api',
    note: 'Cours spot USD/EUR, hauteur de bloc, ajustement de difficulté et frais recommandés.',
  },
];

export const FINANCIAL_DISCLAIMER =
  'Avertissement : les simulations présentées sur ce site sont fournies à titre purement informatif et pédagogique. Elles ne constituent ni un conseil en investissement ni une recommandation financière, fiscale ou juridique. Les prix du matériel, de l’électricité et du bitcoin évoluent en permanence.';
