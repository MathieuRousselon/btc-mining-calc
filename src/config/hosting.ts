import type { CoinId } from '../types/mining';

// Plan uniquement. Ces noms ne déclenchent ni requête réseau ni création DNS.
const domain = 'hashuneo.com';
export const futureHosts = {
  site: domain,
  api: 'api.' + domain,
  pool: 'pool.' + domain,
  status: 'status.' + domain,
  byCoin: (id: CoinId) => id.toLowerCase() + '.pool.' + domain,
} as const;
