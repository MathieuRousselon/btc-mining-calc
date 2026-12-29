import {Money} from '@/components/Preferences';
import Link from 'next/link';
import {
  COUNTRY_CUSTOM_OVERRIDES,
  getCountryEnrichment,
} from '@/data/countryMetaHelpers';
import { buildFaqJsonLd } from '@/lib/seoSchemas';
import { ENERGY_SOURCE_REFERENCES } from '@/config/energySources';

interface Props {
  countryCode: string;
  countryName: string;
}

/**
 * Composant SSR/SSG à insérer dans src/app/pays/[code]/page.tsx
 * Rend chaque fiche pays réellement unique (classement mondial, contexte local, FAQ dynamique,
 * JSON-LD FAQPage et maillage interne vers 5 pays au tarif proche).
 */
export default function CountrySeoSection({ countryCode, countryName }: Props) {
  const enrichment = getCountryEnrichment(countryCode);
  if (!enrichment) return null;

  const override = COUNTRY_CUSTOM_OVERRIDES[countryCode.toUpperCase()];
  const faqSchema = buildFaqJsonLd(enrichment.faqItems);

  return (
    <section className="space-y-8 mt-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c') }}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">
            Rang tarif industriel
          </div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 mt-1">
            {enrichment.rankIndustrial}e / {enrichment.totalCountries}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {enrichment.deltaIndustrialPct >= 0 ? '+' : ''}
            {enrichment.deltaIndustrialPct.toFixed(0)} % vs moyenne mondiale
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">
            Rang tarif résidentiel
          </div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 mt-1">
            {enrichment.rankResidential}e / {enrichment.totalCountries}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {enrichment.deltaResidentialPct >= 0 ? '+' : ''}
            {enrichment.deltaResidentialPct.toFixed(0)} % vs moyenne mondiale
          </div>
        </div>

        <div className="sm:col-span-2 rounded-2xl bg-slate-900 text-white p-5 text-left space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Contexte énergie &amp; régulation — {countryName}
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            <strong>Fournisseur / grille :</strong>{' '}
            {override?.utilityName ||
              'Varie selon le distributeur local et le contrat (résidentiel vs industriel/hosting).'}
          </p>
          <p className="text-xs text-slate-300 leading-relaxed">
            {override?.regulationNote ||
              'Vérifie systématiquement la fiscalité locale et la distinction entre électricité domestique et hébergement professionnel.'}
          </p>
          <a
            href={override?.sourceUrl || ENERGY_SOURCE_REFERENCES[2].url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[11px] font-semibold text-amber-300 underline pt-1"
          >
            Source : {override?.sourceLabel || ENERGY_SOURCE_REFERENCES[2].label}
          </a>
        </div>
      </div>

      {/* FAQ dynamique */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900">
          Questions fréquentes sur le minage en {countryName}
        </h2>
        <div className="space-y-3">
          {enrichment.faqItems.map((item) => (
            <div key={item.question} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
              <h3 className="text-sm font-bold text-slate-900">{item.question}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Maillage interne : 5 pays au tarif proche */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
          5 pays aux tarifs industriels proches
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          {enrichment.similarTariffCountries.map((other) => (
            <Link
              key={other.code}
              href={`/pays/${other.code.toLowerCase()}`}
              className="rounded-xl bg-white border border-slate-200 hover:border-slate-900 p-3 transition"
            >
              <div className="font-bold text-slate-900 truncate">{other.name}</div>
              <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                Ind. <Money usd={other.industrialKwhUSD} digits={4}/>/kWh
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
