import { SITE_CONFIG } from '../../../config/brand.ts';
const topics = ['Simulation', 'Avis', 'Suggestion', 'Bug', 'Erreur de calcul', 'Demande de pool'];
const modes = ['Solo', 'Partagée'];
const recent: number[] = [];

function webhook() {
  const raw = process.env.WAITLIST_WEBHOOK_URL?.trim();
  if (!raw || !/^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w.-]+\/?(?:\?[^#]*)?$/.test(raw)) return null;
  const url = new URL(raw);
  url.searchParams.set('wait','true');
  return url;
}

function status(code: number) {
  return new Response(null,{status:code,headers:{'Cache-Control':'no-store'}});
}

export function GET() {
  return status(webhook() ? 204 : 503);
}

export async function POST(req: Request) {
  const url = webhook();
  if (!url) return status(503);
  const origin = req.headers.get('origin');
  if (origin !== new URL(req.url).origin && origin !== 'https://' + req.headers.get('host')) return status(403);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return status(415);
  if (Number(req.headers.get('content-length')) > 8192) return status(413);
  const body = await req.json().catch(()=>null);
  if (!body || body.website || !topics.includes(body.topic)) return status(400);
  const text = typeof body.message === 'string' ? body.message.trim() : '';
  const vote=body.topic==='Simulation';
  if(vote && (typeof body.useful!=='boolean' || (body.useful && text) ||
      text.length>500 || /[\d@]|https?:|www\.|[\p{L}]{24,}/iu.test(text))) return status(400);
  const pool = body.topic === 'Demande de pool';
  const coin = typeof body.coin === 'string' ? body.coin.trim() : '';
  if (pool && (!/^[\p{L}\p{N}][\p{L}\p{N} ._+-]{0,39}$/u.test(coin) || !modes.includes(body.mode))) return status(400);
  const hardware = typeof body.hardware === 'string' ? body.hardware.trim() : '';
  const power = Number(body.power);
  if (pool && (!/^[\p{L}\p{N} ._()+/-]{1,70}$/u.test(hardware) || !Number.isFinite(power) ||
      power < 0.000001 || power > 1e9 || !['H/s','kH/s','MH/s','GH/s','TH/s','PH/s','EH/s','kSol/s'].includes(body.unit))) return status(400);
  if (text.length > 1000 || (!vote && !pool && !text) || /@|https?:\/\/|discord\.gg\//i.test(text)) return status(400);
  if (body.rating != null && (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5)) return status(400);

  // Limite par instance, sans conserver d’IP ni d’identifiant de visiteur.
  const now = Date.now();
  while (recent.length && recent[0] <= now - 60000) recent.shift();
  if (recent.length >= 8) return status(429);
  recent.push(now);
  const content = [
    '**' + SITE_CONFIG.name + ' · ' + body.topic + '**',
    vote ? 'Simulation utile ? '+(body.useful?'Oui':'Non') : '',
    pool ? 'Crypto : ' + coin + ' · Mode : ' + body.mode : '',
    pool ? 'Matériel : ' + hardware + ' · ' + power + ' ' + body.unit : '',
    body.topic === 'Avis' && body.rating ? 'Note : ' + body.rating + '/5' : '',
    text ? '>>> ' + text : '',
  ].filter(Boolean).join('\n');
  try {
    const res = await fetch(url,{
      method:'POST', redirect:'error', signal:AbortSignal.timeout(8000),
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({content, allowed_mentions:{parse:[]},flags:4}),
    });
    if (res.status === 429) return status(429);
    if (!res.ok || !(await res.json()).id) return status(502);
    return status(204);
  } catch {
    return status(502);
  }
}
