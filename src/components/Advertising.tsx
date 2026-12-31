'use client';

import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {chooseAnalytics} from '@/lib/measure';
import Script from 'next/script';
import {adsReady,allowGoogle,client,slots,type Consent} from '@/config/ads';

declare global {
  interface Window {
    __tcfapi?: (cmd:string,version:number,callback:(data:Consent,ok:boolean)=>void,id?:number)=>void;
    adsbygoogle?: Record<string,never>[];
  }
}

export function ManageAds(){
  if(!adsReady)return null;
  return <button type="button" onClick={()=>window.__tcfapi?.('displayConsentUi',2,()=>{})}>Gérer mes consentements</button>;
}

function AdUnit({slot}:{slot:string}){
  const element=useRef<HTMLModElement>(null);
  useEffect(()=>{
    const unit=element.current;
    if(!unit || unit.dataset.requested)return;
    unit.dataset.requested='1';
    try{(window.adsbygoogle??=[]).push({});}catch{unit.hidden=true;}
  },[]);
  return <aside aria-label="Publicité" className="wrap sponsored-slot">
    <small>Publicité</small>
    <ins ref={element} className="adsbygoogle" style={{display:'block'}}
      data-ad-client={client} data-ad-slot={slot} data-ad-format="horizontal" data-full-width-responsive="true"/>
  </aside>;
}

export default function Advertising(){
  const path=usePathname();
  const slot=path==='/'||path==='/materiel'?slots[path]:null;
  const [allowed,setAllowed]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    if(!adsReady || !ready)return;
    if(!window.__tcfapi) return;
    let active=true, listener:number|undefined;
    window.__tcfapi('addEventListener',2,(data,ok)=>{
      if(!active)return;
      listener=data?.listenerId??listener;
      const accepted=ok && allowGoogle(data);
      setAllowed(accepted);
      if(data?.eventStatus==='useractioncomplete' && !accepted){
        if(!data.purpose?.consents?.[1]) chooseAnalytics(false);
        // Une balise tierce déjà exécutée ne peut pas être déchargée par React.
        if(window.adsbygoogle) window.location.reload();
      }
    });
    return ()=>{
      active=false;
      if(listener!==undefined)window.__tcfapi?.('removeEventListener',2,()=>{},listener);
    };
  },[ready]);
  if(!adsReady)return null;
  return <>
    <Script id="inmobi-cmp" src="/inmobi-cmp.js" onReady={()=>setReady(true)}/>
    {allowed && slot && <>
      <Script src={'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+client}
        crossOrigin="anonymous" onReady={()=>setLoaded(true)}/>
      {loaded && <AdUnit key={path} slot={slot}/>}
    </>}
  </>;
}
