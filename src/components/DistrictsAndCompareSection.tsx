import { memo, useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import {
  AqiScale,
  CityAirQualityData,
  computeUrbanMicroZones,
  getAqiCategory,
  getEuAqiCategory,
} from '../utils/airQuality';

interface DistrictsAndCompareSectionProps {
  activeCity: CityAirQualityData;
  comparedCities: CityAirQualityData[];
  scale: AqiScale;
  onSelectComparedCity: (city: CityAirQualityData) => void;
  onRemoveComparedCity: (cityId: string) => void;
}

export const DistrictsAndCompareSection = memo(function DistrictsAndCompareSection({
  activeCity,
  comparedCities,
  scale,
  onSelectComparedCity,
  onRemoveComparedCity,
}: DistrictsAndCompareSectionProps) {
  const microZones = useMemo(
    () =>
      computeUrbanMicroZones(
        activeCity.pollutants,
        activeCity.weather.windSpeedKmh,
        activeCity.usAqi
      ),
    [activeCity.pollutants, activeCity.weather.windSpeedKmh, activeCity.usAqi]
  );

  const cleanestCityId = useMemo(() => {
    if (comparedCities.length <= 1) return null;
    const sorted = [...comparedCities].sort((a, b) => a.usAqi - b.usAqi);
    return sorted[0]?.id ?? null;
  }, [comparedCities]);

  return (
    <section
      id="districts"
      aria-labelledby="districts-heading"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Urban Micro-Environment Dispersion Zones */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 id="districts-heading" className="font-display text-lg font-semibold text-slate-900">
            {activeCity.name} Urban Micro-Zones
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Neighborhood variation modeled from {activeCity.weather.windSpeedKmh} km/h wind dispersion
          </p>
        </div>

        <div className="mt-2 divide-y divide-slate-100">
          {microZones.map((zone) => {
            const deltaText =
              zone.deltaFromCity > 0
                ? `+${zone.deltaFromCity} vs city`
                : zone.deltaFromCity < 0
                ? `${zone.deltaFromCity} vs city`
                : 'At city mean';

            return (
              <div key={zone.id} className="py-3.5 first:pt-2 last:pb-1">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{zone.zoneName}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{zone.zoneType}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-baseline justify-end gap-2">
                      <span className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                        {zone.estimatedAqi}
                      </span>
                      <span className={`text-xs font-semibold ${zone.category.textClass}`}>
                        {zone.category.shortLabel}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] tabular-nums text-slate-500">
                      {deltaText} · PM2.5 {zone.pm25}
                    </div>
                  </div>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{zone.dispersionNote}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Multi-City Side-by-Side Comparison Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
        <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              City Comparison Matrix
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Compare up to 3 cities side-by-side using the Compare button above
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {comparedCities.length}/3 Active
          </span>
        </div>

        {comparedCities.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">No cities added for comparison</p>
            <p className="mt-1 text-xs text-slate-500">
              Click "Compare" in the toolbar above to pin cities here.
            </p>
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th scope="col" className="py-2.5 pr-3 font-medium">
                    City
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">
                    {scale === 'us' ? 'US AQI' : 'EU EAQI'}
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">
                    PM2.5
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">
                    NO₂
                  </th>
                  <th scope="col" className="px-2 py-2.5 text-right font-medium">
                    Wind
                  </th>
                  <th scope="col" className="py-2.5 pl-2 text-right font-medium">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {comparedCities.map((c) => {
                  const score = scale === 'us' ? c.usAqi : c.euAqi;
                  const cat = scale === 'us' ? getAqiCategory(c.usAqi) : getEuAqiCategory(c.euAqi);
                  const isCleanest = c.id === cleanestCityId;

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          onClick={() => onSelectComparedCity(c)}
                          className="text-left font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                        >
                          {c.name}
                        </button>
                        <div className="text-[11px] text-slate-500">
                          {c.country}
                          {isCleanest ? ' · Cleanest Air' : ''}
                        </div>
                      </td>
                      <td className="px-2 py-3 text-right font-mono tabular-nums">
                        <div className="font-semibold text-slate-900">{score}</div>
                        <div className={`text-[11px] font-sans font-medium ${cat.textClass}`}>
                          {cat.shortLabel}
                        </div>
                      </td>
                      <td className="px-2 py-3 text-right font-mono tabular-nums text-slate-700">
                        {c.pollutants.pm25.toFixed(1)}
                      </td>
                      <td className="px-2 py-3 text-right font-mono tabular-nums text-slate-700">
                        {c.pollutants.no2.toFixed(1)}
                      </td>
                      <td className="px-2 py-3 text-right font-mono tabular-nums text-slate-700">
                        {c.weather.windSpeedKmh}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => onRemoveComparedCity(c.id)}
                          aria-label={`Remove ${c.name} from comparison`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
});
