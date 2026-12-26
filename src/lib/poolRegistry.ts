type Pool = {symbol:string;algorithm:string;mode:string;endpoint:string;payout:'coinbase';terms:string;fee:number;checkedAt:number};

export async function activePools() {
  const url = process.env.POOL_REGISTRY_URL;
  if (!url?.startsWith('https://')) return [];
  try {
    const res = await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(4000),redirect:'error'});
    if (!res.ok) return [];
    const {pools} = await res.json();
    if (!Array.isArray(pools)) return [];
    const now = Date.now();
    return pools.filter((p:Pool) => p && p.payout === 'coinbase' && ['solo','pplns'].includes(p.mode) &&
      [p.symbol,p.algorithm,p.terms,p.endpoint].every(v=>typeof v==='string' && v.length>0) &&
      /^stratum\+tcp:\/\/[a-z0-9.-]+:\d{2,5}$/.test(p.endpoint) &&
      Number.isFinite(p.fee) && p.fee === 0 && Number.isFinite(p.checkedAt) && now>=p.checkedAt && now-p.checkedAt < 900000)
      .map(({symbol,algorithm,mode,endpoint,terms,fee,checkedAt}:Pool) =>
        ({symbol,algorithm,mode,endpoint,terms,fee,checkedAt,payout:'coinbase' as const}));
  } catch {return [];}
}
