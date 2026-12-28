'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

function preferences(currency: string, rate: number, dark: boolean, switchCurrency: () => void, switchTheme: () => void) {
  const factor = currency === 'EUR' ? rate : 1;
  const unit = currency === 'EUR' ? '€' : '$';
  const amount = (usd: number, digits = 2) => (usd*factor).toLocaleString('fr-FR',{
    style:'currency',currency,currencyDisplay:'narrowSymbol',
    ...(usd && Math.abs(usd*factor)<10**-digits ? {maximumSignificantDigits:4} :
      {minimumFractionDigits:digits,maximumFractionDigits:digits})
  });
  return {currency,unit,factor,rate,dark,amount,switchCurrency,switchTheme};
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
  const [rate,setRate] = useState(0);
  const [dark,setDark] = useState(false);
  const [warning,setWarning] = useState('');
  function save(key:string,value:string) {
    try { localStorage.setItem(key,value); } catch { /* Stockage facultatif */ }
  }
  useEffect(()=>{
    let active=true;
    async function init(){
      let theme=null, preferred=null;
      try { theme=localStorage.getItem('mc-theme'); preferred=localStorage.getItem('mc-money'); } catch {}
      const night=theme ? theme==='dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.classList.toggle('dark',night);
      setDark(night);
      try {
        const response=await fetch('/api/network');
        if(!response.ok) throw Error();
        const data=await response.json();
        const fx=data.btcPriceEUR/data.btcPriceUSD;
        if(!Number.isFinite(fx)||fx<=0) throw Error();
        if(active){setRate(fx); if(preferred==='EUR') setCurrency('EUR');}
      } catch { if(active) setWarning('Conversion EUR indisponible. Montants en USD.'); }
    }
    void init();
    return ()=>{active=false;};
  },[]);
  const value=preferences(currency,rate,dark,()=>{
    if(!rate) return;
    const next=currency==='USD'?'EUR':'USD';
    setCurrency(next);save('mc-money',next);
  },()=>{
    document.documentElement.classList.toggle('dark',!dark);
    setDark(!dark);save('mc-theme',dark?'light':'dark');
  });
  return <Context.Provider value={value}>{warning && <p className="text-center text-sm" role="status">{warning}</p>}{children}</Context.Provider>;
}
