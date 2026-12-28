import { LiveMarketSnapshot } from '@/lib/liveMarket';

interface Props {
  market: LiveMarketSnapshot;
}

export default function OutdatedDataBanner({ market }: Props) {
  const formattedDate = new Date(market.updatedAt).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Paris',
  });

  return <p className="text-sm" role="status">
    {market.isLive?'Relevé réseau':market.btcPriceUSD?'Cours en cache ou réseau incomplet':'Cours indisponible'} · {formattedDate} (Paris)
    {!market.isLive&&<> · {market.warnings.join(' ')} Vérifiez les valeurs avant de simuler.</>}
  </p>;
}
