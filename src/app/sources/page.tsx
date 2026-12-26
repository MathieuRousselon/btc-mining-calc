import countries from '@/data/countries.json';
import { ENERGY_SOURCE_REFERENCES } from '@/config/energySources';

export const metadata = { title: 'Sources et tarifs électriques par pays', alternates: { canonical: '/sources' } };

export default function Sources() {
  return <main className="max-w-4xl mx-auto p-6 space-y-5">
    <h1 className="text-3xl font-bold">Sources et tarifs électriques</h1>
    <p>Inventaire du 26 décembre 2026 · {countries.length} pays. Les dates de relevé et les sources individuelles
      ne sont pas systématiquement documentées. Les références suivantes permettent de vérifier les estimations.</p>
    {ENERGY_SOURCE_REFERENCES.map(s => <p key={s.scope}><a className="underline" href={s.url}>{s.label}</a> — {s.note}</p>)}
    <p>Matériel · <a className="underline" href="https://www.asicminervalue.com/">ASIC Miner Value</a> et
      <a className="underline" href="https://www.solosatoshi.com/product/nerdqaxe-plus-plus/"> Solo Satoshi</a>.
      Prix indicatifs hors livraison. Les budgets sans offre confirmée sont des hypothèses modifiables.</p>
    <p>Conditions consultées le 26 décembre 2026 · <a className="underline" href="https://academy.braiins.com/braiins-pool/connection-security">Braiins Stratum V2</a>, <a className="underline" href="https://braiins.com/pool">Lightning</a>, <a className="underline" href="https://solo.ckpool.org/">CKPool Solo</a> et <a className="underline" href="https://support.viabtc.com/hc/en-us/articles/16155896619151-Announcement-on-the-Discontinuation-of-SOLO-Payment-Method-for-All-Coins">fin du solo ViaBTC</a>. Les champs inconnus sont exclus des filtres positifs.</p>
    <table className="w-full text-left text-sm"><caption>Tarifs indicatifs en USD/kWh</caption>
      <thead><tr><th>Pays</th><th>Résidentiel</th><th>Industriel</th><th>Contexte disponible</th></tr></thead>
      <tbody>{countries.map(c => <tr key={c.code} className="border-t"><th>{c.name}</th>
        <td>{c.residentialKwhUSD}</td><td>{c.industrialKwhUSD}</td><td>{c.notes}</td></tr>)}</tbody>
    </table>
  </main>;
}
