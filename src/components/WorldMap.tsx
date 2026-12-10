'use client';

import { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import * as topojson from 'topojson-client';
import worldData from 'world-atlas/countries-110m.json';
import { AsicMiner, CountryData, NetworkData, TariffType } from '@/types/mining';
import { calculateMiningProfitability } from '@/lib/calculator';

const ISO_NUMERIC_TO_ALPHA2: Record<string, string> = {
  '250': 'FR', '276': 'DE', '724': 'ES', '380': 'IT', '826': 'GB',
  '756': 'CH', '578': 'NO', '752': 'SE', '352': 'IS', '246': 'FI',
  '643': 'RU', '398': 'KZ', '840': 'US', '124': 'CA', '484': 'MX',
  '600': 'PY', '076': 'BR', '032': 'AR', '222': 'SV', '231': 'ET',
  '566': 'NG', '710': 'ZA', '504': 'MA', '784': 'AE', '512': 'OM',
  '682': 'SA', '156': 'CN', '356': 'IN', '458': 'MY', '036': 'AU',
};

interface Props {
  countries: CountryData[];
  selectedAsic: AsicMiner;
  network: NetworkData;
  selectedCode: string;
  tariffType: TariffType;
  onSelectCountry: (code: string) => void;
}

export default function WorldMap({
  countries,
  selectedAsic,
  network,
  selectedCode,
  tariffType,
  onSelectCountry,
}: Props) {
  const [hoveredCountry, setHoveredCountry] = useState<{
    code: string;
    name: string;
    profit: number;
    kwh: number;
  } | null>(null);

  const geographies = useMemo(() => {
    const topo = worldData as unknown as TopoJSON.Topology;
    const featureCollection = topojson.feature(
      topo,
      topo.objects.countries as TopoJSON.GeometryCollection
    );
    return featureCollection.features;
  }, []);

  const projection = useMemo(() => geoNaturalEarth1().scale(148).translate([400, 198]), []);
  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection]);

  const dataByCode = useMemo(() => {
    const map: Record<string, { country: CountryData; profit: number; isProfitable: boolean; kwh: number }> = {};
    countries.forEach((c) => {
      const kwh = tariffType === 'industrial' ? c.industrialKwhUSD : c.residentialKwhUSD;
      const res = calculateMiningProfitability(selectedAsic, kwh, 1, network);
      map[c.code] = {
        country: c,
        profit: res.monthlyProfitUSD,
        isProfitable: res.isProfitable,
        kwh,
      };
    });
    return map;
  }, [countries, selectedAsic, network, tariffType]);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 px-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-bold text-slate-900 text-sm">
            Carte mondiale de rentabilité
          </span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
            {tariffType === 'industrial' ? 'Tarif Industriel' : 'Tarif Résidentiel'}
          </span>

          {hoveredCountry && (
            <span className="text-xs bg-slate-900 text-white px-3 py-1 rounded-lg shadow-xs flex items-center gap-1.5">
              <span className="font-mono text-amber-400 font-bold">{hoveredCountry.code}</span>
              <span>{hoveredCountry.name}</span>
              <span className="text-slate-400">(${hoveredCountry.kwh}/kWh) :</span>
              <strong
                className={hoveredCountry.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}
              >
                {hoveredCountry.profit >= 0 ? '+' : ''}${hoveredCountry.profit.toFixed(2)}/mois
              </strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Rentable
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Déficitaire
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-200 inline-block" /> Non référencé
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-1">
        <svg viewBox="0 0 800 390" className="w-full h-auto">
          {geographies.map((geo, idx) => {
            const alpha2 = ISO_NUMERIC_TO_ALPHA2[String(geo.id)];
            const info = alpha2 ? dataByCode[alpha2] : undefined;
            const isSelected = alpha2 === selectedCode;

            let fillColor = '#e2e8f0';
            if (info) {
              fillColor = info.isProfitable ? '#10b981' : '#f43f5e';
            }

            return (
              <path
                key={geo.id || idx}
                d={pathGenerator(geo) || ''}
                fill={fillColor}
                stroke={isSelected ? '#0f172a' : '#ffffff'}
                strokeWidth={isSelected ? 1.75 : 0.6}
                onMouseEnter={() =>
                  info &&
                  setHoveredCountry({
                    code: alpha2,
                    name: info.country.name,
                    profit: info.profit,
                    kwh: info.kwh,
                  })
                }
                onMouseLeave={() => setHoveredCountry(null)}
                onClick={() => info && onSelectCountry(alpha2)}
                className={`transition-all duration-150 ${
                  info ? 'cursor-pointer hover:opacity-85' : 'cursor-default'
                }`}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
