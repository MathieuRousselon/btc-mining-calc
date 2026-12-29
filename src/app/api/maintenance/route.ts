import { NextRequest, NextResponse } from 'next/server';
import { getMaintenanceState, setMaintenanceState } from '@/lib/maintenance';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-admin-secret',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  const state = await getMaintenanceState();
  return NextResponse.json(state, { headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  if (process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify') {
    return new NextResponse(null, {status: 405, headers: {Allow: 'GET, OPTIONS'}});
  }
  const expectedSecret = process.env.ADMIN_SECRET;
  const authHeader = req.headers.get('x-admin-secret');

  if (!expectedSecret || authHeader !== expectedSecret) {
    return NextResponse.json(
      { ok: false, error: 'Clé ADMIN_SECRET invalide ou manquante.' },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  try {
    const body = await req.json();
    const enabled = Boolean(body.enabled);
    const message = typeof body.message === 'string' ? body.message : undefined;
    const updated = await setMaintenanceState(enabled, message);

    return NextResponse.json(
      { ok: true, state: updated },
      { headers: CORS_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Requête invalide.' },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}
