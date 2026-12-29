'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Moon, Sun, Menu, X, Pickaxe } from 'lucide-react';
import { useState } from 'react';
import { SITE_CONFIG } from '@/config/brand';
import { useMoney } from './Preferences';

const links=[['/','Simulateur'],['/carte','Carte mondiale'],['/materiel','Matériel'],['/outils','Outils'],['/solo','Solo']];
export default function Navbar(){
  const path=usePathname();
  const [open,setOpen]=useState(false);
  const {dark,currency,rate,switchTheme,switchCurrency}=useMoney();
  return <header className="mast" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);document.getElementById('menu')?.focus();}}}>
    <div className="wrap bar">
      <Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} href="/" className="logo" onClick={()=>setOpen(false)}><i><Pickaxe size={21}/></i>{SITE_CONFIG.shortName}</Link>
      <nav id="mainnav" className={open?'expanded':''} aria-label="Navigation principale">
        {links.map(([href,title])=><Link prefetch={process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify' ? false : null} key={href} href={href} aria-current={path===href?'page':undefined} onClick={()=>setOpen(false)}>{title}</Link>)}
      </nav>
      <div className="actions">
        <button title="Changer de devise" aria-label="Changer de devise EUR ou USD" className="switch" disabled={!rate} onClick={switchCurrency}>{currency}</button>
        <button aria-label={dark?'Mode clair':'Mode sombre'} onClick={switchTheme}>{dark?<Sun/>:<Moon/>}</button>
        <button id="menu" aria-label="Menu" aria-expanded={open} aria-controls="mainnav" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
      </div>
    </div>
  </header>;
}
