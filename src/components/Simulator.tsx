import { getBitcoinNetworkData } from '@/lib/btcApi';
import machines from '@/data/asics.json';
import countries from '@/data/countries.json';
import type { AsicMiner,CountryData } from '@/types/mining';
import MiningCalculator from './MiningCalculator';

export async function Simulator({view='home'}:{view?:'home'|'map'|'advanced'}){
  const network=await getBitcoinNetworkData();
  return <MiningCalculator view={view} network={network} countries={countries as CountryData[]} asics={machines as AsicMiner[]} />;
}
