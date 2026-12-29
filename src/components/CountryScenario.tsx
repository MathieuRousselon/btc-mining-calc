'use client';
import {Money,useMoney} from '@/components/Preferences';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import machines from '@/data/asics.json';
import { calculateMiningProfitability } from '@/lib/calculator';
import { validBudget } from '@/lib/miningMath';
import type { AsicMiner, CountryData, NetworkData } from '@/types/mining';

export default function CountryScenario({country,initial}:{country:CountryData;initial:NetworkData|null}) {
  const params = useSearchParams();
  const network=useMoney().network??initial;
  if (!network || !params.has('tariff')) return null;
  const industrial = params.get('tariff') === 'industrial';
  const kwh = params.has('kwh') ? Number(params.get('kwh')) : industrial ? country.industrialKwhUSD : country.residentialKwhUSD;
  const machine = (machines as AsicMiner[]).find(m=>m.id===params.get('asic'));
  const num = (key:string, fallback:number) => Number(params.get(key) ?? fallback);
  const qty = num('qty',1), fee = ['solo','zero'].includes(params.get('mode')??'')?0:num('fee',1.5), price = num('hw',machine?.priceUSD ?? 0);
  const hours = num('hours',24), months = num('months',0), rate = num('rate',0), eff = num('eff',0);
  if (!machine || !validBudget(price,fee,qty,kwh) || !(hours>=0.01 && hours<=24 && months>=0 && months<=12 &&
      rate>=0 && rate<=100 && eff>=0 && eff<=100)) return <p>Paramètres incomplets ou incorrects.</p>;
  const r = calculateMiningProfitability(machine,kwh,qty,network,{
    customHardwarePriceUSD:price, poolFeePercent:fee, isSoloMining:params.get('mode')==='solo',
    useHeatRecovery:params.get('heat')==='1', hoursPerDay:hours,
    heatCreditPerKwhUSD:months/12*rate*eff/100*network.btcPriceUSD/network.btcPriceEUR,
  });
  const back = new URLSearchParams(params.toString());
  back.set('country',country.code); back.set('kwh',String(kwh)); back.set('coin',machine.coin);
  return <section className="p-5 bg-amber-50 rounded-xl">
    <h2 className="font-bold">Votre scénario {industrial ? 'industriel' : 'résidentiel'} · <Money usd={kwh} digits={5}/>/kWh {kwh !== (industrial ? country.industrialKwhUSD : country.residentialKwhUSD) && '(personnalisé)'}</h2>
    <p>{qty} × {machine.name} · {hours.toFixed(2)} h/j · {fee} % · <Money usd={r.monthlyProfitUSD}/>/mois aux cours de cette fiche</p>
    <Link className="underline" href={'/?'+back.toString()+'#calcul'}>Reprendre cette simulation</Link>
  </section>;
}
