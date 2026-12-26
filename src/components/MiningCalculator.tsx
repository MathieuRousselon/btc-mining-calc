'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { AsicMiner, CoinId, CountryData, NetworkData, TariffType } from '@/types/mining';
import { COINS } from '@/data/coins';
import { calculateMiningProfitability } from '@/lib/calculator';
import { RESOURCES } from '@/config/resources';
import WorldMap from '@/components/WorldMap';
import FranceEnergySimulator from './FranceEnergySimulator';
import { validBudget, estimateDaysUntilHalving2028, classifyRoi, calculatePoolFeeSavingsUSD } from '@/lib/miningMath';

interface Props {
  asics: AsicMiner[];
  countries: CountryData[];
  network: NetworkData;
}

type PoolMode = 'standard' | 'zero' | 'solo';

function formatCompactExact(value: number, suffix = ''): string {
  if (!value || value <= 0) return '0';
  const units = [
    { threshold: 1e18, label: 'E' },
    { threshold: 1e15, label: 'P' },
    { threshold: 1e12, label: 'T' },
    { threshold: 1e9, label: 'G' },
    { threshold: 1e6, label: 'M' },
    { threshold: 1e3, label: 'K' },
  ];

  for (const unit of units) {
    if (value >= unit.threshold) {
      const scaled = value / unit.threshold;
      return `${scaled.toFixed(2).replace('.', ',')} ${unit.label}${suffix}`;
    }
  }
  return `${value.toFixed(2).replace('.', ',')} ${suffix}`.trim();
}

