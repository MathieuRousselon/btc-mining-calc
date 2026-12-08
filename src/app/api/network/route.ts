import { NextResponse } from 'next/server';
import { getBitcoinNetworkData } from '@/lib/btcApi';

export async function GET() {
  const data = await getBitcoinNetworkData();
  return NextResponse.json(data);
}