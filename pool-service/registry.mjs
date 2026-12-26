import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { readFile, writeFile, rename } from 'node:fs/promises';
const execute = promisify(execFile);
const idPattern = /^[a-z0-9][a-z0-9-]{1,100}$/;
const modes = ['solo','pplns'];

export async function discover(old, rows, details, profiles) {
  const coins = rows.filter(c => c.type === 'coin' && idPattern.test(c.id));
  if (!coins.length) throw Error('Catalogue vide');
  const seen = new Set(old.seen);
  const pending = new Set(old.pending);
  const candidates = new Map((old.candidates ?? []).map(c=>[c.id,c]));
  for (const c of coins) {
    if (!seen.has(c.id) && (old.initialized || c.is_new)) pending.add(c.id);
    seen.add(c.id);
  }
  for(const p of profiles) if (!candidates.has(p.id) && idPattern.test(p.id)) pending.add(p.id);
  for (const id of [...pending].slice(0,12)) {
    pending.delete(id);
    try {
      const c = await details(id);
      if (c.id !== id || !c.proof_type || !c.hash_algorithm) { pending.add(id); continue; }
      if (c.type === 'coin' && c.proof_type === 'Proof of Work' && c.hash_algorithm !== 'Unknown')
        candidates.set(id,{id, symbol:c.symbol, algorithm:c.hash_algorithm, detectedAt:new Date().toISOString()});
    } catch { pending.add(id); }
  }
  return {initialized:true, seen:[...seen],pending:[...pending], candidates:[...candidates.values()]};
}

// All paths, services and ports are operator-owned. No executable data from the catalogue.
function direct(p) {
  return p.payout === 'coinbase' && p.fee === 0 && p.approved === true &&
    p.payoutTested === true && p.noWorkerLogs === true && p.noCustody === true;
}

export async function launch(profile) {
  if (!direct(profile)) return false;
  const {id,mode,port,host} = profile;
  if (typeof host !== 'string' || host.endsWith('.invalid') || !idPattern.test(id) || !modes.includes(mode) || !Number.isInteger(port) || port<1024 || port>65535 ||
      !/^[a-z0-9.-]+$/.test(host)) throw Error('Profil incorrect');
  const args=['compose','-p','mc-'+id+'-'+mode,'-f','profiles/'+id+'/'+mode+'/compose.yaml'];
  const run = async (...rest) => (await execute('docker',[...args,...rest],{timeout:180000})).stdout;
  await run('up','-d','--no-build','--pull','never','--wait','--wait-timeout','120');
  const list = (await run('ps','--format','json')).trim().split('\n').flatMap(line=>JSON.parse(line));
  const healthy = name => list.some(s=>s.Service===name && s.State==='running' && s.Health==='healthy');
  if (!healthy('node') || !healthy('stratum') || !healthy('payout-check') || (mode==='pplns' && !healthy('shares'))) return false;
  const listener = list.find(s=>s.Service==='stratum');
  return listener.Publishers?.some(p=>p.Protocol==='tcp' && p.PublishedPort===port && !['127.0.0.1','::1'].includes(p.URL));
}

export async function reconcile(coins, profiles, start=launch) {
  const pools=[];
  for(const p of profiles) {
    const coin = coins.find(c=>c.id===p.id && c.algorithm===p.algorithm);
    if (!coin || !modes.includes(p.mode) || !direct(p) ||
        !p.terms ||
        pools.some(x=>x.id===p.id && x.mode===p.mode)) continue;
    try {
      if (await start(p)) pools.push({...coin,mode:p.mode,endpoint:'stratum+tcp://'+p.host+':'+p.port,
        fee:0,payout:p.payout,terms:p.terms,checkedAt:Date.now()});
    } catch { console.warn('Indisponible',p.id,p.mode); }
  }
  return pools;
}

async function json(path, fallback) {
  try {return JSON.parse(await readFile(path,'utf8'));}
  catch(e) {if(e.code==='ENOENT') return fallback; throw e;}
}
async function save(path,data){
  await writeFile(path+'.tmp',JSON.stringify(data),{mode:0o600});
  await rename(path+'.tmp',path);
}
async function query(path) {
  const res=await fetch('https://api.coinpaprika.com/v1/coins'+path,{signal:AbortSignal.timeout(30000)});
  if(!res.ok) throw Error('CoinPaprika '+res.status);
  return res.json();
}
export async function cycle(){
  const profiles=await json('profiles.json',[]);
  let state=await json('discovery.json',{});
  try {
    state=await discover(state,await query(''),id=>query('/'+id),profiles);
    state.scannedAt=Date.now();
    await save('discovery.json',state);
  } catch(e) { console.warn('Détection différée',e.message); }
  const coins=state.candidates ?? [];
  const pools=await reconcile(coins,profiles);
  await save('registry.json',{scannedAt:state.scannedAt,candidates:coins.slice(-20),pools});
  console.log({scannedAt:state.scannedAt,tracked:state.seen?.length,pending:state.pending?.length,candidates:coins.length,active:pools.length});
}
