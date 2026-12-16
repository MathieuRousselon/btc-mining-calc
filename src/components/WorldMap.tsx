'use client';

import { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import * as topojson from 'topojson-client';
import worldData from 'world-atlas/countries-110m.json';
import { AsicMiner, CountryData, NetworkData, TariffType } from '@/types/mining';
import { calculateMiningProfitability } from '@/lib/calculator';

const ISO_NUMERIC_TO_ALPHA2: Record<string, string> = {
  '008': 'AL', '012': 'DZ', '024': 'AO', '031': 'AZ', '032': 'AR', '036': 'AU',
  '040': 'AT', '044': 'BS', '048': 'BH', '050': 'BD', '051': 'AM', '056': 'BE',
  '064': 'BT', '068': 'BO', '070': 'BA', '072': 'BW', '076': 'BR', '084': 'BZ',
  '090': 'SB', '096': 'BN', '100': 'BG', '104': 'MM', '108': 'BI', '112': 'BY',
  '116': 'KH', '120': 'CM', '124': 'CA', '140': 'CF', '144': 'LK', '148': 'TD',
  '152': 'CL', '156': 'CN', '158': 'TW', '170': 'CO', '178': 'CG', '180': 'CD',
  '188': 'CR', '191': 'HR', '192': 'CU', '196': 'CY', '203': 'CZ', '204': 'BJ',
  '208': 'DK', '214': 'DO', '218': 'EC', '222': 'SV', '226': 'GQ', '231': 'ET',
  '232': 'ER', '233': 'EE', '238': 'FK', '242': 'FJ', '246': 'FI', '250': 'FR',
  '254': 'FR', '262': 'DJ', '266': 'GA', '268': 'GE', '270': 'GM', '275': 'PS',
  '276': 'DE', '288': 'GH', '300': 'GR', '304': 'GL', '320': 'GT', '324': 'GN',
  '328': 'GY', '332': 'HT', '340': 'HN', '348': 'HU', '352': 'IS', '356': 'IN',
  '360': 'ID', '364': 'IR', '368': 'IQ', '372': 'IE', '376': 'IL', '380': 'IT',
  '383': 'XK', '384': 'CI', '388': 'JM', '392': 'JP', '398': 'KZ', '400': 'JO',
  '404': 'KE', '408': 'KP', '410': 'KR', '414': 'KW', '417': 'KG', '418': 'LA',
  '422': 'LB', '426': 'LS', '428': 'LV', '430': 'LR', '434': 'LY', '440': 'LT',
  '442': 'LU', '450': 'MG', '454': 'MW', '458': 'MY', '466': 'ML', '478': 'MR',
  '480': 'MU', '484': 'MX', '496': 'MN', '498': 'MD', '499': 'ME', '504': 'MA',
  '508': 'MZ', '512': 'OM', '516': 'NA', '524': 'NP', '528': 'NL', '540': 'NC',
  '548': 'VU', '554': 'NZ', '558': 'NI', '562': 'NE', '566': 'NG', '578': 'NO',
  '586': 'PK', '591': 'PA', '598': 'PG', '600': 'PY', '604': 'PE', '608': 'PH',
  '616': 'PL', '620': 'PT', '624': 'GW', '626': 'TL', '630': 'PR', '634': 'QA',
  '642': 'RO', '643': 'RU', '646': 'RW', '682': 'SA', '686': 'SN', '688': 'RS',
  '694': 'SL', '702': 'SG', '703': 'SK', '704': 'VN', '705': 'SI', '706': 'SO',
  '710': 'ZA', '716': 'ZW', '724': 'ES', '728': 'SS', '729': 'SD', '732': 'EH',
  '740': 'SR', '744': 'NO', '748': 'SZ', '752': 'SE', '756': 'CH', '760': 'SY',
  '762': 'TJ', '764': 'TH', '768': 'TG', '780': 'TT', '784': 'AE', '788': 'TN',
  '792': 'TR', '795': 'TM', '800': 'UG', '804': 'UA', '807': 'MK', '818': 'EG',
  '826': 'GB', '834': 'TZ', '840': 'US', '854': 'BF', '858': 'UY', '860': 'UZ',
  '862': 'VE', '887': 'YE', '894': 'ZM',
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
<<<<<<< HEAD
            Carte mondiale de rentabilité ({countries.length} pays)
=======
            Carte mondiale de rentabilité
>>>>>>> 5c7e73eabeecadce96d3a3dad651b281d82fdc23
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
<<<<<<< HEAD
=======
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-200 inline-block" /> Non référencé
>>>>>>> 5c7e73eabeecadce96d3a3dad651b281d82fdc23
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50/80 border border-slate-100 p-1">
        <svg viewBox="0 0 800 390" className="w-full h-auto">
          {geographies.map((geo, idx) => {
<<<<<<< HEAD
            const rawId = geo.id !== undefined && geo.id !== null ? String(geo.id) : '';
            const paddedId = rawId.startsWith('-') ? rawId : rawId.padStart(3, '0');
            const alpha2 = ISO_NUMERIC_TO_ALPHA2[paddedId] || ISO_NUMERIC_TO_ALPHA2[rawId];
            const info = alpha2 ? dataByCode[alpha2] : undefined;
            const isSelected = alpha2 === selectedCode;

            let fillColor = '#cbd5e1';
=======
            const alpha2 = ISO_NUMERIC_TO_ALPHA2[String(geo.id)];
            const info = alpha2 ? dataByCode[alpha2] : undefined;
            const isSelected = alpha2 === selectedCode;

            let fillColor = '#e2e8f0';
>>>>>>> 5c7e73eabeecadce96d3a3dad651b281d82fdc23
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
