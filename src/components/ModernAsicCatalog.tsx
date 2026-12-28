"use client";

import {useState} from 'react';
import Link from 'next/link';
import {Cpu, ArrowUpRight} from 'lucide-react';
import machines from '@/data/asics.json';
import {MODERN_ASICS_SHA256} from '@/data/asicsModern';
import {COINS} from '@/data/coins';
import type {CoinId} from '@/types/mining';
import {Money} from './Preferences';

const sources:Record<string,string> = {
  'bitaxe-gamma':'buy/bitaxe',
  'antminer-s23':'miners/bitmain/antminer-s23-318th',
  'avalon-nano-3s':'miners/canaan/avalon-nano-3S',
  'avalon-a16':'miners/compare/canaan--a16-282t%2Ccanaan--avalon-nano-3S'
};
function specs(m:typeof machines[number]){
  const unit=COINS[m.coin as CoinId].hashrateUnit;
  const date=MODERN_ASICS_SHA256.find(a=>a.id===m.id)?.verifiedAt;
  const url=sources[m.id]?'https://www.asicminervalue.com/'+sources[m.id]:m.affiliateUrl;
  return {
    Puissance:m.hashrate.toLocaleString('fr-FR')+' '+unit,
    Consommation:m.powerWatts.toLocaleString('fr-FR')+' W',
    Rendement:(m.powerWatts/m.hashrate).toLocaleString('fr-FR',{maximumSignificantDigits:4})+' J/'+unit.split('/')[0],
    Bruit:m.noiseDb==null?'Non renseigné':m.noiseDb+' dB',
    Prix:date?<span><Money usd={m.priceUSD}/> · <a className="underline" href={url} target="_blank" rel="noopener noreferrer" title="ASIC Miner Value">{date.split('-').reverse().join('/')}</a></span>:'Non vérifié'
  };
}

export default function Catalog(){
  const [query,search]=useState('');
  const [coin,filter]=useState('');
  const [limit,power]=useState('');
  const [noise,setNoise]=useState('');
  const [category,setCategory]=useState('');
  const [ids,select]=useState<string[]>([]);
  const selected=machines.filter(m=>ids.includes(m.id));
  const result=machines.filter(m=>(!coin||coin===m.coin)&&(!limit||m.powerWatts<=Number(limit))
    &&(!noise||(m.noiseDb!=null&&m.noiseDb<=Number(noise)))
    &&(!category||category===(m.powerWatts>1000?'industrial':m.powerWatts>100?'home':'mini'))
    &&(m.manufacturer+' '+m.name).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className="filters">
      <label>Rechercher<input type="search" placeholder="Modèle ou fabricant" value={query} onChange={e=>search(e.target.value)}/></label>
      <label>Cryptomonnaie<select value={coin} onChange={e=>filter(e.target.value)}><option value="">Toutes</option>
        {[...new Set(machines.map(m=>m.coin))].map(id=><option key={id}>{id}</option>)}</select></label>
      <label>Consommation maximale (W)<input type="number" min="0" placeholder="Sans limite" value={limit} onChange={e=>power(e.target.value)}/></label>
      <label>Catégorie<select value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">Toutes</option><option value="mini">Mini (≤ 100 W)</option>
        <option value="home">Maison (101 à 1 000 W)</option><option value="industrial">Industriel (&gt; 1 000 W)</option>
      </select></label>
      <label>Bruit maximal (dB)<input type="number" min="0" placeholder="Sans limite" value={noise} onChange={e=>setNoise(e.target.value)}/></label>
    </div>
    {noise&&<small>Les machines dont le bruit est inconnu sont exclues.</small>}
    {selected.length>0&&<section className="panel stack">
      <h2>Comparaison · {ids.length}/4</h2>
      {selected.length===1&&<p>Choisissez une deuxième machine pour comparer.</p>}
      <div className="scroll" tabIndex={0}><table><thead><tr><th>Machine</th>{selected.map(m=><th key={m.id}>{m.name}<br/><button className="underline" onClick={()=>select(ids.filter(i=>i!==m.id))}>Retirer</button></th>)}</tr></thead>
      <tbody>{Object.keys(specs(selected[0])).map(k=><tr key={k}><th>{k}</th>{selected.map(m=><td key={m.id}>{specs(m)[k as keyof ReturnType<typeof specs>]}</td>)}</tr>)}</tbody></table></div>
      <small>Comparez les rendements pour un même algorithme et une même unité.</small>
    </section>}
    <p role="status">{result.length} résultat{result.length>1?'s':''} · Prix indicatifs issus d’ASIC Miner Value. Cliquez sur la date pour consulter la source.</p>
    <div className="catalog">{result.map(m=><article key={m.id} className="panel stack">
      <div className="below"><Cpu aria-hidden size={22}/><small>{m.manufacturer} · {m.coin}</small></div>
      <h2>{m.name}</h2>
      <dl>{Object.entries(specs(m)).map(([k,v])=><div key={k} className="below"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <label className="check"><input type="checkbox" disabled={ids.length>=4&&!ids.includes(m.id)} checked={ids.includes(m.id)} onChange={e=>select(e.target.checked?[...ids,m.id]:ids.filter(i=>i!==m.id))}/> Comparer</label>
      <Link prefetch={false} className="action" href={'/?coin='+m.coin+'&asic='+m.id}>Simuler avec cette machine <ArrowUpRight size={16}/></Link>
    </article>)}</div>
  </>;
}
