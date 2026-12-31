'use client';

import {measure} from '@/lib/measure';
import { SITE_CONFIG } from '@/config/brand';
import { useRef, useState, type FormEvent } from 'react';

const request = 'Demande de pool';
const field = 'block w-full mt-1 border border-slate-300 rounded-lg bg-white p-2 text-base font-normal';

export default function Feedback({ pool = false }: { pool?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const initial = pool ? request : 'Avis';
  const [topic,setTopic] = useState(initial);
  const [busy,setBusy] = useState(false);
  const [sent,setSent] = useState(false);
  const [error,setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/feedback',{
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({...data,rating:data.rating ? Number(data.rating) : null}),
      });
      if (response.status === 204) {
        if(data.topic===request) measure('demande_pool');
        setSent(true);
        form.reset();
      } else if (response.status === 400) {
        setError('Vérifiez les champs. Les liens, adresses e-mail et mentions sont refusés.');
      } else if (response.status === 429) {
        setError('Trop de messages. Réessayez dans une minute.');
      } else setError('Envoi non confirmé. Le service est temporairement indisponible.');
    } catch { setError('Envoi non confirmé. Vérifiez votre connexion.'); }
    finally { setBusy(false); }
  }

  return <>
    <button type="button" className={pool
      ? 'rounded-xl px-4 py-2.5 bg-amber-400 font-bold text-slate-950 text-sm'
      : 'suggest'}
      onClick={()=>{
        if (!busy && sent) {setSent(false);setTopic(initial);}
        dialog.current?.showModal();
      }}>{pool ? 'Demander une pool' : 'Proposer une fonctionnalité'}</button>
    <dialog ref={dialog} aria-label={'Contacter '+SITE_CONFIG.name}
      className="m-auto w-[min(94vw,28rem)] max-h-[90dvh] rounded-2xl bg-white text-slate-900 p-5 backdrop:bg-slate-950/60">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-xl font-bold">{sent ? 'Message reçu' : 'Contacter '+SITE_CONFIG.name}</h2>
        <button type="button" onClick={()=>dialog.current?.close()} className="text-sm underline">Fermer</button>
      </div>
      {sent ? <p role="status">Merci ! Votre message a été transmis au salon privé de l’administrateur.</p> :
      <form className="space-y-4 text-sm font-semibold" onSubmit={submit}>
        <label className="block">Sujet
          <select className={field} name="topic" value={topic} onChange={e=>{setTopic(e.target.value); setError('');}}>
            {['Avis','Suggestion','Bug','Erreur de calcul',request].map(t=><option key={t}>{t}</option>)}
          </select>
        </label>
        {topic === request && <>
          <label className="block">Crypto souhaitée
            <input className={field} name="coin" placeholder="Ex. Bitcoin ou BTC" required maxLength={40} />
          </label>
          <label className="block">Mode de minage
            <select className={field} name="mode"><option>Solo</option><option>Partagée</option></select>
          </label>
          <label className="block">Matériel utilisé
            <input className={field} name="hardware" maxLength={70} placeholder="Bitaxe Gamma 601" required />
          </label>
          <div className="pair">
            <label>Puissance de calcul<input className={field} type="number" step="any" min="0.000001" max="1000000000" required name="power" /></label>
            <label>Unité<select className={field} name="unit" defaultValue="TH/s">{['H/s','kH/s','MH/s','GH/s','TH/s','PH/s','EH/s','kSol/s'].map(u=><option key={u}>{u}</option>)}</select></label>
          </div>
          <p className="font-normal text-xs">Cette demande sert uniquement à mesurer votre intérêt, sans engagement.</p>
        </>}
        {topic === 'Avis' && <label className="block">Note facultative
          <select name="rating" className={field}><option value="">Sans note</option>
            {[5,4,3,2,1].map(n=><option value={n} key={n}>{n} / 5</option>)}</select>
        </label>}
        <input hidden tabIndex={-1} autoComplete="off" name="website" />
        <label className="block">Message {topic===request && '(facultatif)'}
          <textarea maxLength={1000} rows={3} className={field} name="message" required={topic!==request} />
        </label>
        <p className="text-xs text-slate-600 font-normal">Envoyé au salon Discord privé de l’administrateur. N’indiquez aucune donnée personnelle, adresse de portefeuille, clé privée ou phrase de récupération.</p>
        {error && <p role="alert" className="text-rose-700">{error}</p>}
        <button disabled={busy} className="rounded-xl bg-amber-400 px-4 py-3 w-full font-bold disabled:opacity-60">{busy ? 'Envoi en cours…' : 'Envoyer'}</button>
      </form>}
    </dialog>
  </>;
}
