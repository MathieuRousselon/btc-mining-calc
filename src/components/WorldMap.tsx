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

  const projection = useMemo(() => geoNaturalEarth1().scale(145).translate([400, 200]), []);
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
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm relative">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-2">
        <div className="flex items-center gap-3">
          <span className="font-bold text-slate-800 text-sm">
            Carte mondiale ({tariffType === 'industrial' ? 'Tarif Industriel' : 'Tarif Résidentiel'})
          </span>
          {hoveredCountry && (
            <span className="text-xs bg-slate-900 text-white px-2.5 py-1 rounded-md">
              {hoveredCountry.name} (${hoveredCountry.kwh}/kWh) :{' '}
              <strong
                className={hoveredCountry.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}
              >
                {hoveredCountry.profit >= 0 ? '+' : ''}${hoveredCountry.profit.toFixed(2)}/mois
              </strong>
            </span>
          )}
        </div>

        <div className="flex gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Rentable
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" /> Déficitaire
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-slate-200 inline-block" /> Non référencé
          </span>
        </div>
      </div>

      <svg viewBox="0 0 800 400" className="w-full h-auto">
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
              strokeWidth={isSelected ? 1.5 : 0.5}
              onMouseEnter={() =>
                info &&
                setHoveredCountry({
                  name: info.country.name,
                  profit: info.profit,
                  kwh: info.kwh,
                })
              }
              onMouseLeave={() => setHoveredCountry(null)}
              onClick={() => info && onSelectCountry(alpha2)}
              className={`transition-opacity ${
                info ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
              }`}
            />
          );
        })}
      </svg>
    </div>
  );
}