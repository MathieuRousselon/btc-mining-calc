import { poolsEnabled } from '@/config/features';
import { activePools } from '@/lib/poolRegistry';

export async function GET() {
  if (!poolsEnabled) return new Response(null, {status:404});
  const pools = await activePools();
  return Response.json({ pools }, { headers: { 'Cache-Control': 'no-store' } });
}

// Local JSON edits cannot provision a node or confirm payouts.
export function POST() {
  return Response.json({ error: 'Utilisez les profils du service de minage.' }, { status: 410 });
}
