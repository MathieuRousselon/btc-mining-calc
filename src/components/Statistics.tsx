'use client';

import {useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {usePathname} from 'next/navigation';
import {analyticsReady, choice, chooseAnalytics, measure, permitted} from '@/lib/measure';

function subscribe(refresh:()=>void){
  window.addEventListener('storage',refresh);
  window.addEventListener('audience-choice',refresh);
  return ()=>{
    window.removeEventListener('storage',refresh);
    window.removeEventListener('audience-choice',refresh);
  };
}

export function Statistics(){
  const path=usePathname();
  const consent=useSyncExternalStore(subscribe,choice,()=>null);
  const last=useRef('');
  const [open,setOpen]=useState(false);
  useEffect(()=>{
    if(consent!=='yes'){last.current='';return;}
    if(last.current!==path){last.current=path;measure();}
    const used=new Set<string>();
    function useTool(event:Event){
      if(!(event.target instanceof Element) || !event.target.matches('input,select') ||
          !event.target.closest('#contenu') || event.target.closest('dialog,.usefulness'))return;
      const tool=document.querySelector<HTMLElement>('[data-tool]')?.dataset.tool ||
        (path==='/'?'simulateur':path.slice(1));
      if(!used.has(tool)){used.add(tool);measure('outil_utilise',{outil:tool});}
    }
    document.addEventListener('change',useTool);
    return ()=>document.removeEventListener('change',useTool);
  },[path,consent]);
  if(!analyticsReady || consent===null)return null;
  function choose(allow:boolean){
    chooseAnalytics(allow);
    setOpen(false);
  }
  return <section className="audience-settings" aria-label="Mesure d’audience">
    {consent==='ask'||open ? <>
      <p>Autoriser les statistiques facultatives avec Umami Cloud ? Elles couvrent les visites, pays, appareils, sources, pages, outils, machines, simulations et demandes de pool. Aucun montant ni commentaire n’est envoyé à Umami. Choix valable 180 jours, modifiable ici. <a className="underline" href="/mentions-legales">En savoir plus</a></p>
      <button type="button" className="action" onClick={()=>choose(true)}>Accepter</button>{' '}
      <button type="button" className="action" onClick={()=>choose(false)}>Refuser ou retirer</button>
    </> : <button type="button" className="underline" onClick={()=>setOpen(true)}>Statistiques {consent==='yes'?'activées':'désactivées'} · Modifier mon choix</button>}
  </section>;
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
