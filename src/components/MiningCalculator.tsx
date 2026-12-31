'use client';

import Usefulness from './Usefulness';
import Offers from './Offers';
import {measure, permitted} from '@/lib/measure';
import { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { AsicMiner, CoinId, CountryData, NetworkData, TariffType } from '@/types/mining';
import { COINS } from '@/data/coins';
import { calculateMiningProfitability } from '@/lib/calculator';
import AmountInput from './AmountInput';
import { SITE_CONFIG } from '@/config/brand';
import { useMoney } from './Preferences';
import { Bitcoin, Cpu, Globe2, Zap, Settings2, Copy, ChevronDown, Wallet, Clock3, Gauge, TrendingUp, Receipt, ArrowUpRight, CircleHelp } from 'lucide-react';
import dynamic from 'next/dynamic';
const WorldMap = dynamic(()=>import('./WorldMap'),{loading:()=> <p>Chargement de la carte…</p>});
import FranceEnergySimulator from './FranceEnergySimulator';
import { validBudget, estimateDaysUntilHalving2028, classifyRoi, calculatePoolFeeSavingsUSD } from '@/lib/miningMath';

interface Props {
  asics: AsicMiner[];
  countries: CountryData[];
  network: NetworkData;
  view: 'home'|'map'|'advanced';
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

export default function MiningCalculator(props:Omit<Props,'network'>&{network:NetworkData|null}){
  const {network}=useMoney();
  const current=network??props.network;
  if(!current)return <section className="wrap page"><h2>Réseau indisponible</h2>
    <p role="status">Les calculs sont suspendus faute de données Bitcoin vérifiables. Nouvel essai automatique dans une minute.</p>
    <Link href="/outils">Saisir vos hypothèses manuellement</Link> · <Link href="/materiel">Voir le matériel</Link></section>;
  return <Calculator {...props} network={current}/>;
}

function Calculator({ asics, countries, network:liveNetwork, view }: Props) {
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
  const [legalOnly,setLegalOnly]=useState(false);
  const [positive,setPositive]=useState(false);
  const {amount,unit,factor,currency,now,offline}=useMoney();
  const map=view==='map';


  const [months, setMonths] = useState(6);
  const [rate, setRate] = useState(0);
  const [efficiency, setEfficiency] = useState(80);
  const [share, setShare] = useState('');

  const [hoursPerDay, setHours] = useState(24);
  const usdToEur = liveNetwork.btcPriceEUR / liveNetwork.btcPriceUSD;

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
      if (raw !== null && (!raw.trim() || !Number.isFinite(value) || value<0 || value>max)) return NaN;
      return raw && Number.isFinite(value) && value >= 0 && value <= max ? value : fallback;
    };
    const industrial = query.get('tariff') === 'industrial';
    const restore = setTimeout(() => {
      if (country) setSelectedCountryCode(country.code);
      const model=machine??asics.find(m=>m.coin===query.get('coin')?.toUpperCase())??asics[0];
      setSelectedCoin(model.coin);
      setSelectedAsicId(model.id);
      setCustomHardwarePrice(number('hw',model.priceUSD,1e9));
      setTariffType(industrial ? 'industrial' : 'residential');
      const local = country ?? countries[0];
      setCustomKwhPrice(number('kwh', industrial ? local.industrialKwhUSD : local.residentialKwhUSD, 100));
      setQuantity(number('qty', 1, 50));
      setPoolMode(query.get('mode') === 'solo' ? 'solo' : query.get('mode') === 'zero' ? 'zero' : 'standard');
      setPoolFeePercent(['zero','solo'].includes(query.get('mode') || '') ? 0 : number('fee', 1.5, 10));
      setUseHeatRecovery(query.get('heat') === '1');
      setHours(number('hours', 24, 24));
      setMonths(number('months', 6, 12));
      setRate(number('rate', 0, 100));
      setEfficiency(number('eff', 80, 100));
    }, 0);
    return ()=>clearTimeout(restore);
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
  const quoteTime = liveNetwork.quoteTimes[selectedCoin];
  const timestamp=quoteTime ? new Date(quoteTime).toISOString().slice(0,16).replace('T',' ')+' UTC' : 'cours de référence non daté';
  const source = selectedCoin === 'BTC' ? liveNetwork.btcSource : quoteTime?'CoinGecko':'Référence du simulateur';
  const cached=offline||!!(quoteTime && now-quoteTime>=300000);
  const isCoinLive=!!quoteTime && !cached && liveNetwork.liveStatus[selectedCoin];
  const status=!quoteTime?'Estimation sans cours daté':cached?'En cache':isCoinLive?'Relevé':'Estimation partielle';
  const stamp=quoteTime??liveNetwork.sampledAt;
  const label=new Date(stamp).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Paris'});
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
  const valid = hoursPerDay >= 0.01 && hoursPerDay <= 24 && (!useHeatRecovery || (months>=0 && months<=12 && rate>=0 && rate<=100 && efficiency>=0 && efficiency<=100)) && validBudget(customHardwarePrice, poolFeePercent, quantity, customKwhPrice);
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
    if(view==='home') history.replaceState(null, '', url);
    try { await navigator.clipboard.writeText(url.href); setShare('Lien copié'); }
    catch { setShare(url.href); }
  };

  const copyRecord=async()=>{
    if(!result)return;
    const record=[
      SITE_CONFIG.name+' · Simulation du '+new Date().toISOString(),
      selectedCountry.name+' · '+quantity+' × '+selectedAsic.name+' · '+hoursPerDay+' h/j',
      status+' · '+source+' · '+timestamp,
      'Solde mensuel hors achat · '+amount(result.monthlyProfitUSD),
      'Année 1 après achat · '+amount(result.netProfitAfter1YearUSD),
      'Valeurs exactes du calcul (montants de base en USD)',
      JSON.stringify({
        currency,factor,tariffType,mode:poolMode,quantity,machine:selectedAsic,customKwhPrice,options,
        heat:{months,efficiency,rateEUR:rate},network:liveNetwork,result
      },null,2)
    ].join('\n');
    try{await navigator.clipboard.writeText(record);setShare('Copie datée enregistrée dans le presse-papiers');}
    catch{setShare(record);}
  };
  // Un changement volontaire suivi d'un résultat valide, jamais le rendu initial ou le rafraîchissement des cours.
  const [revision,setRevision]=useState(0);
  const measured=useRef(0);
  useEffect(()=>{
    if(!valid || revision===measured.current || !permitted()) return;
    function cancel(){if(!permitted())measured.current=revision;}
    window.addEventListener('audience-choice',cancel);
    const timer=setTimeout(()=>{
      if(measured.current===revision)return;
      measured.current=revision;
      measure('simulation',{machine:selectedAsic.id});
    },900);
    return ()=>{clearTimeout(timer);window.removeEventListener('audience-choice',cancel);};
  },[revision, valid, selectedAsic.id]);

  const totalWatts = selectedAsic.powerWatts * quantity;


  const market=<div className="quote" aria-live="polite" aria-atomic="true" title={source+' · '+timestamp}>
    <span className="coin">{selectedCoin==='BTC'?<Bitcoin size={15}/>:selectedCoin[0]}</span>
    <b>{selectedCoin}</b> {amount(liveNetwork.prices[selectedCoin],liveNetwork.prices[selectedCoin]<1?6:2)}
    <small>{status} · {source} · {!quoteTime&&'calcul du '}{label} Paris</small>
  </div>;
  const countrySelect=<label><span><Globe2/>Pays</span>
    <select value={selectedCountryCode} onChange={e=>handleCountryChange(e.target.value)}>
      {[...countries].sort((a,b)=>a.name.localeCompare(b.name,'fr')).map(c=><option key={c.code} value={c.code}>{c.name}</option>)}
    </select></label>;
  const machineSelect=<label><span><Cpu/>Matériel</span><select value={selectedAsicId} onChange={e=>handleAsicChange(e.target.value)}>
    {availableAsics.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>;
  const coinSelect=<label><span><Bitcoin/>Cryptomonnaie</span>
    <select value={selectedCoin} onChange={e=>handleCoinChange(e.target.value as CoinId)}>
      {Object.values(COINS).map(c=><option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
    </select></label>;
  const tariff=<label><span>Profil électrique</span><select value={tariffType} onChange={e=>handleTariffChange(e.target.value as TariffType)}>
    <option value="residential">Résidentiel</option><option value="industrial">Industriel</option></select></label>;
  function field(label:string,value:number,set:(n:number)=>void,suffix:string,max:number,min=0,scale=1,step='any'){
    return <label><span>{label}</span><div className="number">
      {suffix.includes(unit)?<AmountInput aria-label={label+' '+suffix} required
        aria-invalid={!Number.isFinite(value)||value<min||value>max} scale={scale}
        value={value} digits={suffix.includes('/kWh')?5:2} onValue={set}/>:
        <input type="number" inputMode={step==='1'?'numeric':'decimal'} step={step} min={min} max={max} required aria-label={label+' '+suffix}
          value={Number.isFinite(value)?value:''} onChange={e=>set(e.target.valueAsNumber)}/>}
      <small>{suffix}</small></div></label>;
  }
  const advanced=<details className="fold" open={view==='advanced'||undefined}>
    <summary><Settings2/>Paramètres avancés<ChevronDown/></summary>
    <div className="stack">
      <div className="pair">{tariff}{field('Fonctionnement',hoursPerDay,setHours,'h/j',24,0.01)}</div>
      <div className="pair"><label><span>Mode de minage</span><select value={poolMode} onChange={e=>handlePoolModeChange(e.target.value as PoolMode)}>
        <option value="standard">Avec commission</option><option value="zero">Sans commission</option><option value="solo">Solo</option>
      </select></label>{poolMode==='standard' && field('Frais de pool',poolFeePercent,setPoolFeePercent,'%',10)}</div>
      <label className="check"><input type="checkbox" checked={useHeatRecovery} onChange={e=>setUseHeatRecovery(e.target.checked)}/>Récupération de chaleur</label>
      {useHeatRecovery && <>
        <div className="pair">{field('Chauffage',months,setMonths,'mois/an',12)}{field('Part utile',efficiency,setEfficiency,'%',100)}</div>
        {field('Coût du chauffage remplacé',rate,setRate,unit+'/kWh',100,0,factor/usdToEur)}
        <small>La chaleur valorisée réduit le coût net estimé, sans diminuer les kWh consommés.</small>
      </>}
      {selectedCountryCode==='FR' && tariffType==='residential' && <details><summary>Contrats EDF et surplus solaire<ChevronDown/></summary>
        <FranceEnergySimulator onApply={(price,h)=>{setCustomKwhPrice(price/usdToEur);setHours(h);}}/></details>}
    </div>
  </details>;
  const controls=<section className="panel stack" onChangeCapture={()=>{if(permitted()) setRevision(n=>n+1);}}>
    <h2>Votre installation</h2>
    <div className="pair">{coinSelect}{countrySelect}</div>
    {machineSelect}
    <Offers machine={selectedAsic}/>
    <div className="spec">{selectedAsic.hashrate.toLocaleString('fr-FR')} {coinConfig.hashrateUnit} <span>·</span> {selectedAsic.powerWatts.toLocaleString('fr-FR')} W <span>·</span> {coinConfig.algorithm}
      <Link href="/materiel">Comparer <ArrowUpRight/></Link>
    </div>
    {field('Prix de l’électricité',customKwhPrice,setCustomKwhPrice,unit+'/kWh',100,0,factor)}
    <div className="pair price">{field('Budget par machine',customHardwarePrice,setCustomHardwarePrice,unit,1e9,0,factor)}
      {field('Quantité',quantity,setQuantity,'',50,1,1,'1')}</div>
    {selectedCountry.legalStatus!=='legal' && <p className="caution">Restrictions signalées. Vérifiez la réglementation locale.</p>}
    {selectedAsic.id.startsWith('rig-')||selectedAsic.id==='ryzen-9-7950x'
      ? <small>Budget indicatif. {selectedAsic.id.startsWith('rig-')&&'Consommation des six cartes seules, hors plateforme.'} <Link className="underline" href="/sources#budgets">Méthode</Link></small>
      : null}
    {advanced}
  </section>;
  const params=simulation(selectedCountryCode,customKwhPrice);
  const month=30.4375;
  const energy=totalWatts*hoursPerDay/1000;
  const days=estimateDaysUntilHalving2028(liveNetwork.blockHeight);
  const dca='/outils?hw='+customHardwarePrice*quantity+'&hashrate='+selectedAsic.hashrate*quantity*hoursPerDay/24+'&watts='+totalWatts*hoursPerDay/24+'&fee='+poolFeePercent+'&kwh='+customKwhPrice;
  const details=result && <details className="fold">
    <summary><Receipt/>Détails du calcul<ChevronDown/></summary>
    <div className="stack">
      <small>{source} · {timestamp} · {isCoinLive?'Dernier relevé disponible':'Données partielles ou estimées'}</small>
      <p>Production après frais · {result.dailyCoins.toFixed(8)} {selectedCoin}/j {result.dailySecondaryCoins!==undefined && <>+ {result.dailySecondaryCoins.toFixed(5)} DOGE à {amount(liveNetwork.dogePriceUSD,4)}</>}</p>
      <p>Récompense · {currentBlockReward} {selectedCoin} par bloc. Frais de transaction exclus.</p>
      {coinConfig.calcMode==='networkHashrate'?<p>Débit réseau · {formatCompactExact(liveNetwork.networkHashrates[selectedCoin]??0)}H/s</p>:<p>Difficulté · {formatCompactExact(liveNetwork.difficulties[selectedCoin])}</p>}
      {selectedCoin==='BTC' && <p>Réseau · {liveNetwork.networkHashrateEH.toFixed(2)} EH/s. {liveNetwork.remainingBlocks>0 && <>Ajustement estimé dans {liveNetwork.remainingBlocks} blocs ({liveNetwork.difficultyChangePercent.toFixed(2)} %).</>}</p>}
      <p>Production brute estimée = débit en unités de base × secondes actives × récompense ÷ {coinConfig.calcMode==='networkHashrate'?'débit réseau × 2 blocs par seconde':'(difficulté × facteur du protocole)'}. Pour Litecoin, la rémunération DOGE est ajoutée.</p>
      <p>Revenu brut · {amount(result.grossRevenueUSD)}/j. Commission de {poolFeePercent} % · {amount(result.grossRevenueUSD-result.dailyRevenueUSD,4)}/j.</p>
      {savings>0 && <p>Coût des commissions sur six mois · {amount(savings)}</p>}
      <p>Électricité · {energy.toFixed(3)} kWh/j × {amount(customKwhPrice,5)} = {amount(result.dailyPowerCostUSD)}/j.</p>
      <p>Solde mensuel = (revenu après frais − électricité + chaleur valorisée) × 30,4375 jours.</p>
      <p>Seuil de cours · {amount(result.breakEvenCoinPriceUSD)} par {selectedCoin}. Coût net d’électricité · {amount(result.effectiveDailyPowerCostUSD*month)}/mois.</p>
      <p>Achat · {amount(result.totalHardwareCostUSD)}. Année 1 après achat (365 jours) · {amount(result.netProfitAfter1YearUSD)}.</p>
      <button className="action" onClick={copyRecord}>Copier le relevé daté</button>
      <small>Hypothèses constantes, hors entretien, pannes, revente et fiscalité. Le délai statique divise le prix du matériel par le solde journalier.</small>
      {selectedCoin==='BTC' && <Link className="accent" href={dca}>Comparer avec l’achat de BTC et intégrer le halving (hors chauffage) →</Link>}
    </div>
  </details>;
  const results=!result ? <section role="alert" className="panel">Corrigez les champs signalés. Quantité de 1 à 50, prix positifs ou nuls, frais de 0 à 10 % et horaires de 0,01 à 24 h.</section> :
    <section className="panel summary">
      <div className="net">
        <svg aria-hidden="true" viewBox="0 0 300 180" preserveAspectRatio="none">
          {Array.from({length:22},(_,i)=><path key={i} d={'M0 '+(200+i*4)+' C 130 '+(140-i*7)+', 170 '+(240-i*3)+', 320 '+(5+i*7)}/>)}
        </svg>
        <div>{result.monthlyProfitUSD<0?'Perte mensuelle estimée · hors achat':'Solde mensuel hors achat'}</div>
        <output aria-live="polite">{amount(result.monthlyProfitUSD)}</output>
        <small>{amount(result.dailyProfitUSD)} / jour · {amount(result.yearlyProfitUSD)} / an hors achat</small>
      </div>
      <div className="body">
        {isSoloMining && <p className="caution">Sans bloc, la facture reste de {amount(result.dailyPowerCostUSD*month)}. Chance mensuelle de trouver un bloc · {(-Math.expm1(-result.expectedBlocksPerDay*month)*100).toPrecision(3)} %. Moyenne · {result.soloBlockDays?.toLocaleString('fr-FR')} jours.
          {selectedCoin==='BTC' && <> Probabilité par bloc · {(Math.min(1,selectedAsic.hashrate*quantity*1e12*600/(liveNetwork.difficulty*2**32))).toExponential(3)}.</>}</p>}
        <dl className="stats">
          <div><dt><TrendingUp/>Revenus après frais</dt><dd>{amount(result.dailyRevenueUSD*month)}</dd></div>
          <div><dt><Zap/>Facture électrique</dt><dd>{amount(result.dailyPowerCostUSD*month)}</dd></div>
          {useHeatRecovery && <div><dt><Wallet/>Chaleur valorisée</dt><dd>{amount((result.dailyPowerCostUSD-result.effectiveDailyPowerCostUSD)*month)}</dd></div>}
          <div><dt><Clock3/>Amortissement estimé</dt><dd>{customHardwarePrice===0?'Sans achat':result.roiDays?result.roiDays.toLocaleString('fr-FR')+' jours':'Non atteint'}</dd></div>
          <div><dt><Gauge/>Seuil de rentabilité <span className="hint" tabIndex={0}><CircleHelp/><span role="tooltip">Prix maximal du kWh pour couvrir le coût de fonctionnement.</span></span></dt><dd>{amount(result.breakEvenKwhUSD,4)}/kWh</dd></div>
        </dl>
        {result.roiDays && result.roiDays>1460 ? <small>{classifyRoi(result.roiDays).label}</small>:null}
        {selectedCoin==='BTC' && result.roiDays && result.roiDays>days && days>0 ? <Link className="accent" href={dca}>Halving prévu avant amortissement →</Link>:null}
        {details}
        {!map && <Usefulness key={params} simulation={params}/>}
      </div>
    </section>;
  const list=map && valid ? countries.map(c=>{
    const price=c.code===selectedCountryCode?customKwhPrice:tariffType==='industrial'?c.industrialKwhUSD:c.residentialKwhUSD;
    return {c,price,profit:calculateMiningProfitability(selectedAsic,price,quantity,liveNetwork,options).monthlyProfitUSD};
  }).filter(({c,profit})=>(!legalOnly||c.legalStatus==='legal')&&(!positive||profit>0)&&
    (c.name+' '+c.code).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(countrySearch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()))
    .sort((a,b)=>b.profit-a.profit||a.c.name.localeCompare(b.c.name,'fr')):[];
  if(map) return <main className="wrap page stack">
    <div className="heading"><h1>Carte mondiale</h1>{market}</div>
    <section className="panel stack">
      <div className="filters">{coinSelect}{machineSelect}{tariff}{countrySelect}</div>
      {valid && <WorldMap countries={countries} selectedAsic={selectedAsic} network={liveNetwork} selectedPrice={customKwhPrice}
        quantity={quantity} options={options} selectedCode={selectedCountryCode} tariffType={tariffType} onSelectCountry={handleCountryChange}/>}
      {valid && <div className="heading"><b>{selectedCountry.name} · {amount(customKwhPrice,5)}/kWh · {amount(result!.monthlyProfitUSD)}/mois</b>
        <Link className="accent" href={'/pays/'+selectedCountryCode.toLowerCase()+'?'+params}>Voir la fiche →</Link></div>}
      {field('Quantité',quantity,setQuantity,'',50,1,1,'1')}
      {advanced}
    </section>
    <section className="panel stack"><h2>Classement · {list.length} pays</h2>
      <div className="filters"><input aria-label="Rechercher un pays" type="search" placeholder="Rechercher un pays" value={countrySearch} onChange={e=>setCountrySearch(e.target.value)}/>
      <label className="check"><input type="checkbox" checked={positive} onChange={e=>setPositive(e.target.checked)}/>Rentables</label>
      <label className="check"><input type="checkbox" checked={legalOnly} onChange={e=>setLegalOnly(e.target.checked)}/>Sans restriction signalée</label></div>
      <small>{quantity} × {selectedAsic.name} · {hoursPerDay} h/j. Restrictions indicatives à vérifier localement.</small>
      {list.slice(0,showAllCountries?undefined:10).map(({c,price,profit},i)=><Link className="ranking" key={c.code} prefetch={false} href={'/pays/'+c.code.toLowerCase()+'?'+simulation(c.code,price)}>
        <b>{i+1}. {c.name}{c.legalStatus!=='legal' && <small className="caution"> · Restrictions possibles</small>}</b>
        <span>{amount(price,5)}/kWh</span><strong>{amount(profit)}/mois</strong><ArrowUpRight/></Link>)}
      {list.length>10 && <button className="action" onClick={()=>setShowAllCountries(!showAllCountries)}>{showAllCountries?'Voir les 10 premiers':'Voir tous les pays'}</button>}
      {valid?<Link className="accent" href={'/?'+params}>Reprendre dans le simulateur →</Link>:<p role="alert">Vérifiez les paramètres de la simulation.</p>}
    </section></main>;
  return <div id="calcul" className={view==="home"?"wrap page":undefined}>
    <div className="heading">{view==='home'?<h1>Simulateur de minage</h1>:<h2>Simulation avancée</h2>}{market}</div>
    <div className="workspace">{controls}{results}</div>
    <div className="below">
      {valid&&<Link href={'/carte?'+params}><Globe2/>Comparer les pays</Link>}
      <button disabled={!valid} onClick={copySimulation}><Copy/>Partager mes paramètres</button>
    </div>
    <small>Le lien actualise les cours et la difficulté à l’ouverture. Pour conserver les chiffres, copiez le relevé daté dans les détails.</small>
    <p role="status" className="break-all whitespace-pre-wrap">{share}</p>
  </div>;
}
