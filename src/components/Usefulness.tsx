'use client';
import {useEffect,useRef,useState} from 'react';

const sent=new Set<string>();
const pending=new Set<string>();

// Cette clé locale ne quitte pas l’onglet.
async function voteKey(simulation:string){
  const bytes=new TextEncoder().encode(simulation);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return 'hashuneo-vote-'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
function voted(key:string){
  if(sent.has(key))return true;
  try{return sessionStorage.getItem(key)==='1';}catch{return false;}
}

export default function Usefulness({simulation}:{simulation:string}){
  const [key,setKey]=useState('');
  const [no,setNo]=useState(false);
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(false);
  const [error,setError]=useState('');
  const comment=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{
    let active=true;
    voteKey(simulation).catch(()=>'memory:'+simulation).then(id=>{
      if(active){setKey(id);setDone(voted(id));}
    });
    return ()=>{active=false;};
  },[simulation]);
  async function submit(useful:boolean){
    if(!key||busy||pending.has(key))return;
    if(voted(key)){setDone(true);return;}
    const message=useful?'':comment.current?.value.trim()||'';
    if(/[\d@]|https?:|www\.|[\p{L}]{24,}/iu.test(message)){
      setError('Retirez les chiffres, liens, adresses et identifiants avant l’envoi.');return;
    }
    pending.add(key);setBusy(true);setError('');
    try{
      const response=await fetch('/api/feedback',{method:'POST',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000),
        body:JSON.stringify({topic:'Simulation',useful,message})});
      if(response.status===204){
        sent.add(key);
        if(!key.startsWith('memory:'))try{sessionStorage.setItem(key,'1');}catch{/* Mémoire seule */}
        setDone(true);
      }else if(response.status===429)setError('Trop de réponses. Réessayez dans une minute.');
      else setError('Envoi non confirmé. Vous pouvez réessayer.');
    }catch{setError('Envoi non confirmé. Vérifiez votre connexion.');}
    finally{pending.delete(key);setBusy(false);}
  }
  return <section className="usefulness" aria-label="Utilité de la simulation">
    {done?<p role="status">Merci pour votre retour !</p>:<>
      <div className="vote-row"><strong>Cette simulation vous a-t-elle été utile ?</strong>
        <div><button type="button" className="action" disabled={busy||!key} onClick={()=>submit(true)}>Oui</button>
        <button type="button" className="action" aria-expanded={no} disabled={busy||!key} onClick={()=>{setNo(!no);setError('');}}>Non</button></div>
      </div>
      <small>Votre réponse est envoyée au salon Discord privé de l’administrateur, sans vos paramètres.</small>
      {no&&<div className="vote-comment">
        <label>Que pourrions-nous améliorer ? (facultatif)
          <textarea ref={comment} disabled={busy} rows={2} maxLength={500} placeholder="Sans montant, adresse ni donnée personnelle"/>
        </label>
        <button type="button" className="action" disabled={busy} onClick={()=>submit(false)}>Envoyer mon avis</button>
      </div>}
      {busy&&<small role="status">Envoi en cours…</small>}
      {error&&<p role="alert">{error}</p>}
    </>}
  </section>;
}
