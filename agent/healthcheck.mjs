#!/usr/bin/env node
// Monitoring en LECTURE SEULE compatible changement de nom de marque.
// Variables d'env optionnelles :
//   SITE_URL=https://btc-mining-calc.vercel.app
//   BRAND_KEYWORD= (optionnel — laissé vide pour éviter une fausse alerte après renommage)
//   ALERT_WEBHOOK_URL=https://discord.com/api/webhooks/... (canal OPS séparé de la waitlist !)
//   POOL_TCP_HOST=
//   POOL_TCP_PORT=3333
//   MIN_SITEMAP_URLS=175
//   NOTIFY_ON_OK=false

import net from 'node:net';

const SITE_URL = (process.env.SITE_URL || 'https://btc-mining-calc.vercel.app').replace(/\/+$/, '');
const BRAND_KEYWORD = (process.env.BRAND_KEYWORD || '').trim();
const ALERT_WEBHOOK_URL = process.env.ALERT_WEBHOOK_URL || '';
const POOL_TCP_HOST = process.env.POOL_TCP_HOST || '';
const POOL_TCP_PORT = Number(process.env.POOL_TCP_PORT || 0);
const MIN_SITEMAP_URLS = Number(process.env.MIN_SITEMAP_URLS || 175);
const NOTIFY_ON_OK = process.env.NOTIFY_ON_OK === 'true';

async function checkHttp(name, url, validator) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'MiningCalc-Monitor/2.0 (read-only)' },
    });
    const ms = Date.now() - start;
    const text = await res.text();
    const detail = validator(res.status, text);
    return { name, ok: res.ok && detail.ok, status: res.status, ms, info: detail.info };
  } catch (err) {
    return {
      name,
      ok: false,
      status: 0,
      ms: Date.now() - start,
      info: err instanceof Error ? err.name : 'Erreur réseau',
    };
  }
}

function checkTcp(name, host, port) {
  return new Promise((resolve) => {
    const start = Date.now();
    const socket = new net.Socket();
    let settled = false;
    const finish = (ok, info) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve({ name, ok, status: ok ? 1 : 0, ms: Date.now() - start, info });
    };
    socket.setTimeout(5000);
    socket.once('connect', () => finish(true, `TCP ${port} ouvert`));
    socket.once('timeout', () => finish(false, `Timeout TCP ${port}`));
    socket.once('error', (err) => finish(false, err.code || 'Erreur TCP'));
    socket.connect(port, host);
  });
}

async function sendDiscordAlert(results) {
  if (!ALERT_WEBHOOK_URL) return;
  const hasFailure = results.some((r) => !r.ok);
  if (!hasFailure && !NOTIFY_ON_OK) return;
  const lines = results.map(
    (r) => `- [${r.ok ? 'OK' : 'ALERTE'}] ${r.name} (${r.ms} ms) — ${r.info}`
  );
  try {
    await fetch(ALERT_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: hasFailure
          ? `**Monitor v7 — Anomalie détectée**\n${lines.join('\n')}\n*(Validation humaine requise.)*`
          : `**Monitor v7 — Tout est au vert**\n${lines.join('\n')}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    console.error('Impossible d’envoyer l’alerte webhook.');
  }
}

async function main() {
  const checks = [
    checkHttp('Accueil', `${SITE_URL}/`, (status, text) => {
      const hasBrand = !BRAND_KEYWORD || text.includes(BRAND_KEYWORD);
      return {
        ok: status === 200 && text.includes('<title>') && hasBrand,
        info: status === 200 ? (hasBrand ? 'Page OK' : `Mot-clé "${BRAND_KEYWORD}" absent`) : `HTTP ${status}`,
      };
    }),
    checkHttp('Page /pools', `${SITE_URL}/pools`, (status) => ({
      ok: status === 200,
      info: `HTTP ${status}`,
    })),
    checkHttp('Page /outils', `${SITE_URL}/outils`, (status) => ({
      ok: status === 200,
      info: `HTTP ${status}`,
    })),
    checkHttp('Page /solo', `${SITE_URL}/solo`, (status) => ({
      ok: status === 200,
      info: `HTTP ${status}`,
    })),
    checkHttp('Mentions légales', `${SITE_URL}/mentions-legales`, (status) => ({
      ok: status === 200,
      info: `HTTP ${status}`,
    })),
    checkHttp('Sitemap XML', `${SITE_URL}/sitemap.xml`, (status, text) => {
      const count = (text.match(/<loc>/g) || []).length;
      return {
        ok: status === 200 && text.includes('<urlset') && count >= MIN_SITEMAP_URLS,
        info: `${count} URLs détectées`,
      };
    }),
    checkHttp('Robots TXT', `${SITE_URL}/robots.txt`, (status, text) => ({
      ok: status === 200 && text.toLowerCase().includes('sitemap'),
      info: status === 200 ? 'Valide' : `HTTP ${status}`,
    })),
    checkHttp('API v1 Rates', `${SITE_URL}/api/v1/rates`, (status, text) => {
      try {
        const data = JSON.parse(text);
        const live = Boolean(data?.market?.isLive);
        const btc = data?.market?.btcPriceUSD;
        return {
          ok: status === 200 && live && typeof btc === 'number',
          info: live ? `LIVE BTC $${Math.round(btc)}` : 'Mode dégradé (flux BTC absent)',
        };
      } catch {
        return { ok: false, info: 'JSON invalide' };
      }
    }),
  ];

  if (POOL_TCP_HOST && POOL_TCP_PORT > 0) {
    checks.push(checkTcp('Pool Stratum TCP', POOL_TCP_HOST, POOL_TCP_PORT));
  }

  const results = await Promise.all(checks);
  for (const r of results) {
    console.log(`[${r.ok ? 'OK' : 'FAIL'}] ${r.name} | ${r.ms}ms | ${r.info}`);
  }
  await sendDiscordAlert(results);
  if (results.some((r) => !r.ok)) process.exitCode = 1;
}

main();
