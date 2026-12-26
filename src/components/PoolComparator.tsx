'use client';

import { useState } from 'react';
import { POOL_DIRECTORY } from '@/data/poolDirectory';
import { HOSTING_LISTINGS } from '@/data/hostingProviders';

export default function PoolComparator() {
  const [onlyStratumV2, setOnlyStratumV2] = useState(false);
  const [onlyLightning, setOnlyLightning] = useState(false);
  const [onlySolo, setOnlySolo] = useState(false);
  const [noMandatoryKyc, setNoMandatoryKyc] = useState(false);

  const filtered = POOL_DIRECTORY.filter((p) => {
    if (onlyStratumV2 && p.stratumV2 !== true) return false;
    if (onlyLightning && p.lightningPayouts !== true) return false;
    if (onlySolo && p.soloAvailable !== true) return false;
    if (noMandatoryKyc && p.kycPolicy !== 'optional_or_none') return false;
    return true;
  });

  const renderBool = (val: boolean | 'partial' | 'unknown') => {
    if (val === true) return <span className="text-emerald-700 font-bold">Oui</span>;
    if (val === 'partial') return <span className="text-amber-700 font-semibold">Partiel</span>;
    if (val === 'unknown') return <span className="text-slate-500">Inconnu</span>;
    return <span className="text-slate-400">Non</span>;
  };

  return (
    <div className="space-y-8">
      {/* Filtres */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Comparateur neutre de pools Bitcoin existantes
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Vérifiez toujours les frais courants, seuils et règles KYC sur le site officiel de la pool avant de connecter vos ASICs.
            </p>
          </div>
          <span className="text-xs font-mono bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
            {filtered.length} / {POOL_DIRECTORY.length} pools affichées · {POOL_DIRECTORY.length-filtered.length} exclues
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setOnlyStratumV2((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border transition cursor-pointer ${onlyStratumV2
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
          >
            Stratum V2
          </button>
          <button
            type="button"
            onClick={() => setOnlyLightning((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border transition cursor-pointer ${onlyLightning
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
          >
            Paiements Lightning
          </button>
          <button
            type="button"
            onClick={() => setOnlySolo((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border transition cursor-pointer ${onlySolo
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
          >
            Mode SOLO
          </button>
          <button
            type="button"
            onClick={() => setNoMandatoryKyc((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border transition cursor-pointer ${noMandatoryKyc
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
          >
            Sans KYC obligatoire
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                <th className="py-3 pr-4">Pool</th>
                <th className="py-3 pr-4">Schémas</th>
                <th className="py-3 pr-4">Frais</th>
                <th className="py-3 pr-4">Stratum V2</th>
                <th className="py-3 pr-4">Lightning</th>
                <th className="py-3 pr-4">KYC</th>
                <th className="py-3 pr-4">Profil idéal</th>
                <th className="py-3 text-right">Lien officiel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((pool) => (
                <tr key={pool.id} className="align-top hover:bg-slate-50/70">
                  <td className="py-3.5 pr-4">
                    <div className="font-bold text-slate-900">{pool.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{pool.regionFocus}</div>
                    <div>Solo : {renderBool(pool.soloAvailable)}</div>
                    {pool.verifiedAt && <small>Source consultée le {pool.verifiedAt}</small>}
                    {pool.verifiedAt === null && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                        Données à vérifier
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-slate-700">
                    {pool.payoutModels.join(' / ')}
                  </td>
                  <td className="py-3.5 pr-4 text-slate-700 max-w-[160px]">{pool.feeLabel}</td>
                  <td className="py-3.5 pr-4">{renderBool(pool.stratumV2)}</td>
                  <td className="py-3.5 pr-4">{renderBool(pool.lightningPayouts)}</td>
                  <td className="py-3.5 pr-4 text-slate-700">
                    {pool.kycPolicy === 'required'
                      ? 'Requis'
                      : pool.kycPolicy === 'optional_or_none'
                        ? 'Non requis'
                        : 'À vérifier'}
                  </td>
                  <td className="py-3.5 pr-4 text-slate-600 max-w-[200px]">
                    <div className="font-medium text-slate-800">{pool.bestFor}</div>
                    <div className="text-[11px] mt-0.5">{pool.notes}</div>
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <a
                      href={pool.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-700 transition"
                    >
                      Consulter
                    </a>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-500">
                    Aucune pool ne correspond à tous ces filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bloc Hosting séparé du résidentiel */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4 border border-slate-800">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Clarification tarifs — Hosting vs Résidentiel
          </span>
          <h3 className="text-lg font-extrabold mt-1">
            Comparer l&apos;hébergement industriel sans confondre les grilles
          </h3>
          <p className="text-xs text-slate-300 mt-1">
            Un contrat hosting inclut rack, refroidissement et maintenance : il ne correspond jamais exactement au tarif résidentiel affiché pour un pays comme le Paraguay.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {HOSTING_LISTINGS.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-slate-950/60 border border-slate-700 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-sm">{item.name}</div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-semibold">
                  {item.countryCode}
                </span>
              </div>
              <div className="text-xs font-mono text-emerald-300">{item.rateLabel}</div>
              <p className="text-xs text-slate-300 leading-relaxed">{item.note}</p>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-bold text-amber-300 hover:underline pt-1"
              >
                Voir les conditions / annuaire
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
