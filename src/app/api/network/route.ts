import { NextResponse } from 'next/server';
import { getBitcoinNetworkData } from '@/lib/btcApi';

export async function GET() {
  const data = await getBitcoinNetworkData();
  if (!data) return NextResponse.json({ error: 'Données BTC indisponibles' }, { status: 503 });
  return NextResponse.json(data, { headers: { 'Cache-Control': 'public, s-maxage=60' } });
}