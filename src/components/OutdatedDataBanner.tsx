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

  if (market.isLive) {
    return (
      <div className="inline-flex flex-wrap items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-semibold text-emerald-200">
        <span className="w-2 h-2 rounded-full bg-emerald-400" />
        <span>
          Données live ({market.source}) — MAJ {formattedDate} (Europe/Paris)
        </span>
        {market.btcPriceEUR !== null && (
          <span className="font-mono text-white">
            BTC {Math.round(market.btcPriceEUR).toLocaleString('fr-FR')} €
          </span>
        )}
        {market.difficultyChangePercent !== null && (
          <span className="font-mono">
            Ajust. {market.difficultyChangePercent >= 0 ? '+' : ''}
            {market.difficultyChangePercent.toFixed(2)} %
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-4 py-2.5 text-xs text-rose-100 space-y-1">
      <div className="font-bold">
        {market.btcPriceUSD ? 'Cours en cache ou réseau incomplet' : 'Cours indisponible'}
      </div>
      <p className="text-rose-200/90">
        {market.warnings.join(' ')} {market.btcPriceUSD ? 'Cours du' : 'Dernier essai le'} {formattedDate}. Saisis les paramètres manuellement ci-dessous ou réessaie dans quelques minutes.
      </p>
    </div>
  );
}
