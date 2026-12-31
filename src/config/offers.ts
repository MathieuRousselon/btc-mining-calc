export const merchants = {
  happyMining: { name: 'Happy Mining', hosts: ['happymining.eu','www.happymining.eu','happymining.fr','www.happymining.fr'] },
  mineshop: { name: 'Mineshop', hosts: ['mineshop.eu','www.mineshop.eu'] },
};

export type Model = {
  id: string; manufacturer: string; name: string; coin: string; hashrate: number; powerWatts: number;
};
export type Offer = {
  merchant: keyof typeof merchants;
  model: Model;
  url: string;
  verifiedOn: string;
};

// Uniquement des liens fournis par les marchands, après contrôle de la variante exacte.
export const offers: Offer[] = [];

export function offersFor(machine: Model, entries: Offer[] = offers) {
  const seen = new Set<string>();
  return entries.filter(({merchant, model, url, verifiedOn}) => {
    if (!Object.hasOwn(merchants, merchant) || seen.has(merchant) ||
        machine.id !== model.id || machine.name !== model.name ||
        machine.manufacturer !== model.manufacturer || machine.coin !== model.coin ||
        machine.hashrate !== model.hashrate || machine.powerWatts !== model.powerWatts) return false;
    if (entries.some(other=>other.url===url && other.model.id!==model.id)) return false;
    const date = Date.parse(verifiedOn);
    if (!Number.isFinite(date) || date > Date.now() ||
        new Date(date).toISOString().slice(0,10) !== verifiedOn) return false;
    try {
      const link = new URL(url);
      if (link.protocol !== 'https:' || link.username || link.password || link.port ||
          link.pathname === '/' || !merchants[merchant].hosts.includes(link.hostname)) return false;
    } catch { return false; }
    seen.add(merchant);
    return true;
  }).sort((a,b) => merchants[a.merchant].name.localeCompare(merchants[b.merchant].name,'fr'));
}
