'use client';
import {useMoney} from './Preferences';
import { LiveMarketSnapshot } from '@/lib/liveMarket';

interface Props {
  market: LiveMarketSnapshot;
}

export default function OutdatedDataBanner({ market }: Props) {
  const {network,now,offline}=useMoney();
  const recent=network?!offline&&network.liveStatus.BTC&&now-network.quoteTimes.BTC!<300000:
    market.isLive&&!offline&&now-Date.parse(market.updatedAt)<300000;
  const formattedDate = new Date(network?.quoteTimes.BTC??market.updatedAt).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  });

  return <p className="text-sm" role="status">
    {network?.btcSource??market.source} · {recent?'Relevé réseau':network||market.btcPriceUSD?'Cours en cache ou réseau incomplet':'Cours indisponible'} · {formattedDate} (Paris)
    {!recent&&<> · {!network&&market.warnings.join(' ')} Vérifiez les valeurs avant de simuler.</>}
  </p>;
}
