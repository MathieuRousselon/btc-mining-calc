import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { getMaintenanceState } from '@/lib/maintenance';
import { getBitcoinNetworkData } from '@/lib/btcApi';
import defaultPools from '@/data/pools.json';
import { WaitlistEntry } from '@/types/mining';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-admin-secret',
};

interface TelemetryEvent {
  type: 'page_view' | 'simulate_coin' | 'select_country' | 'affiliate_click';
  label: string;
  timestamp: string;
}

interface TelemetryStore {
  startedAt: string;
  pageViews: number;
  simulations: number;
  affiliateClicks: number;
  byPage: Record<string, number>;
  byCoin: Record<string, number>;
  byCountry: Record<string, number>;
  byAffiliate: Record<string, number>;
  recentEvents: TelemetryEvent[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const TELEMETRY_FILE = path.join(DATA_DIR, 'telemetry.json');
const WAITLIST_FILE = path.join(DATA_DIR, 'waitlist.json');

// Fallback en mémoire pour environnements serverless (Vercel)
let memoryStore: TelemetryStore = {
  startedAt: new Date().toISOString(),
  pageViews: 0,
  simulations: 0,
  affiliateClicks: 0,
  byPage: {},
  byCoin: {},
  byCountry: {},
  byAffiliate: {},
  recentEvents: [],
};

async function readTelemetry(): Promise<TelemetryStore> {
  try {
    const raw = await fs.readFile(TELEMETRY_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as TelemetryStore;
    memoryStore = parsed;
    return parsed;
  } catch {
    return memoryStore;
  }
}

async function writeTelemetry(store: TelemetryStore): Promise<void> {
  memoryStore = store;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(TELEMETRY_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // Fallback mémoire actif si système de fichiers en lecture seule
  }
}

async function readWaitlist(): Promise<WaitlistEntry[]> {
  try {
    const raw = await fs.readFile(WAITLIST_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

// POST public léger pour enregistrer les interactions anonymes du site
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const type = body.type as TelemetryEvent['type'];
    const label = String(body.label || '').trim().slice(0, 80);

    if (!type || !label) {
      return NextResponse.json({ ok: false }, { status: 400, headers: CORS_HEADERS });
    }

    const store = await readTelemetry();

    if (type === 'page_view') {
      store.pageViews += 1;
      store.byPage[label] = (store.byPage[label] || 0) + 1;
    } else if (type === 'simulate_coin') {
      store.simulations += 1;
      store.byCoin[label] = (store.byCoin[label] || 0) + 1;
    } else if (type === 'select_country') {
      store.byCountry[label] = (store.byCountry[label] || 0) + 1;
    } else if (type === 'affiliate_click') {
      store.affiliateClicks += 1;
      store.byAffiliate[label] = (store.byAffiliate[label] || 0) + 1;
    }

    store.recentEvents.unshift({
      type,
      label,
      timestamp: new Date().toISOString(),
    });
    store.recentEvents = store.recentEvents.slice(0, 40);

    await writeTelemetry(store);
    return NextResponse.json({ ok: true }, { headers: CORS_HEADERS });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500, headers: CORS_HEADERS });
  }
}

// GET sécurisé par ADMIN_SECRET pour le site externe de télémétrie
export async function GET(req: NextRequest) {
  const expectedSecret = process.env.ADMIN_SECRET;
  const authHeader = req.headers.get('x-admin-secret');
  const querySecret = req.nextUrl.searchParams.get('secret');
  const provided = authHeader || querySecret;

  if (!expectedSecret || provided !== expectedSecret) {
    return NextResponse.json(
      { ok: false, error: 'Accès refusé : ADMIN_SECRET invalide.' },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  const [telemetry, waitlist, maintenance, network] = await Promise.all([
    readTelemetry(),
    readWaitlist(),
    getMaintenanceState(),
    getBitcoinNetworkData(),
  ]);

  const waitlistByCoin: Record<string, number> = {};
  for (const entry of waitlist) {
    waitlistByCoin[entry.coin] = (waitlistByCoin[entry.coin] || 0) + 1;
  }

  return NextResponse.json(
    {
      ok: true,
      serverTime: new Date().toISOString(),
      siteStatus: maintenance.enabled ? 'maintenance' : 'online',
      maintenance,
      telemetry,
      waitlist: {
        total: waitlist.length,
        byCoin: waitlistByCoin,
        entries: waitlist,
      },
      networkHealth: {
        updatedAt: network.updatedAt,
        btcPriceUSD: network.btcPriceUSD,
        btcPriceEUR: network.btcPriceEUR,
        liveStatus: network.liveStatus,
      },
      poolsCount: defaultPools.length,
    },
    { headers: CORS_HEADERS }
  );
}
