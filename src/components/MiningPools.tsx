import { SITE_CONFIG } from '@/config/brand';
import { activePools } from '@/lib/poolRegistry';

export default async function MiningPools(){
  const pools=await activePools();
  return <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
    <h2 className="text-xl font-bold">Miner avec {SITE_CONFIG.name}</h2>
    <p>Seuls les réseaux qui versent la récompense directement aux adresses des mineurs sont admissibles. Aucun dépôt, aucun solde détenu par {SITE_CONFIG.name}. Les services tiers du comparateur fonctionnent indépendamment.</p>
    {!pools.length && <p role="status">Aucune adresse de minage confirmée actuellement. Les services du comparateur sont indépendants.</p>}
    {pools.map(p=><article key={p.endpoint} className="border-t pt-3 break-words">
      <h3 className="font-bold">{p.symbol} · {p.algorithm} · {p.mode.toUpperCase()} · {p.fee} %</h3>
      <code className="break-all">{p.endpoint}</code>
      <p>Identifiant · votre adresse publique sur le réseau choisi</p><p>{p.terms}</p>
      <small>Dernier contrôle · {new Date(p.checkedAt).toISOString()}</small>
    </article>)}
  </section>;
}
