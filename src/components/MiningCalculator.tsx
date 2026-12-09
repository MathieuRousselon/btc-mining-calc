'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { AsicMiner, CoinId, CountryData, NetworkData, TariffType } from '@/types/mining';
import { COINS } from '@/data/coins';
import { calculateMiningProfitability } from '@/lib/calculator';
import { AFFILIATE_CONFIG, formatAffiliateUrl } from '@/config/affiliates';
import WorldMap from '@/components/WorldMap';

interface Props {
  asics: AsicMiner[];
  countries: CountryData[];
  network: NetworkData;
}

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
  const [tariffType, setTariffType] = useState<TariffType>('residential');
  const [customKwhPrice, setCustomKwhPrice] = useState<number>(countries[0].residentialKwhUSD);
  const [quantity, setQuantity] = useState<number>(1);

  const availableAsics = useMemo(
    () => asics.filter((a) => a.coin === selectedCoin),
    [asics, selectedCoin]
  );

  const [selectedAsicId, setSelectedAsicId] = useState<string>(availableAsics[0].id);
  const [customHardwarePrice, setCustomHardwarePrice] = useState<number>(availableAsics[0].priceUSD);

  const [poolFeePercent, setPoolFeePercent] = useState<number>(1.5);
  const [isSoloMining, setIsSoloMining] = useState<boolean>(false);
  const [useHeatRecovery, setUseHeatRecovery] = useState<boolean>(false);
  const [showHeatGuide, setShowHeatGuide] = useState<boolean>(false);

  const [liveNetwork, setLiveNetwork] = useState<NetworkData>(network);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);

  // Taux de conversion USD -> EUR basé sur le flux Mempool.space
  const usdToEur = useMemo(() => {
    if (network.btcPriceUSD > 0 && network.btcPriceEUR > 0) {
      return network.btcPriceEUR / network.btcPriceUSD;
    }
    return 0.92;
  }, [network.btcPriceUSD, network.btcPriceEUR]);

  const toEur = (usdAmount: number, decimals = 2) => {
    const val = usdAmount * usdToEur;
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(decimals).replace('.', ',')} €`;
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
    setTariffType(type);
    const found = countries.find((c) => c.code === selectedCountryCode);
    if (found) {
      setCustomKwhPrice(type === 'industrial' ? found.industrialKwhUSD : found.residentialKwhUSD);
    }
  };

  useEffect(() => {
    const ws = new WebSocket(
      'wss://stream.binance.com:9443/stream?streams=btcusdt@ticker/ltcusdt@ticker/dogeusdt@ticker/xmrusdt@ticker/zecusdt@ticker/etcusdt@ticker/rvnusdt@ticker'
    );

    ws.onopen = () => setIsLiveConnected(true);
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      const data = msg.data;
      if (!data || !data.s || !data.c) return;

      const price = parseFloat(data.c);
      setLiveNetwork((prev) => {
        const updatedPrices = { ...prev.prices };
        let updatedBtc = prev.btcPriceUSD;
        let updatedDoge = prev.dogePriceUSD;

        if (data.s === 'BTCUSDT') {
          updatedPrices.BTC = price;
          updatedBtc = price;
        } else if (data.s === 'LTCUSDT') {
          updatedPrices.LTC = price;
        } else if (data.s === 'DOGEUSDT') {
          updatedDoge = price;
        } else if (data.s === 'XMRUSDT') {
          updatedPrices.XMR = price;
        } else if (data.s === 'ZECUSDT') {
          updatedPrices.ZEC = price;
        } else if (data.s === 'ETCUSDT') {
          updatedPrices.ETC = price;
        } else if (data.s === 'RVNUSDT') {
          updatedPrices.RVN = price;
        }

        return {
          ...prev,
          btcPriceUSD: updatedBtc,
          dogePriceUSD: updatedDoge,
          prices: updatedPrices,
        };
      });
    };
    ws.onclose = () => setIsLiveConnected(false);

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/network');
        if (res.ok) {
          const freshData: NetworkData = await res.json();
          setLiveNetwork((prev) => ({
            ...freshData,
            btcPriceUSD: prev.btcPriceUSD,
            dogePriceUSD: prev.dogePriceUSD,
            prices: {
              ...freshData.prices,
              BTC: prev.prices.BTC,
              LTC: prev.prices.LTC,
              XMR: prev.prices.XMR,
              ZEC: prev.prices.ZEC,
              ETC: prev.prices.ETC,
              RVN: prev.prices.RVN,
            },
          }));
        }
      } catch (e) {
        console.error('Erreur refresh réseau:', e);
      }
    }, 60000);

    return () => {
      ws.close();
      clearInterval(interval);
    };
  }, []);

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

  const handleCountryChange = (code: string) => {
    setSelectedCountryCode(code);
    const found = countries.find((c) => c.code === code);
    if (found) {
      setCustomKwhPrice(
        tariffType === 'industrial' ? found.industrialKwhUSD : found.residentialKwhUSD
      );
    }
  };

  const result = useMemo(
    () =>
      calculateMiningProfitability(selectedAsic, customKwhPrice, quantity, liveNetwork, {
        poolFeePercent,
        isSoloMining,
        useHeatRecovery,
        heatingOffsetPercent: 70,
        customHardwarePriceUSD: customHardwarePrice,
      }),
    [
      selectedAsic,
      customKwhPrice,
      quantity,
      liveNetwork,
      poolFeePercent,
      isSoloMining,
      useHeatRecovery,
      customHardwarePrice,
    ]
  );

  const totalWatts = selectedAsic.powerWatts * quantity;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* Onglets de sélection des 9 cryptos PoW */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        {(Object.keys(COINS) as CoinId[]).map((coinKey) => {
          const c = COINS[coinKey];
          const isActive = selectedCoin === coinKey;
          return (
            <button
              key={coinKey}
              onClick={() => handleCoinChange(coinKey)}
              className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-center ${
                isActive
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <div className="truncate">{c.symbol}</div>
              <div
                className={`text-[10px] font-normal truncate ${
                  isActive ? 'text-slate-300' : 'text-slate-400'
                }`}
              >
                {c.hardwareType}
              </div>
            </button>
          );
        })}
      </div>

      {/* Bandeau données réseau au format exact */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-900 text-white p-4 rounded-xl text-sm">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <span>Cours {coinConfig.symbol}</span>
            {(isLiveConnected || isCoinLive) && (
              <span
                title="API en direct"
                className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block"
              />
            )}
          </div>
          <div className="font-mono font-bold text-amber-400 text-sm md:text-base">
            ${liveNetwork.prices[selectedCoin]}
            <span className="ml-1.5 text-xs font-normal text-slate-300">
              ({(liveNetwork.prices[selectedCoin] * usdToEur).toFixed(2).replace('.', ',')} €)
            </span>
            {selectedCoin === 'LTC' && (
              <span className="block text-xs font-normal text-slate-300">
                + DOGE ${liveNetwork.dogePriceUSD}
              </span>
            )}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">
            {selectedCoin === 'ALPH' ? 'Hashrate Réseau' : 'Difficulté Réseau'}
          </div>
          <div className="font-mono font-bold text-base">
            {selectedCoin === 'ALPH'
              ? formatCompactExact(liveNetwork.networkHashrates?.ALPH || 0, 'H/s')
              : formatCompactExact(liveNetwork.difficulties[selectedCoin])}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Récompense bloc</div>
          <div className="font-mono font-bold">
            {currentBlockReward} {coinConfig.symbol}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">
            {selectedCoin === 'BTC' ? 'Prochain ajustement' : 'Source API'}
          </div>
          <div className="font-bold text-slate-200">
            {selectedCoin === 'BTC'
              ? `${liveNetwork.difficultyChangePercent >= 0 ? '+' : ''}${liveNetwork.difficultyChangePercent.toFixed(2).replace('.', ',')}% (${liveNetwork.remainingBlocks} blocs)`
              : isCoinLive
                ? `Temps réel (${liveNetwork.updatedAt})`
                : 'Cache réseau'}
          </div>
        </div>
      </div>

      {/* Carte du monde interactive */}
      <WorldMap
        countries={countries}
        selectedAsic={selectedAsic}
        network={liveNetwork}
        selectedCode={selectedCountryCode}
        tariffType={tariffType}
        onSelectCountry={handleCountryChange}
      />

      {/* Grille principale */}
      <div className="grid md:grid-cols-2 gap-8">
        {/* Panneau de contrôle */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-800">1. Paramètres</h2>
            <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleTariffChange('residential')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                  tariffType === 'residential'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Résidentiel
              </button>
              <button
                type="button"
                onClick={() => handleTariffChange('industrial')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                  tariffType === 'industrial'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Industriel / Ferme
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Pays</label>
            <select
              value={selectedCountryCode}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full p-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-900"
            >
              {countries.map((country) => {
                const kwh =
                  tariffType === 'industrial'
                    ? country.industrialKwhUSD
                    : country.residentialKwhUSD;
                return (
                  <option key={country.code} value={country.code}>
                    {country.name} (${kwh}/kWh)
                  </option>
                );
              })}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">{selectedCountry.notes}</p>
          </div>

          <div>
            <div className="flex justify-between text-sm font-medium text-slate-700 mb-1">
              <span>Coût électricité personnalisé</span>
              <span className="font-mono font-bold text-blue-600">
                ${customKwhPrice} ({(customKwhPrice * usdToEur).toFixed(3).replace('.', ',')} €) / kWh
              </span>
            </div>
            <input
              type="range"
              min="0.01"
              max="0.50"
              step="0.005"
              value={customKwhPrice}
              onChange={(e) => setCustomKwhPrice(parseFloat(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Matériel ({coinConfig.algorithm})
            </label>
            <select
              value={selectedAsic.id}
              onChange={(e) => handleAsicChange(e.target.value)}
              className="w-full p-3 border border-slate-300 rounded-lg bg-slate-50 text-slate-900"
            >
              {availableAsics.map((asic) => (
                <option key={asic.id} value={asic.id}>
                  {asic.name} — {asic.powerWatts}W
                </option>
              ))}
            </select>
          </div>

          {/* Prix d'achat & Quantité */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Prix d&apos;achat / machine ($)
              </label>
              <input
                type="number"
                min="0"
                step="50"
                value={customHardwarePrice}
                onChange={(e) => setCustomHardwarePrice(parseFloat(e.target.value) || 0)}
                className="w-full p-2.5 border border-slate-300 rounded-lg bg-slate-50 font-mono text-sm text-slate-900"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Quantité</span>
                <span className="font-bold">{quantity}</span>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
            </div>
          </div>

          {/* Options avancées : Pool, Solo, Chauffage */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSoloMining}
                  onChange={(e) => setIsSoloMining(e.target.checked)}
                  className="rounded accent-blue-600 w-4 h-4"
                />
                <span>Mode Solo Mining (Loterie 0% frais)</span>
              </label>
              {!isSoloMining && (
                <div className="flex items-center gap-1 text-xs text-slate-600">
                  <span>Pool :</span>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.5"
                    value={poolFeePercent}
                    onChange={(e) => setPoolFeePercent(parseFloat(e.target.value) || 0)}
                    className="w-14 p-1 border border-slate-300 rounded text-right"
                  />
                  <span>%</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useHeatRecovery}
                    onChange={(e) => {
                      setUseHeatRecovery(e.target.checked);
                      if (e.target.checked) setShowHeatGuide(true);
                    }}
                    className="rounded accent-blue-600 w-4 h-4"
                  />
                  <span>Récupération de chaleur (-70% coût)</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowHeatGuide(!showHeatGuide)}
                  className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  {showHeatGuide ? 'Masquer le guide' : 'Comment faire ?'}
                </button>
              </div>

              {showHeatGuide && (
                <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl text-xs text-slate-700 space-y-2.5 leading-relaxed">
                  <div className="font-bold text-amber-950">
                    Principe : 1 000 W d&apos;ASIC = 1 000 W de chauffage électrique gratuit
                  </div>
                  <p>
                    99 % de l&apos;électricité consommée par votre installation (
                    <strong>{totalWatts.toLocaleString('fr-FR')} W</strong>) est dissipée en
                    chaleur. Si vous chauffez à l&apos;électrique, le minage remplace vos radiateurs
                    et réduit votre facture de chauffage d&apos;environ{' '}
                    <strong>70 % sur l&apos;année</strong>.
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    <li>
                      <strong>1. Gaine d&apos;air chaud :</strong> Placez l&apos;ASIC dans un
                      caisson insonorisé (~40 dB) au garage/cave, relié par gaine isolée (Ø 150-200
                      mm) vers vos pièces de vie.
                    </li>
                    <li>
                      <strong>2. Radiateur silencieux de bureau :</strong> Les modèles basse
                      conso (<em>Bitaxe, IceRiver KS0, Jasminer X16-Q</em>) se posent directement
                      dans un salon.
                    </li>
                    <li>
                      <strong>3. Immersion / Eau chaude :</strong> Fluide diélectrique + échangeur à
                      plaques pour chauffer un ballon d&apos;eau sanitaire ou plancher chauffant.
                    </li>
                  </ul>
                  <div className="pt-2 border-t border-amber-200/80 flex flex-wrap gap-2">
                    <a
                      href={formatAffiliateUrl(AFFILIATE_CONFIG.wattmeterUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-white border border-amber-300 rounded-md font-semibold text-amber-950 hover:bg-amber-100 transition"
                    >
                      Prise wattmètre 16A →
                    </a>
                    <a
                      href={formatAffiliateUrl(AFFILIATE_CONFIG.insulatedDuctUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 bg-white border border-amber-300 rounded-md font-semibold text-amber-950 hover:bg-amber-100 transition"
                    >
                      Gaine isolée 150mm →
                    </a>
                    <a
                      href={formatAffiliateUrl(AFFILIATE_CONFIG.extractorFanUrl)}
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

        {/* Panneau des résultats avec amortissement matériel */}
        <div
          className={`p-6 rounded-2xl border-2 flex flex-col justify-between ${
            result.isProfitable
              ? 'bg-emerald-50/60 border-emerald-500'
              : 'bg-rose-50/60 border-rose-500'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-800">2. Verdict & Amortissement</h2>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                  result.isProfitable
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {result.isProfitable
                  ? result.roiDays
                    ? `Rentable dès ${result.roiDays} j`
                    : 'Cashflow positif'
                  : 'Déficitaire'}
              </span>
            </div>

            {selectedCountry.legalStatus === 'banned' && (
              <div className="mb-4 p-3 bg-amber-100 border border-amber-400 text-amber-900 text-xs rounded-lg">
                Attention : Le minage de cryptomonnaies est interdit dans ce pays.
              </div>
            )}

            {isSoloMining && result.soloBlockDays && (
              <div className="mb-4 p-3 bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs rounded-lg">
                <strong>Espérance Solo :</strong> en moyenne 1 bloc ({currentBlockReward}{' '}
                {coinConfig.symbol}) tous les{' '}
                <strong>{result.soloBlockDays.toLocaleString('fr-FR')} jours</strong> (gain réel =
                0 $ tant qu&apos;aucun bloc n&apos;est trouvé).
              </div>
            )}

            {/* Encadré Amortissement Matériel */}
            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2 text-xs mb-4">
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
                  className={`font-mono font-extrabold text-sm ${
                    result.roiDays ? 'text-blue-700' : 'text-rose-600'
                  }`}
                >
                  {result.roiDays
                    ? `${result.roiDays} jours (${(result.roiDays / 30.42).toFixed(1).replace('.', ',')} mois)`
                    : 'Jamais (à perte)'}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-100">
                <span className="font-semibold text-slate-700">
                  Bénéfice réel An 1 (machine déduite) :
                </span>
                <span
                  className={`font-mono font-extrabold text-sm ${
                    result.netProfitAfter1YearUSD >= 0 ? 'text-emerald-700' : 'text-rose-700'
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

            <div className="space-y-2.5">
              <div className="flex justify-between border-b border-slate-200 pb-2 text-sm">
                <span className="text-slate-600">{coinConfig.symbol} exact / jour</span>
                <span className="font-mono font-bold text-slate-900">
                  {result.dailyCoins.toFixed(8)} {coinConfig.symbol}
                  {result.dailySecondaryCoins !== undefined && (
                    <span className="block text-right text-xs text-slate-600">
                      + {result.dailySecondaryCoins.toFixed(4)} DOGE
                    </span>
                  )}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2 text-sm">
                <span className="text-slate-600">Revenu brut / jour</span>
                <span className="font-mono font-bold text-slate-900">
                  +${result.dailyRevenueUSD.toFixed(2)}
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    ({toEur(result.dailyRevenueUSD)})
                  </span>
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2 text-sm">
                <span className="text-slate-600">
                  Coût électricité / jour {useHeatRecovery ? '(net chauffage)' : ''}
                </span>
                <span className="font-mono font-bold text-rose-600">
                  -${result.effectiveDailyPowerCostUSD.toFixed(2)}
                  <span className="ml-1.5 text-xs font-normal text-rose-500/80">
                    ({toEur(-result.effectiveDailyPowerCostUSD)})
                  </span>
                </span>
              </div>
              <div className="flex justify-between pt-1 text-base">
                <span className="font-bold text-slate-800">Cashflow net / mois</span>
                <span
                  className={`font-mono font-extrabold ${
                    result.isProfitable ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {result.monthlyProfitUSD >= 0 ? '+' : ''}
                  ${result.monthlyProfitUSD.toFixed(2)}
                  <span className="block text-right text-xs font-semibold opacity-85">
                    ({toEur(result.monthlyProfitUSD)} / mois)
                  </span>
                </span>
              </div>

              {/* Encadré Break-Even exact */}
              <div className="mt-3 p-3 bg-white/80 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="font-bold text-slate-700 uppercase tracking-wide">
                  Seuils d&apos;équilibre exacts (Break-Even)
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

          <div className="mt-6 pt-4 border-t border-slate-200 space-y-2.5">
            <a
              href={formatAffiliateUrl(selectedAsic.affiliateUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl text-sm transition"
            >
              Voir le prix & revendeurs ({selectedAsic.name}) →
            </a>

            {!result.isProfitable && (
              <a
                href={formatAffiliateUrl(AFFILIATE_CONFIG.paraguayHostingUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-xs text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 p-3 rounded-xl border border-slate-300 transition"
              >
                Trop cher chez vous ? Hébergez cette machine au{' '}
                <strong>Paraguay (tarif ferme : $0.042/kWh)</strong> →
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Tableau comparatif rapide des pays */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-slate-800">
          Classement mondial ({coinConfig.name} —{' '}
          {tariffType === 'industrial' ? 'Tarif Industriel' : 'Tarif Résidentiel'})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 border-b">
              <tr>
                <th className="p-4">Pays</th>
                <th className="p-4">Tarif kWh</th>
                <th className="p-4">Cashflow / mois</th>
                <th className="p-4">Remboursée en</th>
                <th className="p-4 text-right">Fiche SEO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {countries
                .map((c) => {
                  const kwh =
                    tariffType === 'industrial' ? c.industrialKwhUSD : c.residentialKwhUSD;
                  return {
                    country: c,
                    kwh,
                    sim: calculateMiningProfitability(selectedAsic, kwh, quantity, liveNetwork, {
                      poolFeePercent,
                      isSoloMining,
                      useHeatRecovery,
                      heatingOffsetPercent: 70,
                      customHardwarePriceUSD: customHardwarePrice,
                    }),
                  };
                })
                .sort((a, b) => b.sim.monthlyProfitUSD - a.sim.monthlyProfitUSD)
                .map(({ country, kwh, sim }) => (
                  <tr
                    key={country.code}
                    onClick={() => handleCountryChange(country.code)}
                    className="hover:bg-slate-50 cursor-pointer transition"
                  >
                    <td className="p-4 font-medium text-slate-900">{country.name}</td>
                    <td className="p-4 font-mono text-slate-600">${kwh}</td>
                    <td
                      className={`p-4 font-mono font-bold ${
                        sim.isProfitable ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {sim.monthlyProfitUSD >= 0 ? '+' : ''}${sim.monthlyProfitUSD.toFixed(2)}{' '}
                      <span className="text-xs font-normal opacity-80">
                        ({toEur(sim.monthlyProfitUSD)})
                      </span>
                    </td>
                    <td className="p-4 font-mono text-xs text-slate-700">
                      {sim.roiDays ? `${sim.roiDays} jours` : 'Jamais'}
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        href={`/country/${country.code.toLowerCase()}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-blue-600 hover:underline font-medium"
                      >
                        Détails →
                      </Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}