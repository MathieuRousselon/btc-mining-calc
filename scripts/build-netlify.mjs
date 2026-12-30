import { renameSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

if (process.env.NEXT_PUBLIC_HOST_PLATFORM !== 'netlify') throw Error('Build Netlify uniquement');
// Le proxy Node de Vercel et du VPS ne doit pas générer une Edge Function.
// Conserver un nom unique et restaurer le fichier même si Next échoue.
const proxy = 'src/proxy.ts';
const backup = proxy + '.netlify-' + process.pid;
const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
renameSync(proxy, backup);
try {
  const result = spawnSync(process.execPath, [next, 'build'], {stdio:'inherit'});
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  renameSync(backup, proxy);
}
