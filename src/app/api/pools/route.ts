import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import defaultPools from '@/data/pools.json';
import { PoolConfig } from '@/types/mining';

const POOLS_FILE = path.join(process.cwd(), 'src', 'data', 'pools.json');

async function loadPools(): Promise<PoolConfig[]> {
  try {
    const raw = await fs.readFile(POOLS_FILE, 'utf-8');
    return JSON.parse(raw) as PoolConfig[];
  } catch {
    return defaultPools as PoolConfig[];
  }
}

export async function GET() {
  const pools = await loadPools();
  return NextResponse.json({ pools });
}

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.ADMIN_SECRET;
  const authHeader = req.headers.get('x-admin-secret');

  if (!expectedSecret || authHeader !== expectedSecret) {
    return NextResponse.json(
      { ok: false, error: 'Clé ADMIN_SECRET invalide ou non configurée.' },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const coin = String(body.coin || '').trim().toUpperCase();
    const name = String(body.name || '').trim();
    const algorithm = String(body.algorithm || '').trim();
    const port = Number(body.port) || 3333;

    if (!coin || !name || !algorithm) {
      return NextResponse.json(
        { ok: false, error: 'Les champs coin, name et algorithm sont obligatoires.' },
        { status: 400 }
      );
    }

    const pools = await loadPools();
    const newPool: PoolConfig = {
      coin,
      name,
      algorithm,
      port,
      protocol: String(body.protocol || 'stratum+tls'),
      host: String(body.host || `${coin.toLowerCase()}-eu.pool.hashatlas.io`),
      feePplns: Number(body.feePplns ?? 0.5),
      feeSolo: Number(body.feeSolo ?? 1.0),
      minPayout: String(body.minPayout || `1 ${coin}`),
      status: body.status === 'live' || body.status === 'beta' ? body.status : 'beta',
      isNewLaunch: Boolean(body.isNewLaunch ?? true),
      notes: String(body.notes || `Nouvelle pool ${name} (${algorithm}) haute performance`),
    };

    const idx = pools.findIndex((p) => p.coin === coin);
    if (idx >= 0) {
      pools[idx] = newPool;
    } else {
      pools.unshift(newPool);
    }

    await fs.writeFile(POOLS_FILE, JSON.stringify(pools, null, 2), 'utf-8');
    return NextResponse.json({ ok: true, pool: newPool, totalPools: pools.length });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Impossible de mettre à jour pools.json.' },
      { status: 500 }
    );
  }
}
