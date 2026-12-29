import { NextResponse } from 'next/server';
import { getBitcoinNetworkData } from '@/lib/btcApi';

export async function GET() {
  const data = await getBitcoinNetworkData();
  if (!data) return NextResponse.json({ error: 'Données BTC indisponibles' }, { status: 503, headers: {'Cache-Control':'no-store'} });
  return NextResponse.json(data, { headers: { 'Cache-Control': 'public, max-age=15, s-maxage=60',
    'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=60' } });
}