"use client";
import {useState, type InputHTMLAttributes} from 'react';

// Le texte arrondi ne remplace la valeur interne qu’après une vraie saisie.
type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'|'type'> & {
  value:number; scale:number; digits:number; onValue:(n:number)=>void;
};
export default function AmountInput({value,scale,digits,onValue,...props}:Props){
  const [draft,setDraft]=useState<string|null>(null);
  const number=value*scale;
  const text=Number.isFinite(number)?number.toLocaleString('fr-FR',{
    maximumFractionDigits:digits,minimumFractionDigits:digits===2?2:0
  }):'';
  return <input {...props} type="text" inputMode="decimal" value={draft??text}
    onFocus={e=>e.currentTarget.select()}
    onBlur={()=>setDraft(null)}
    onChange={e=>{
      const raw=e.target.value;
      setDraft(raw);
      const clean=raw.replace(/[\s\u202f]/g,'').replace(',','.');
      onValue(/^-?(?:\d+\.?\d*|\.\d+)$/.test(clean)?Number(clean)/scale:NaN);
    }}/>;
}
