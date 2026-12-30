import { NextRequest, NextResponse } from 'next/server';
import countriesData from '@/data/countries.json';
import { CountryData } from '@/types/mining';
import { getLiveMarketSnapshot } from '@/lib/liveMarket';
import {
  FRANCE_AUDIT_DATE,
  FRANCE_EDF_BASE_EUR_KWH,
  FRANCE_EDF_HC_EUR_KWH,
} from '@/data/franceTariffs';

export const revalidate = 60;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const market = await getLiveMarketSnapshot();
  const countryParam = req.nextUrl.searchParams.get('country')?.trim().toUpperCase();

  let country: CountryData | null = null;
  if (countryParam && /^[A-Z]{2}$/.test(countryParam)) {
    country =
      (countriesData as CountryData[]).find(
        (c) => c.code.toUpperCase() === countryParam
      ) || null;
  }

  return NextResponse.json(
    {
      apiVersion: 'v1',
      market,
      franceTariffReference: {
        auditDate: FRANCE_AUDIT_DATE,
        baseEurKwh: FRANCE_EDF_BASE_EUR_KWH,
        hcEurKwh: FRANCE_EDF_HC_EUR_KWH,
        note: 'Vérifier sur particulier.edf.fr après chaque révision tarifaire.',
      },
      ...(countryParam ? { country: country && {
        ...country, tariffResidentialUsd: country.residentialKwhUSD, tariffIndustrialUsd: country.industrialKwhUSD,
      } } : {}),
    },
    { status: 200, headers: market.isLive && (!countryParam || country) ? {
      ...CORS_HEADERS,
      'Cache-Control': 'public, s-maxage=60',
      'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=60',
      'Netlify-Vary': 'query=country',
    } : CORS_HEADERS }
  );
}
