'use client';

import { useState } from 'react';
import { buildShareableSimUrl, ShareableSimParams } from '@/lib/miningMath';

interface Props {
  basePath?: string;
  params: ShareableSimParams;
  label?: string;
}

export default function ShareSimButton({
  basePath = '/outils',
  params,
  label = 'Copier le lien de simulation',
}: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const relative = buildShareableSimUrl(basePath, params);
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${relative}`
        : relative;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copiez ce lien", fullUrl);
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition cursor-pointer"
    >
      <span>{copied ? 'Lien copié dans le presse-papiers' : label}</span>
    </button>
  );
}
