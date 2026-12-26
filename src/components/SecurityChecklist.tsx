'use client';

import { useState } from 'react';

interface AuditItem {
  id: string;
  category: string;
  title: string;
  description: string;
  weight: number;
}

const AUDIT_ITEMS: AuditItem[] = [
  {
    id: 'vlan',
    category: 'Réseau',
    title: 'Isolation des machines sur un VLAN dédié',
    description:
      'Blocage du trafic inter-VLAN (RFC 1918) pour empêcher un ASIC compromis d&apos;accéder à vos PC personnels.',
    weight: 25,
  },
  {
    id: 'credentials',
    category: 'Système',
    title: 'Modification des identifiants par défaut (root/admin)',
    description:
      'Suppression immédiate des accès d&apos;usine sur l&apos;interface web et désactivation de Telnet.',
    weight: 20,
  },
  {
    id: 'stratum',
    category: 'Protocole',
    title: 'Connexion Stratum V2 ou Stratum+TLS',
    description:
      'Chiffrement du flux vers la pool pour bloquer le détournement de hashrate (Man-in-the-Middle).',
    weight: 20,
  },
  {
    id: 'cold-wallet',
    category: 'Fonds',
    title: 'Paiements dirigés vers un Hardware Wallet (Self-Custody)',
    description:
      'Aucune adresse de dépôt d&apos;exchange utilisée (évite les blocages liés aux micro-UTXO).',
    weight: 20,
  },
  {
    id: 'checksum',
    category: 'Firmware',
    title: 'Vérification de l&apos;empreinte SHA-256 des firmwares',
    description:
      'Contrôle systématique de la signature cryptographique avant toute mise à jour.',
    weight: 15,
  },
];

export default function SecurityChecklist() {
  const [answers, setAnswers] = useState<Record<string,string>>({});
  const count = Object.values(answers).filter(Boolean).length;
  const checkedIds = Object.keys(answers).filter(id => answers[id] === 'yes');
  const score = AUDIT_ITEMS.reduce(
    (acc, item) => (checkedIds.includes(item.id) ? acc + item.weight : acc),
    0
  );

  const getStatus = () => {
    if (!count) return { label: 'Non évalué', color: 'text-slate-600' };
    if (count < AUDIT_ITEMS.length) return { label: 'Évaluation partielle', color: 'text-amber-700' };
    if (score >= 85) return { label: 'Infrastructure durcie', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' };
    if (score >= 50) return { label: 'Sécurité intermédiaire', color: 'text-amber-600 bg-amber-50 border-amber-200' };
    return { label: 'Exposition critique', color: 'text-rose-600 bg-rose-50 border-rose-200' };
  };

  const status = getStatus();

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Audit rapide de votre installation de minage
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Progression {count} / {AUDIT_ITEMS.length} · <button className="underline" onClick={() => setAnswers({})}>Réinitialiser</button>
          </p>
        </div>

        <div className={`px-4 py-2 rounded-xl border text-right ${status.color}`}>
          <div className="text-2xl font-mono font-extrabold">{count ? score + ' / 100' : '—'}</div>
          <div className="text-xs font-bold" role="status">{status.label}</div>
        </div>
      </div>

      {/* Barre de progression */}
      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            score >= 85 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-rose-500'
          }`}
          style={{ width: `${100 * count / AUDIT_ITEMS.length}%` }}
        />
      </div>

      <div className="space-y-3">
        {AUDIT_ITEMS.map((item) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <label
              key={item.id}

              className={`flex items-start gap-3.5 p-4 rounded-xl border transition cursor-pointer ${
                isChecked
                  ? 'bg-slate-50 border-slate-300'
                  : 'bg-white border-slate-200 hover:bg-slate-50/60'
              }`}
            >
              <select aria-label={item.title} value={answers[item.id] ?? ''}
                onChange={e => setAnswers({...answers, [item.id]: e.target.value})}>
                <option value="">À évaluer</option><option value="yes">Oui</option><option value="no">Non</option>
              </select>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900">{item.title}</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-200/70 text-slate-700">
                    {item.category} • +{item.weight} pts
                  </span>
                </div>
                <p
                  className="text-xs text-slate-600 mt-1 leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: item.description }}
                />
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}