'use client';
import {COINS} from '@/data/coins';
import type {NetworkData} from '@/types/mining';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

function preferences(network:NetworkData|null,offline:boolean, now:number,currency: string, rate: number, dark: boolean, switchCurrency: () => void, switchTheme: () => void) {
  const factor = currency === 'EUR' ? rate : 1;
  const unit = currency === 'EUR' ? '€' : '$';
  const amount = (usd: number, digits = 2) => (usd*factor).toLocaleString('fr-FR',{
    style:'currency',currency,currencyDisplay:'narrowSymbol',
    ...(usd && Math.abs(usd*factor)<10**-digits ? {maximumSignificantDigits:4} :
      {minimumFractionDigits:digits,maximumFractionDigits:digits})
  });
  return {network,offline,now,currency,unit,factor,rate,dark,amount,switchCurrency,switchTheme};
}

const Context = createContext<ReturnType<typeof preferences> | null>(null);
export function useMoney() {
  const prefs = useContext(Context);
  if (!prefs) throw new Error('Préférences indisponibles');
  return prefs;
}
export function Money({usd,digits}:{usd:number;digits?:number}) {
  return <>{useMoney().amount(usd,digits)}</>;
}

export function Preferences({children}:{children:ReactNode}) {
  const [currency,setCurrency] = useState('USD');
  const [network,setNetwork]=useState<NetworkData|null>(null);
  const [now,setNow]=useState(0);
  const rate=network?network.btcPriceEUR/network.btcPriceUSD:0;
  const [dark,setDark] = useState(false);
  const [warning,setWarning] = useState('');
  function save(key:string,value:string) {
    try { localStorage.setItem(key,value); } catch { /* Stockage facultatif */ }
  }
  useEffect(()=>{
    let active=true;
    let preferred:string|null=null;
    let pending=false;
    async function refresh(){
      if(pending) return;
      pending=true;
      setNow(Date.now());
      try{
        const response=await fetch('/api/network',{signal:AbortSignal.timeout(12000)});
        if(!response.ok) throw Error();
        const data:NetworkData=await response.json();
        if(!([data.btcPriceUSD,data.btcPriceEUR,data.sampledAt,data.quoteTimes?.BTC,data.networkHashrateEH,
              data.dogePriceUSD,data.dogeDifficulty,data.difficulty,data.blockHeight,data.blockReward].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0) &&
          data.btcPriceUSD===data.prices.BTC && data.btcPriceEUR/data.btcPriceUSD>0 &&
          data.difficulties?.BTC>0 && data.liveStatus && data.blockRewards && data.networkHashrates?.ALPH &&
          Object.values(COINS).every(({id})=>[data.prices[id],data.difficulties[id],data.blockRewards[id]].every(x=>Number.isFinite(x)&&x>0)))) throw Error();
        if(!active)return;
        setNetwork(prev=>prev && (prev.sampledAt>data.sampledAt || prev.quoteTimes.BTC!>data.quoteTimes.BTC!)?prev:data);
        setWarning('');
        if(preferred==='EUR')setCurrency('EUR');
        preferred=null;
      }catch{
        if(active)setWarning('Actualisation indisponible. Vérifiez la date des données affichées.');
      }finally{if(active)setNow(Date.now());pending=false;}
    }
    async function init(){
      let theme=null;
      try { theme=localStorage.getItem('mc-theme'); preferred=localStorage.getItem('mc-money'); } catch {}
      const night=theme ? theme==='dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.classList.toggle('dark',night);
      setDark(night);
      setNow(Date.now());
      await refresh();
    }
    void init();
    const timer=setInterval(()=>{
      // Les pages documentaires n'affichent pas de cours en temps réel.
      if (!['/mentions-legales','/sources','/securite','/api-docs','/maintenance'].includes(location.pathname)) resume();
    },60000);
    function resume(){if(!document.hidden)void refresh();}
    document.addEventListener('visibilitychange',resume);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',resume);};
  },[]);
  const value=preferences(network,!!warning,now,currency,rate,dark,()=>{
    if(!rate) return;
    const next=currency==='USD'?'EUR':'USD';
    setCurrency(next);save('mc-money',next);
  },()=>{
    document.documentElement.classList.toggle('dark',!dark);
    setDark(!dark);save('mc-theme',dark?'light':'dark');
  });
  return <Context.Provider value={value}>{warning && <p className="text-center text-sm" role="status">{warning}</p>}{children}</Context.Provider>;
}
