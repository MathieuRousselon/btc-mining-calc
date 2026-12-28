import Link from 'next/link';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import machines from '@/data/asics.json';
import countries from '@/data/countries.json';
import type { AsicMiner,CountryData } from '@/types/mining';
import MiningCalculator from './MiningCalculator';

export async function Simulator({view='home'}:{view?:'home'|'map'|'advanced'}){
  const network=await getBitcoinNetworkData();
  if (!network) return <section className="wrap page"><h2>Réseau indisponible</h2>
    <p role="status">Les calculs sont suspendus faute de données Bitcoin vérifiables.</p>
    <Link href="/outils">Saisir vos hypothèses manuellement</Link> · <Link href="/materiel">Voir le matériel</Link></section>;
  return <MiningCalculator view={view} network={network} countries={countries as CountryData[]} asics={machines as AsicMiner[]} />;
}