export default function MiningCalculator({ asics, countries, network }: Props) {
  const [selectedCoin, setSelectedCoin] = useState<CoinId>('BTC');
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('FR');
  const [countrySearch, setCountrySearch] = useState<string>('');
  const [showAllCountries, setShowAllCountries] = useState<boolean>(false);
  const [tariffType, setTariffType] = useState<TariffType>('residential');
  const [customKwhPrice, setCustomKwhPrice] = useState<number>(countries[0].residentialKwhUSD);
  const [quantity, setQuantity] = useState<number>(1);

  const availableAsics = useMemo(
    () => asics.filter((a) => a.coin === selectedCoin),
    [asics, selectedCoin]
  );

  const [selectedAsicId, setSelectedAsicId] = useState<string>(availableAsics[0].id);
  const [customHardwarePrice, setCustomHardwarePrice] = useState<number>(availableAsics[0].priceUSD);

  const [poolMode, setPoolMode] = useState<PoolMode>('standard');
  const [poolFeePercent, setPoolFeePercent] = useState<number>(1.5);
  const [useHeatRecovery, setUseHeatRecovery] = useState<boolean>(false);
  const [showHeatGuide, setShowHeatGuide] = useState<boolean>(false);

  const [liveNetwork, setLiveNetwork] = useState<NetworkData>(network);
  const [months, setMonths] = useState(6);
  const [rate, setRate] = useState(0);
  const [efficiency, setEfficiency] = useState(80);
  const [share, setShare] = useState('');

  const [hoursPerDay, setHours] = useState(24);
  const usdToEur = liveNetwork.btcPriceEUR / liveNetwork.btcPriceUSD;

  const toEur = (usdAmount: number, decimals = 2) => {
    const val = usdAmount * usdToEur;
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(decimals).replace('.', ',')} €`;
  };

  const handlePoolModeChange = (mode: PoolMode) => {
    setPoolMode(mode);
    if (mode === 'standard') setPoolFeePercent(1.5);
    if (mode === 'zero') setPoolFeePercent(0);
    if (mode === 'solo') setPoolFeePercent(0);
  };

  const handleCoinChange = (coin: CoinId) => {
    setSelectedCoin(coin);
    const firstAsicForCoin = asics.find((a) => a.coin === coin);
    if (firstAsicForCoin) {
      setSelectedAsicId(firstAsicForCoin.id);
      setCustomHardwarePrice(firstAsicForCoin.priceUSD);
    }
  };

  const handleAsicChange = (asicId: string) => {
    setSelectedAsicId(asicId);
    const found = availableAsics.find((a) => a.id === asicId);
    if (found) setCustomHardwarePrice(found.priceUSD);
  };

  const handleTariffChange = (type: TariffType) => {
    setHours(24);
    setTariffType(type);
    const found = countries.find((c) => c.code === selectedCountryCode);
    if (found) {
      setCustomKwhPrice(type === 'industrial' ? found.industrialKwhUSD : found.residentialKwhUSD);
    }
  };

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const country = countries.find(c => c.code === query.get('country')?.toUpperCase());
    const machine = asics.find(a => a.coin === (query.get('coin') || 'BTC').toUpperCase() &&
      (a.id === query.get('asic') || a.id.replace('antminer-', '').replaceAll('-', '') === query.get('asic')));
    const number = (key: string, fallback: number, max: number) => {
      const raw = query.get(key);
      const value = Number(raw);
      if (['hw','fee','kwh'].includes(key) && raw !== null && (!raw.trim() || !Number.isFinite(value) || value<0 || value>max)) return NaN;
      return raw && Number.isFinite(value) && value >= 0 && value <= max ? value : fallback;
    };
    const industrial = query.get('tariff') === 'industrial';
    const restore = setTimeout(() => {
      if (country) setSelectedCountryCode(country.code);
      if (machine) {
        setSelectedCoin(machine.coin);
        setSelectedAsicId(machine.id);
        setCustomHardwarePrice(number('hw', machine.priceUSD, 1e9));
      }
      setTariffType(industrial ? 'industrial' : 'residential');
      const local = country ?? countries[0];
      setCustomKwhPrice(number('kwh', industrial ? local.industrialKwhUSD : local.residentialKwhUSD, 100));
      setQuantity(number('qty', 1, 50));
      setPoolMode(query.get('mode') === 'solo' ? 'solo' : query.get('mode') === 'zero' ? 'zero' : 'standard');
      setPoolFeePercent(['zero','solo'].includes(query.get('mode') || '') ? 0 : number('fee', 1.5, 10));
      setUseHeatRecovery(query.get('heat') === '1');
      setHours(number('hours', 24, 24) || 24);
      setMonths(number('months', 6, 12));
      setRate(number('rate', 0, 100));
      setEfficiency(number('eff', 80, 100));
    }, 0);
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/network');
        if (res.ok) setLiveNetwork(await res.json());
        else setLiveNetwork(prev => ({ ...prev, sampledAt: Date.now(), liveStatus: Object.fromEntries(Object.keys(prev.prices).map(k=>[k,false])) as NetworkData['liveStatus'] }));
      } catch {
        setLiveNetwork(prev => ({ ...prev, sampledAt: Date.now(), liveStatus: Object.fromEntries(Object.keys(prev.prices).map(k=>[k,false])) as NetworkData['liveStatus'] }));
      }
    }, 60000);
    return () => { clearTimeout(restore); clearInterval(interval); };
  }, [countries, asics]);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.code === selectedCountryCode) || countries[0],
    [selectedCountryCode, countries]
  );

  const selectedAsic = useMemo(
    () => availableAsics.find((a) => a.id === selectedAsicId) || availableAsics[0],
    [selectedAsicId, availableAsics]
  );

  const coinConfig = COINS[selectedCoin];
  const currentBlockReward = liveNetwork.blockRewards?.[selectedCoin] || coinConfig.blockReward;
  const isCoinLive = liveNetwork.liveStatus?.[selectedCoin] ?? false;
  const quoteTime = liveNetwork.quoteTimes[selectedCoin];
  const age = quoteTime ? Math.max(0, Math.floor((liveNetwork.sampledAt-quoteTime)/60000)) : null;
  const source = selectedCoin === 'BTC' ? liveNetwork.btcSource : 'CoinGecko';
  const isSoloMining = poolMode === 'solo';

  const handleCountryChange = (code: string) => {
    if (code === selectedCountryCode && valid) return;
    setSelectedCountryCode(code);
    const found = countries.find((c) => c.code === code);
    if (found) {
      setCustomKwhPrice(
        tariffType === 'industrial' ? found.industrialKwhUSD : found.residentialKwhUSD
      );
    }
  };

  const heatCreditPerKwhUSD = months / 12 * rate / usdToEur * efficiency / 100;
  const options = useMemo(() => ({
    poolFeePercent, isSoloMining, useHeatRecovery, heatCreditPerKwhUSD, hoursPerDay,
    customHardwarePriceUSD: customHardwarePrice,
  }), [poolFeePercent, isSoloMining, useHeatRecovery, heatCreditPerKwhUSD, hoursPerDay, customHardwarePrice]);
  const valid = validBudget(customHardwarePrice, poolFeePercent, quantity, customKwhPrice);
  const result = valid ? calculateMiningProfitability(selectedAsic, customKwhPrice, quantity, liveNetwork, options) : null;

  const savings = result && poolMode === 'standard'
    ? calculatePoolFeeSavingsUSD(result.grossRevenueUSD, poolFeePercent, 0, 6) : 0;
  const simulation = (country: string, price: number) => new URLSearchParams({
      coin: selectedCoin.toLowerCase(), country: country.toLowerCase(),
      tariff: tariffType, kwh: String(price), asic: selectedAsicId, hw: String(customHardwarePrice),
      qty: String(quantity), mode: poolMode, fee: String(poolFeePercent), heat: useHeatRecovery ? '1' : '0',
      hours: String(hoursPerDay), months: String(months), rate: String(rate), eff: String(efficiency) }).toString();
  const copySimulation = async () => {
    if (!valid) return;
    const url = new URL('/', location.origin);
    url.search = simulation(selectedCountryCode, customKwhPrice);
    history.replaceState(null, '', url);
    try { await navigator.clipboard.writeText(url.href); setShare('Lien copié'); }
    catch { setShare(url.href); }
  };

  const totalWatts = selectedAsic.powerWatts * quantity;

  const getHardwareBadgeStyle = (type: string, isActive: boolean) => {
    if (isActive) return 'bg-amber-400/20 text-amber-300 border-amber-400/30';
    if (type === 'CPU') return 'bg-violet-50 text-violet-700 border-violet-200';
    if (type === 'GPU') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Onglets de sélection des 9 cryptos PoW */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 bg-white p-2 rounded-2xl border border-slate-200/90 shadow-xs">
        {(Object.keys(COINS) as CoinId[]).map((coinKey) => {
          const c = COINS[coinKey];
          const isActive = selectedCoin === coinKey;
          return (
            <button
              key={coinKey}
              onClick={() => handleCoinChange(coinKey)}
              className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center flex flex-col items-center gap-1 ${isActive
                ? 'bg-slate-900 text-white shadow-sm ring-2 ring-slate-900/15'
                : 'text-slate-700 hover:bg-slate-50'
                }`}
            >
              <span className="tracking-tight">{c.symbol}</span>
              <span
                className={`text-[9px] font-mono font-semibold px-1.5 py-0.2 rounded border ${getHardwareBadgeStyle(
                  c.hardwareType,
                  isActive
                )}`}
              >
                {c.hardwareType}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bandeau données réseau */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-sm border border-slate-800 text-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span>Cours {coinConfig.symbol}</span>
            <span>{isCoinLive ? 'Live' : age === null ? 'Estimation hors ligne' : age >= 60 ? 'Cours périmé' : 'Cache / réseau estimé'}
              {quoteTime && <> · {source} · {new Date(quoteTime).toISOString().slice(0,16).replace('T',' ')} UTC · {age} min</>}</span>
          </div>
          <div className="font-mono font-bold text-amber-400 text-base tabular-nums">
            ${liveNetwork.prices[selectedCoin]}
            <span className="ml-1.5 text-xs font-normal text-slate-300">
              ({(liveNetwork.prices[selectedCoin] * usdToEur).toLocaleString('fr-FR',{maximumSignificantDigits:6})} €)
            </span>
            {selectedCoin === 'LTC' && (
              <span className="block text-[11px] font-normal text-emerald-300 mt-0.5">
                + DOGE ${liveNetwork.dogePriceUSD}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            {selectedCoin === 'ALPH' ? 'Hashrate Réseau' : 'Difficulté Réseau'}
          </div>
          <div className="font-mono font-bold text-base tabular-nums">
            {selectedCoin === 'ALPH'
              ? formatCompactExact(liveNetwork.networkHashrates?.ALPH || 0, 'H/s')
              : formatCompactExact(liveNetwork.difficulties[selectedCoin])}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs text-slate-400">Récompense bloc</div>
          <div className="font-mono font-bold text-base tabular-nums">
            {currentBlockReward} {coinConfig.symbol}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            {selectedCoin === 'BTC' ? 'Prochain ajustement' : 'Statut du flux'}
          </div>
          <div className="font-semibold text-slate-200 text-xs sm:text-sm">
            {selectedCoin === 'BTC'
              ? !liveNetwork.remainingBlocks ? "Indisponible" : `${liveNetwork.difficultyChangePercent >= 0 ? '+' : ''}${liveNetwork.difficultyChangePercent.toFixed(2).replace('.', ',')}% (${liveNetwork.remainingBlocks} blocs)`
              : isCoinLive
                ? `Flux disponible`
                : 'Estimation hors ligne'}
          </div>
        </div>
      </div>

      {/* Carte du monde interactive */}
      <div id="calcul" className="scroll-mt-24 text-sm font-bold">{selectedCountry.name} · {selectedAsic.name}
        {result && <> · {result.monthlyProfitUSD.toFixed(2)} $/mois (estimation)</>}</div>
      {valid && <details><summary className="cursor-pointer font-semibold">Carte mondiale des tarifs</summary>
      <WorldMap
        countries={countries}
        selectedAsic={selectedAsic}
        network={liveNetwork}
        quantity={quantity}
        options={options}
        selectedPrice={customKwhPrice}
        selectedCode={selectedCountryCode}
        tariffType={tariffType}
        onSelectCountry={handleCountryChange}
      /></details>}

      {/* Grille principale */}
      <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
        {/* Panneau de contrôle */}
        <div className="bg-white border border-slate-200/90 p-6 rounded-2xl shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <h2 className="text-lg font-extrabold text-slate-900">1. Paramètres de simulation</h2>
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleTariffChange('residential')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${tariffType === 'residential'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
                  }`}
              >
                Résidentiel
              </button>
              <button
                type="button"
                onClick={() => handleTariffChange('industrial')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${tariffType === 'industrial'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
                  }`}
              >
                Industriel / Ferme
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="mining-country" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Pays d&apos;hébergement
            </label>
            <div className="relative">
              <select
                id="mining-country" aria-label="Pays" value={selectedCountryCode}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="w-full appearance-none p-3 pr-10 border border-slate-300 rounded-xl bg-slate-50/70 hover:bg-slate-50 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
              >
                {[...countries]
                  .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
                  .map((country) => {
                    const kwh =
                      country.code === selectedCountryCode && valid ? customKwhPrice : tariffType === 'industrial'
                        ? country.industrialKwhUSD
                        : country.residentialKwhUSD;
                    return (
                      <option key={country.code} value={country.code}>
                        {country.name} (${kwh}/kWh)
                      </option>
                    );
                  })}
              </select>
              <svg
                className="w-4 h-4 text-slate-500 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{selectedCountry.notes}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Coût électricité personnalisé</span>
              <span className="font-mono font-bold text-blue-700">
                {valid ? `${customKwhPrice} $ (${(customKwhPrice * usdToEur).toFixed(4)} €) / kWh` : 'Vérifiez les valeurs'}
              </span>
            </div>
            <label className="block text-xs">Tarif en $/kWh (0 à 100)
              <input type="number" step="any" min="0" max="100" className="border rounded p-2 w-full" value={Number.isFinite(customKwhPrice) ? customKwhPrice : ''}
                onChange={e => setCustomKwhPrice(e.target.valueAsNumber)} /></label>
            <input
              type="range"
              min="0"
              max={valid ? Math.max(.5, customKwhPrice) : .5}
              step="any"
              aria-label="Tarif en dollars par kWh" value={valid ? customKwhPrice : 0}
              onChange={(e) => setCustomKwhPrice(parseFloat(e.target.value))}
              className="w-full accent-slate-900 cursor-pointer"
            />
            <p className="text-xs">Fonctionnement : {hoursPerDay.toFixed(2)} h/jour
              {hoursPerDay !== 24 && <button className="ml-2 underline" onClick={() => setHours(24)}>Revenir à 24 h</button>}
            </p>
            {selectedCountryCode === 'FR' && tariffType === 'residential' && <details>
              <summary className="text-xs cursor-pointer font-bold">EDF Base, HP/HC, Tempo ou surplus solaire</summary>
              <button className="text-xs underline" onClick={() => {setCustomKwhPrice(0); setHours(24);}}>Surplus solaire seul (0 €, hypothèse 24 h)</button>
              <FranceEnergySimulator onApply={(price, hours) => { setCustomKwhPrice(price / usdToEur); setHours(hours); }} />
            </details>}
          </div>

          <div>
            <label htmlFor="mining-machine" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Matériel ({coinConfig.algorithm})
            </label>
            <div className="relative">
              <select
                id="mining-machine" aria-label="Machine" value={selectedAsic.id}
                onChange={(e) => handleAsicChange(e.target.value)}
                className="w-full appearance-none p-3 pr-10 border border-slate-300 rounded-xl bg-slate-50/70 hover:bg-slate-50 text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900 transition"
              >
                {availableAsics.map((asic) => (
                  <option key={asic.id} value={asic.id}>
                    {asic.name} — {asic.powerWatts}W{asic.noiseDb ? ` · ${asic.noiseDb} dB` : ""}
                  </option>
                ))}
              </select>
              <svg
                className="w-4 h-4 text-slate-500 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>

          {/* Prix d'achat & Quantité */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="mining-price" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Budget / machine (0 à 1 milliard $)
              </label>
              <input
                type="number"
                min="0"
                step="any" max="1000000000"
                aria-invalid={!(customHardwarePrice>=0 && customHardwarePrice<=1e9)} id="mining-price" aria-label="Prix par machine en dollars de 0 à 1 milliard" value={Number.isFinite(customHardwarePrice) ? customHardwarePrice : ''}
                onChange={e => setCustomHardwarePrice(e.target.valueAsNumber)}
                className="w-full p-2.5 border border-slate-300 rounded-xl bg-slate-50/70 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                <span>Quantité</span>
                <span className="font-mono text-slate-900">{quantity}x</span>
              </div>
              <small>1 à 50 machines</small>
              <input
                type="range"
                min="1"
                max="50"
                aria-label="Quantité de 1 à 50" value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full accent-slate-900 mt-2.5 cursor-pointer"
              />
            </div>
          </div>

          {/* Sélecteur de mode Pool (Transition vers nos futures pools) */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Mode de connexion Pool
              </span>
              {poolMode === 'standard' && (
                <div className="flex items-center gap-1 text-xs text-slate-600">
                  <span>Frais (0 à 10 %) :</span>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="any"
                    aria-invalid={!(poolFeePercent>=0 && poolFeePercent<=10)} aria-label="Frais de pool de 0 à 10 %" value={Number.isFinite(poolFeePercent) ? poolFeePercent : ''}
                    onChange={e => setPoolFeePercent(e.target.valueAsNumber)}
                    className="w-14 p-1 border border-slate-300 rounded-lg text-right font-mono"
                  />
                  <span>%</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handlePoolModeChange('standard')}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${poolMode === 'standard'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
              >
                <div className="text-xs font-bold">Pool Classique</div>
                <div className={`text-[10px] ${poolMode === 'standard' ? 'text-slate-300' : 'text-slate-500'}`}>
                  {poolMode === 'standard' && Number.isFinite(poolFeePercent) ? poolFeePercent : 1.5} % de frais
                </div>
              </button>

              <button
                type="button"
                onClick={() => handlePoolModeChange('zero')}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer relative ${poolMode === 'zero'
                  ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-xs'
                  : 'bg-amber-50/70 text-amber-950 border-amber-200 hover:bg-amber-100/70'
                  }`}
              >
                <div className="text-xs font-extrabold flex items-center gap-1">
                  <span>Hypothèse sans commission</span>
                </div>
                <div className={`text-[10px] font-semibold ${poolMode === 'zero' ? 'text-slate-900' : 'text-amber-800'}`}>
                  Simulation uniquement
                </div>
              </button>

              <button
                type="button"
                onClick={() => handlePoolModeChange('solo')}
                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${poolMode === 'solo'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
              >
                <div className="text-xs font-bold">Solo Mining</div>
                <div className={`text-[10px] ${poolMode === 'solo' ? 'text-slate-300' : 'text-slate-500'}`}>
                  0% • Loterie
                </div>
              </button>
            </div>

            {/* Option Récupération de chaleur */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useHeatRecovery}
                    onChange={(e) => {
                      setUseHeatRecovery(e.target.checked);
                      if (e.target.checked) setShowHeatGuide(true);
                    }}
                    className="rounded accent-slate-900 w-4 h-4"
                  />
                  <span>Récupération de chaleur</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowHeatGuide(!showHeatGuide)}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  {showHeatGuide ? 'Masquer' : 'Guide chaleur'}
                </button>
              </div>
              {useHeatRecovery && <div className="grid gap-2 sm:grid-cols-3 text-xs">
                {([['Mois de chauffe/an', months, setMonths, 12], ['Coût remplacé (€/kWh)', rate, setRate, 100],
                  ['Rendement (%)', efficiency, setEfficiency, 100]] as const).map(([label, value, update, max]) =>
                  <label key={label}>{label}<input className="w-full border rounded p-2" type="number" min="0" max={max} step="any"
                    value={value} onChange={e => update(Math.min(max, Math.max(0, Number(e.target.value))))} /></label>)}
              </div>}
              <button type="button" className="font-bold underline disabled:opacity-40" disabled={!valid} onClick={copySimulation}>Copier la simulation</button>
              <p className="break-all text-xs" role="status">{valid && share}</p>
              {showHeatGuide && (
                <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl text-xs text-slate-700 space-y-2.5 leading-relaxed">
                  <div className="font-bold text-amber-950">
                    Principe : 1 000 W d&apos;ASIC = 1 000 W de chauffage électrique gratuit
                  </div>
                  <p>
                    99 % de l&apos;électricité consommée par votre installation (
                    <strong>{totalWatts.toLocaleString('fr-FR')} W</strong>) est dissipée en
                    chaleur. La déduction annuelle dépend du chauffage réellement remplacé.
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    <li>
                      <strong>1. Gaine d&apos;air chaud :</strong> Caisson insonorisé (~40 dB) + gaine isolée (Ø 150-200 mm) vers les pièces de vie.
                    </li>
                    <li>
                      <strong>2. Radiateur silencieux :</strong> Modèles basse conso (<em>Bitaxe, IceRiver KS0, Jasminer X16-Q</em>) directement au bureau.
                    </li>
                    <li>
                      <strong>3. Immersion / Eau chaude :</strong> Fluide diélectrique + échangeur à plaques pour ballon sanitaire.
                    </li>
                  </ul>
                  <div className="pt-2 border-t border-amber-200/80 flex flex-wrap gap-2">
                    <a
                      href={RESOURCES.wattmeterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-white border border-amber-300 rounded-md font-semibold text-amber-950 hover:bg-amber-100 transition"
                    >
                      Prise wattmètre 16A →
                    </a>
                    <a
                      href={RESOURCES.insulatedDuctUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-white border border-amber-300 rounded-md font-semibold text-amber-950 hover:bg-amber-100 transition"
                    >
                      Gaine isolée 150mm →
                    </a>
                    <a
                      href={RESOURCES.extractorFanUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-white border border-amber-300 rounded-md font-semibold text-amber-950 hover:bg-amber-100 transition"
                    >
                      Extracteur silencieux →
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {!result ? <p role="alert" className="p-5 bg-amber-50 rounded-xl">Calcul et partage suspendus. Vérifiez le tarif, le budget et les frais.</p> : (
        <div
          className={`p-6 rounded-2xl border-2 flex flex-col justify-between shadow-xs ${result.isProfitable
            ? 'bg-gradient-to-b from-emerald-50/80 to-white border-emerald-500/80'
            : 'bg-gradient-to-b from-rose-50/80 to-white border-rose-500/80'
            }`}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">2. Verdict &amp; Amortissement</h2>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide ${result.isProfitable
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
                  }`}
              >
                {result.isProfitable
                  ? result.roiDays
                    ? `Retour statique en ${result.roiDays} j`
                    : 'Cashflow positif'
                  : 'Déficitaire'}
              </span>
            </div>

            {selectedCountry.legalStatus === 'banned' && (
              <div className="mb-4 p-3 bg-amber-100 border border-amber-400 text-amber-950 text-xs rounded-xl font-medium">
                Attention : Restrictions signalées, à vérifier auprès des autorités locales.
              </div>
            )}

            {isSoloMining && result.soloBlockDays && (
              <div className="mb-4 p-3 bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs rounded-xl">
                <p>Un mois sans bloc coûte {(result.dailyPowerCostUSD*30.4375).toFixed(2)} $ en électricité.
                  Probabilité de trouver au moins un bloc : {(-Math.expm1(-result.expectedBlocksPerDay*30.4375)*100).toPrecision(4)} %. Frais de transaction exclus.</p>
                <strong>Espérance solo :</strong> en moyenne 1 bloc ({currentBlockReward}{' '}
                {coinConfig.symbol}) tous les{' '}
                <strong>{result.soloBlockDays.toLocaleString('fr-FR')} jours</strong>.
                {selectedCoin === 'BTC' && <> Probabilité par bloc : {Math.min(1, selectedAsic.hashrate * quantity / (liveNetwork.networkHashrateEH * 1e6)).toExponential(3)}</>}
              </div>
            )}

            {/* Carte héros Cashflow mensuel */}
            <div className="p-4 bg-white rounded-xl border border-slate-200/90 shadow-2xs mb-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Solde mensuel moyen
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Frais pool : {isSoloMining ? '0%' : `${poolFeePercent}%`}
                </div>
              </div>
              <div className="text-right">
                <div
                  className={`text-2xl font-mono font-extrabold tabular-nums ${result.isProfitable ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                >
                  {result.monthlyProfitUSD >= 0 ? '+' : ''}${result.monthlyProfitUSD.toFixed(2)}
                </div>
                <div className="text-xs font-semibold text-slate-500">
                  {toEur(result.monthlyProfitUSD)} / mois
                </div>
              </div>
            </div>

            {/* Encadré Amortissement Matériel */}
            <div className="p-3.5 bg-white rounded-xl border border-slate-200/90 space-y-2 text-xs mb-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Investissement matériel ({quantity}x) :</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  -${result.totalHardwareCostUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  <span className="ml-1 text-xs font-normal text-slate-500">
                    ({toEur(-result.totalHardwareCostUSD, 0)})
                  </span>
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Machine remboursée au bout de :</span>
                <span
                  className={`font-mono font-extrabold text-sm ${!result.roiDays
                    ? 'text-rose-600'
                    : classifyRoi(result.roiDays).status === 'obsolescence_risk'
                      ? 'text-amber-700'
                      : 'text-blue-700'
                    }`}
                >
                  {result.roiDays
                    ? classifyRoi(result.roiDays).status === 'obsolescence_risk'
                      ? `> 4 ans (${result.roiDays} j — risque obsolescence)`
                      : `${result.roiDays} jours (${(result.roiDays / 30.4375).toFixed(1).replace('.', ',')} mois)`
                    : 'Jamais (à perte)'}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-100">
                <span className="font-semibold text-slate-700">
                  Solde estimé après achat (an 1)
                </span>
                <span
                  className={`font-mono font-extrabold text-sm ${result.netProfitAfter1YearUSD >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                >
                  {result.netProfitAfter1YearUSD >= 0 ? '+' : ''}$
                  {result.netProfitAfter1YearUSD.toFixed(2)}
                  <span className="ml-1 text-xs font-normal opacity-80">
                    ({toEur(result.netProfitAfter1YearUSD, 0)})
                  </span>
                </span>
              </div>
            </div>

            <p className="text-xs mb-3">Matériel, électricité et frais inclus. Hors pannes, entretien, revente, fiscalité et variation du cours. Mois moyen de 30,4375 jours.</p>
            {selectedCoin === 'BTC' && <div className="text-xs mb-3">
              {result.roiDays && result.roiDays > estimateDaysUntilHalving2028(liveNetwork.blockHeight) && liveNetwork.blockHeight < 1050000 ?
                'Réduction de récompense estimée avant amortissement. ' : null}
              <Link className="underline" href={`/outils?hw=${result.totalHardwareCostUSD}&hashrate=${selectedAsic.hashrate*quantity*hoursPerDay/24}&watts=${totalWatts*hoursPerDay/24}&fee=${poolFeePercent}&kwh=${customKwhPrice}`}>Comparer avec le DCA et le halving (puissance moyenne, hors chauffage)</Link>
            </div>}
            <div className="text-xs space-y-1">
              <p>Production brute · {(result.dailyCoins / (1 - poolFeePercent/100)).toFixed(8)} {coinConfig.symbol}/j · {result.grossRevenueUSD.toFixed(4)} $/j</p>
              <p>Commission · {(result.grossRevenueUSD-result.dailyRevenueUSD).toFixed(4)} $/j</p>
              <p>Facture brute · {(totalWatts*hoursPerDay/1000).toFixed(3)} kWh/j · {result.dailyPowerCostUSD.toFixed(4)} $/j</p>
              <p>Chaleur valorisée · {(result.dailyPowerCostUSD-result.effectiveDailyPowerCostUSD).toFixed(4)} $/j</p>
              <p>Solde avant achat · {result.dailyProfitUSD.toFixed(4)} $/j</p>
            </div>
            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-600">{coinConfig.symbol} minés / jour</span>
                <span className="font-mono font-bold text-slate-900">
                  {result.dailyCoins.toFixed(8)} {coinConfig.symbol}
                  {result.dailySecondaryCoins !== undefined && (
                    <span className="block text-right text-xs text-emerald-700">
                      + {result.dailySecondaryCoins.toFixed(4)} DOGE
                    </span>
                  )}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-600">Revenu après frais / jour</span>
                <span className="font-mono font-bold text-slate-900">
                  +${result.dailyRevenueUSD.toFixed(2)}
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    ({toEur(result.dailyRevenueUSD)})
                  </span>
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-2">
                <span className="text-slate-600">
                  Coût électricité / jour {useHeatRecovery ? '(net chauffage)' : ''}
                </span>
                <span className="font-mono font-bold text-rose-600">
                  {result.effectiveDailyPowerCostUSD < 0 ? '+' : '-'}${Math.abs(result.effectiveDailyPowerCostUSD).toFixed(2)}
                  <span className="ml-1.5 text-xs font-normal text-rose-500/80">
                    ({toEur(-result.effectiveDailyPowerCostUSD)})
                  </span>
                </span>
              </div>

              {/* Seuils de rentabilité */}
              <div className="mt-3 p-3 bg-slate-50/90 rounded-xl border border-slate-200/80 space-y-1.5 text-xs">
                <div className="font-bold text-slate-700 uppercase tracking-wide text-[11px]">
                  Seuils de rentabilité
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tarif élec. max rentable :</span>
                  <span className="font-mono font-bold text-slate-900">
                    ${result.breakEvenKwhUSD.toFixed(4)} ({(result.breakEvenKwhUSD * usdToEur).toFixed(4).replace('.', ',')} €) / kWh
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Cours {coinConfig.symbol} min rentable :</span>
                  <span className="font-mono font-bold text-slate-900">
                    ${result.breakEvenCoinPriceUSD.toFixed(2)} ({(result.breakEvenCoinPriceUSD * usdToEur).toFixed(2).replace('.', ',')} €)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions & Transition vers nos futures Pools */}
          <div className="mt-5 pt-4 border-t border-slate-200/80 space-y-2.5">
            {/* Encart de transition vers la Pool dédiée à la crypto */}
            <Link
              href={`/pools?coin=${selectedCoin}`}
              className="block p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition group border border-slate-800"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    <span>Comparer les pools</span>
                  </div>
                  <div className="text-xs text-slate-200">
                    {savings > 0 ? (
                      <>
                        Écart estimé :{' '}
                        <strong className="text-emerald-400">
                          +{savings.toFixed(2)} $
                        </strong>{' '}
                        sur 6 mois (scénario 0 % frais)
                      </>
                    ) : (
                      <>Comparer les pools pour votre {selectedAsic.name}</>
                    )}
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-400 group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                  Comparateur →
                </span>
              </div>
            </Link>

            <a
              href={selectedAsic.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 font-semibold py-2.5 px-4 rounded-xl text-xs transition"
            >
              Comparer les revendeurs ({selectedAsic.name}) →
            </a>

            {!result.isProfitable && (
              <a
                href={RESOURCES.paraguayHostingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-xs text-slate-600 hover:text-slate-950 bg-slate-50 hover:bg-slate-100 p-2.5 rounded-xl border border-slate-200 transition"
              >
                Trop cher chez vous ? Hébergez au{' '}
                <strong>Paraguay (tarif industriel estimé : ${countries.find(c => c.code === 'PY')?.industrialKwhUSD}/kWh — hors frais hosting)</strong> →
              </a>
            )}
          </div>
        </div>)}
      </div>

      {valid && (
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 sm:p-5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-extrabold text-slate-900 text-sm sm:text-base">
              Classement mondial ({countries.length} pays • {coinConfig.name} —{' '}
              {tariffType === 'industrial' ? 'Tarif Industriel' : 'Tarif Résidentiel'})
            </span>
            <p className="text-xs text-slate-500 mt-0.5">
              Cliquez sur un pays pour charger son tarif électrique dans le simulateur
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              aria-label="Rechercher un pays" value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Rechercher un pays (ex: France, Japon)..."
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 w-56"
            />
            <button
              type="button"
              onClick={() => setShowAllCountries((prev) => !prev)}
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition cursor-pointer"
            >
              {showAllCountries ? 'Réduire (Top 25)' : `Voir les ${countries.length} pays`}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200/70">
              <tr>
                <th className="p-4">Pays</th>
                <th className="p-4">Tarif kWh</th>
                <th className="p-4">Solde / mois</th>
                <th className="p-4">Remboursée en</th>
                <th className="p-4 text-right">Fiche Pays</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {countries
                .filter((c) => {
                  const q = countrySearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    c.name.toLowerCase().includes(q) ||
                    c.code.toLowerCase().includes(q)
                  );
                })
                .map((c) => {
                  const kwh =
                    c.code === selectedCountryCode ? customKwhPrice : tariffType === 'industrial' ? c.industrialKwhUSD : c.residentialKwhUSD;
                  return {
                    country: c,
                    kwh,
                    sim: calculateMiningProfitability(selectedAsic, kwh, quantity, liveNetwork, options),
                  };
                })
                .sort((a, b) => b.sim.monthlyProfitUSD - a.sim.monthlyProfitUSD)
                .slice(0, countrySearch.trim() || showAllCountries ? countries.length : 25)
                .map(({ country, kwh, sim }) => {
                  const isCurrent = country.code === selectedCountryCode;
                  return (
                    <tr
                      key={country.code}
                      onClick={() => handleCountryChange(country.code)}
                      className={`cursor-pointer transition ${isCurrent ? 'bg-amber-50/50' : 'hover:bg-slate-50'
                        }`}
                    >
                      <td className="p-4 font-semibold text-slate-900 flex items-center gap-2">
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {country.code}
                        </span>
                        <span>{country.name}{country.legalStatus !== 'legal' && ' · Restrictions à vérifier'}</span>
                      </td>
                      <td className="p-4 font-mono text-slate-600">${kwh}</td>
                      <td
                        className={`p-4 font-mono font-bold ${sim.isProfitable ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                      >
                        {sim.monthlyProfitUSD >= 0 ? '+' : ''}${sim.monthlyProfitUSD.toFixed(2)}{' '}
                        <span className="text-xs font-normal opacity-80">
                          ({toEur(sim.monthlyProfitUSD)})
                        </span>
                      </td>
                      <td className="p-4 font-mono text-xs text-slate-700">
                        {sim.roiDays && sim.roiDays > 1460 ? classifyRoi(sim.roiDays).label : sim.roiDays ? `${sim.roiDays} jours` : 'Jamais'}
                      </td>
                      <td className="p-4 text-right">
                        <Link
                          href={`/pays/${country.code.toLowerCase()}?${simulation(country.code, kwh)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-blue-600 hover:underline font-semibold text-xs"
                        >
                          Détails →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>)}
    </div>
  );
}
