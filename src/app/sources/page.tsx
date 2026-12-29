import {poolsEnabled} from '@/config/features';
import {Money} from '@/components/Preferences';
import countries from '@/data/countries.json';
import { ENERGY_SOURCE_REFERENCES } from '@/config/energySources';

export const metadata = { title: 'Sources et tarifs électriques par pays', alternates: { canonical: '/sources' } };

export default function Sources() {
  return <main className="wrap page stack">
    <h1 className="text-3xl font-bold">Sources et tarifs électriques</h1>
    <p>Inventaire du 26 décembre 2026 · {countries.length} pays. Les dates de relevé et les sources individuelles
      ne sont pas systématiquement documentées. Les références suivantes permettent de vérifier les estimations.</p>
    {ENERGY_SOURCE_REFERENCES.map(s => <p key={s.scope}><a className="underline" href={s.url}>{s.label}</a> — {s.note}</p>)}
    <h2 id="budgets">Prix et budgets du matériel</h2>
    <p>Chaque fiche du <a href="/materiel" className="underline">catalogue</a> indique la source et la date du relevé. Les frais séparés ne sont pas inclus. Les prix de départ dépendent des options. Modifiez le budget du simulateur selon votre devis.</p>
    <p>Les configurations assemblées sont des estimations. MoneroMachines chiffre une configuration Ryzen 9 7950X comparable. Pour les deux simulations RTX 4070, le guide Boby Mining estime le montage complet à 4 500 euros. Conversion initiale en dollars selon les <a className="underline" href="https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/2026/12/20261224.pdf">taux BCE du 24 décembre 2026</a> (1,0695 dollar par euro). La conversion d’affichage peut ensuite évoluer.</p>
    <p id="puissances">Les estimations du 29 décembre 2026 reposent sur le profil Ryzen 9 7950X de <a className="underline" href="https://moneromachines.com/builds">MoneroMachines</a> et les relevés par carte de <a className="underline" href="https://hashrate.no/gpus/4070/">Hashrate.no</a>. Pour six RTX 4070, les valeurs par carte sont multipliées par six (33,06 MH/s et 169 W sur RVN, 120,3 MH/s et 72 W sur ERG). Le reste du PC et les pertes d’alimentation augmentent la consommation réelle.</p>
    <p id="photo">Photographie <a className="underline" href="https://commons.wikimedia.org/wiki/File:2023_Gigabyte_GeForce_RTX_4070_Aero_OC_12GB_(2).jpg">2023 Gigabyte GeForce RTX 4070 Aero OC 12GB (2)</a> de Jacek Halicki, Wikimedia Commons, sous licence <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Original conservé, affichage redimensionné et optimisé.</p>
    {poolsEnabled&&<p>Conditions consultées le 26 décembre 2026 · <a className="underline" href="https://academy.braiins.com/braiins-pool/connection-security">Braiins Stratum V2</a>, <a className="underline" href="https://braiins.com/pool">Lightning</a>, <a className="underline" href="https://solo.ckpool.org/">CKPool Solo</a> et <a className="underline" href="https://support.viabtc.com/hc/en-us/articles/16155896619151-Announcement-on-the-Discontinuation-of-SOLO-Payment-Method-for-All-Coins">fin du solo ViaBTC</a>. Les champs inconnus sont exclus des filtres positifs.</p>}
    <div className="scroll" tabIndex={0}><table className="w-full text-left text-sm"><caption>Tarifs indicatifs par kWh</caption>
      <thead><tr><th>Pays</th><th>Résidentiel</th><th>Industriel</th><th>Contexte disponible</th></tr></thead>
      <tbody>{countries.map(c => <tr key={c.code} className="border-t"><th><a href={'/pays/'+c.code.toLowerCase()}>{c.name}</a></th>
        <td><Money usd={c.residentialKwhUSD} digits={4}/></td><td><Money usd={c.industrialKwhUSD} digits={4}/></td><td>{c.notes}</td></tr>)}</tbody>
    </table></div>
  </main>;
}
