"use client";
import {useState} from 'react';
import AmountInput from './AmountInput';
import {useMoney} from './Preferences';

export default function HeatTool(){
  const {amount,unit,factor}=useMoney();
  const [inputs,setInputs]=useState(['1000','24','6','80','0.17']);
  const [watts,hours,months,efficiency,cost]=inputs.map(Number);
  const energy=watts/1000*hours*30.4375*months*efficiency/100;
  const limits=[1e9,24,12,100,100];
  const valid=inputs.every((v,i)=>v!==''&&+v>=0&&+v<=limits[i]);
  return <section className="panel stack">
    <h2>Chaleur utile sur une année</h2>
    <div className="pair">
      {['Consommation (W)','Heures par jour','Mois de chauffage','Chaleur valorisée (%)','Coût du chauffage évité ('+unit+'/kWh utile)'].map((label,i)=>{
        const fx=i===4?factor:1;
        return <label key={i}><span>{label}</span>
          {i===4?<AmountInput scale={fx} digits={5} value={inputs[i]===''?NaN:+inputs[i]}
            onValue={n=>setInputs(inputs.map((v,j)=>i!==j?v:Number.isFinite(n)?String(n):''))}/>:
            <input type="number" step="any" min={0} max={limits[i]} value={inputs[i]}
            onChange={e=>setInputs(inputs.map((v,j)=>i!==j?v:e.target.value))}/>}
        </label>;
      })}
    </div>
    <output className="net">{valid?Math.round(energy).toLocaleString('fr-FR')+' kWh utiles · '+amount(energy*cost)+' économisés par an':'Vérifiez les durées, les montants et le pourcentage.'}</output>
    <small>Estimation si cette chaleur remplace effectivement votre chauffage. Le mineur consomme toujours de l’électricité.</small>
  </section>;
}
