'use client';

import {merchants, offersFor, type Model} from '@/config/offers';
import {measure} from '@/lib/measure';

export default function Offers({machine}: {machine: Model}) {
  const links = offersFor(machine);
  if (!links.length) return null;
  return <aside aria-label={'Offres pour '+machine.name} className="offers">
    <small>Liens rémunérés · Hashuneo peut recevoir une commission sur votre achat.</small>
    {links.map(({merchant,url})=><a key={merchant} className="action" href={url}
      target="_blank" rel="sponsored noopener noreferrer"
      onClick={()=>measure('clic_affilie',{machine:machine.id,merchant})}>
      Voir l’offre · {merchants[merchant].name} ↗
    </a>)}
  </aside>;
}
