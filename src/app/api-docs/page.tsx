import { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/brand';

export const metadata: Metadata = {
  alternates: { canonical: '/api-docs' },
  title: 'Documentation API REST (/api/v1/rates)',
  description:
    'Endpoint public en lecture seule exposant les données réseau Bitcoin en direct et les références tarifaires France utilisées par le simulateur.',
};

export default function ApiDocsPage() {
  const endpoint = `${SITE_CONFIG.url}/api/v1/rates`;

  return (
    <main className="py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6 bg-white rounded-3xl border border-slate-200 p-8 sm:p-10">
        <header className="space-y-2 border-b border-slate-100 pb-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
            API REST publique (Lecture seule)
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900">
            GET /api/v1/rates
          </h1>
          <p className="text-xs text-slate-600">
            Renvoie les métriques réseau live (avec cache serveur 2 min et indicateur <code className="font-mono">isLive</code> explicite — jamais de valeur périmée cachée) ainsi que les références tarifaires France.
          </p>
        </header>

        <section className="space-y-2 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900">Exemple cURL</h2>
          <pre className="rounded-xl bg-slate-950 text-emerald-300 p-4 overflow-x-auto font-mono">
            {`curl -s "${endpoint}"`}
          </pre>
        </section>

        <section className="space-y-2 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900">Paramètre optionnel</h2>
          <p className="text-slate-700">
            Ajoute <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">?country=fr</code> pour inclure le tarif enregistré dans <code className="font-mono">countries.json</code> pour un code pays ISO-2.
          </p>
          <pre className="rounded-xl bg-slate-950 text-amber-200 p-4 overflow-x-auto font-mono">
            {`curl -s "${endpoint}?country=fr"`}
          </pre>
        </section>

        <section className="space-y-2 text-xs">
          <h2 className="text-sm font-extrabold text-slate-900">Structure JSON</h2>
          <pre className="rounded-xl bg-slate-950 text-slate-200 p-4 overflow-x-auto font-mono">
{`{
  "apiVersion": "v1",
  "market": {
    "isLive": true,
    "status": "live",
    "btcPriceUSD": 0,
    "btcPriceEUR": 0,
    "difficulty": 0,
    "blockRewardBTC": 3.125,
    "difficultyChangePercent": 0,
    "updatedAt": "ISO-8601",
    "source": "mempool.space",
    "warnings": []
  },
  "franceTariffReference": {
    "auditDate": "26 décembre 2026",
    "baseEurKwh": 0.2001,
    "hcEurKwh": 0.1589
  },
  "country": { "code": "FR", "...": "..." }
}`}
          </pre>
        </section>
      </div>
    </main>
  );
}
