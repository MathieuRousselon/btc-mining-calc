'use client';

import {useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';
import {analyticsReady, chooseAnalytics, measure, permitted} from '@/lib/measure';

export function Statistics() {
  const path=usePathname();
  const last=useRef('');
  const [status,setStatus]=useState('');
  useEffect(()=>{
    if(permitted() && last.current!==path){last.current=path;measure();}
  },[path]);
  if(!analyticsReady) return null;
  function choose(allow:boolean) {
    const before=permitted();
    const enabled=chooseAnalytics(allow);
    if(enabled && !before){last.current=path;measure();}
    window.dispatchEvent(new Event('audience-choice'));
    setStatus(enabled?'Mesure activée.':'Mesure désactivée.');
  }
  return <details className="audience-settings" onToggle={()=>setStatus(permitted()?'Mesure activée.':'Mesure désactivée.')}>
    <summary>Préférences de mesure d’audience</summary>
    <p>Avec votre accord, Umami Cloud reçoit les pages vues, modèles consultés, simulations et clics rémunérés, sans vos paramètres de calcul. Votre accord expire après 180 jours. Vous pouvez le retirer ici à tout moment. <a className="underline" href="/mentions-legales">En savoir plus</a></p>
    <button className="action" onClick={()=>choose(true)}>Accepter</button>{' '}
    <button className="action" onClick={()=>choose(false)}>Refuser ou retirer</button>
    <p role="status">{status}</p>
  </details>;
}

// Une carte doit rester visible pendant une seconde avant de compter comme consultée.
export function useCatalogViews() {
  const container=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=container.current;
    if(!root || !analyticsReady || !window.IntersectionObserver) return;
    const viewed=new Set<string>();
    const timers=new Map<Element,number>();
    function cancel(el:Element){window.clearTimeout(timers.get(el));timers.delete(el);}
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const el=entry.target;
        cancel(el);
        const machine=el.getAttribute('data-machine');
        if(!machine || viewed.has(machine) || entry.intersectionRatio<0.5 || !permitted())continue;
        timers.set(el,window.setTimeout(()=>{
          if(!document.hidden && el.isConnected && permitted() && !viewed.has(machine)){
            viewed.add(machine); measure('machine_consultee',{machine});
          }
          timers.delete(el);
        },1000));
      }
    },{threshold:0.5});
    function observe(){
      observer.disconnect();
      timers.forEach((_,el)=>cancel(el));
      root?.querySelectorAll('[data-machine]').forEach(el=>observer.observe(el));
    }
    const changes=new MutationObserver(observe);
    changes.observe(root,{childList:true});
    observe();
    const events=['audience-choice'];
    events.forEach(name=>window.addEventListener(name,observe));
    return ()=>{events.forEach(name=>window.removeEventListener(name,observe));changes.disconnect();observer.disconnect();timers.forEach((_,el)=>cancel(el));};
  },[]);
  return container;
}
