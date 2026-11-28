import { useEffect, useState } from 'react';
import {
  CityAirQualityData,
  POLLUTANT_CATALOG,
  calculateCompositeAqi,
  getAqiCategory,
  getExposureGuidance,
} from '../utils/airQuality';

interface HealthAndCalculatorSectionProps {
  activeCity: CityAirQualityData;
}

export function HealthAndCalculatorSection({ activeCity }: HealthAndCalculatorSectionProps) {
  const guidance = getExposureGuidance(activeCity.usAqi);

  const [pm25, setPm25] = useState<number>(activeCity.pollutants.pm25);
  const [pm10, setPm10] = useState<number>(activeCity.pollutants.pm10);
  const [o3, setO3] = useState<number>(activeCity.pollutants.o3);
  const [no2, setNo2] = useState<number>(activeCity.pollutants.no2);

  useEffect(() => {
    setPm25(activeCity.pollutants.pm25);
    setPm10(activeCity.pollutants.pm10);
    setO3(activeCity.pollutants.o3);
    setNo2(activeCity.pollutants.no2);
  }, [activeCity.id, activeCity.pollutants]);

  const calcResult = calculateCompositeAqi({ pm25, pm10, o3, no2 });
  const calcCategory = getAqiCategory(calcResult.usAqi);
  const dominantMeta = POLLUTANT_CATALOG.find((p) => p.key === calcResult.dominantPollutant);

  const handleSyncCity = () => {
    setPm25(activeCity.pollutants.pm25);
    setPm10(activeCity.pollutants.pm10);
    setO3(activeCity.pollutants.o3);
    setNo2(activeCity.pollutants.no2);
  };

  const statusTone = (status: string) => {
    if (status === 'Recommended') return 'text-emerald-700';
    if (status === 'Modify Intensity') return 'text-amber-700';
    return 'text-rose-700';
  };

  return (
    <section
      id="calculator"
      aria-labelledby="guidance-heading"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Health & Outdoor Activity Guidance */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 id="guidance-heading" className="font-display text-lg font-semibold text-slate-900">
            Health & Outdoor Exposure Guidance
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Evidence-based recommendations calibrated for {activeCity.name} (US AQI {activeCity.usAqi})
          </p>
        </div>

        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          <div className="py-3 first:pt-0">
            <dt className="text-xs font-semibold text-slate-500">General Population</dt>
            <dd className="mt-1 text-slate-800">{guidance.generalPublic}</dd>
          </div>
          <div className="py-3">
            <dt className="text-xs font-semibold text-slate-500">Sensitive Groups (Asthma, Children, Elderly)</dt>
            <dd className="mt-1 text-slate-800">{guidance.sensitiveGroups}</dd>
          </div>
          <div className="py-3">
            <dt className="text-xs font-semibold text-slate-500">Indoor Ventilation & Filtration</dt>
            <dd className="mt-1 text-slate-800">{guidance.ventilation}</dd>
          </div>
          <div className="py-3 last:pb-0">
            <dt className="text-xs font-semibold text-slate-500">Respirator Note</dt>
            <dd className="mt-1 text-slate-800">{guidance.maskGuidance}</dd>
          </div>
        </dl>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="text-xs font-semibold text-slate-500">Activity Suitability Matrix</h3>
          <div className="mt-2 divide-y divide-slate-100">
            {guidance.activities.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-2.5 text-xs"
              >
                <span className="font-medium text-slate-900">{item.activity}</span>
                <div className="flex items-center gap-3 text-right">
                  <span className="text-slate-500">{item.windowNote}</span>
                  <span className={`font-semibold ${statusTone(item.status)}`}>{item.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Interactive EPA AQI Breakpoint Calculator */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Interactive AQI Breakpoint Calculator
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Test how individual pollutant concentrations drive US EPA and EU AQI tiers
            </p>
          </div>
          <button
            type="button"
            onClick={handleSyncCity}
            className="min-h-8 rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Sync with {activeCity.name}
          </button>
        </div>

        {/* Computed Result Summary */}
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border px-4 py-3 ${calcCategory.bgClass} ${calcCategory.borderClass}`}
          data-testid="calculator-result"
        >
          <div>
            <div className="text-xs font-medium text-slate-600">Simulated Composite Index</div>
            <div className={`mt-0.5 font-display text-lg font-bold ${calcCategory.textClass}`}>
              {calcCategory.label}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Instantaneous EPA 2024 · Dominant: {dominantMeta?.symbol ?? 'PM2.5'} · EU Band {calcResult.euEaqiBand}/6 ({calcResult.euEaqiLabel})
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-3xl font-bold tabular-nums text-slate-900">
              {calcResult.usAqi}
            </div>
            <div className="font-mono text-[11px] text-slate-500">US EPA AQI</div>
          </div>
        </div>

        {/* Interactive Concentration Controls */}
        <div className="mt-5 space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="calc-pm25" className="font-semibold text-slate-800">
                PM2.5 Fine Particulate (µg/m³)
              </label>
              <span className="font-mono tabular-nums text-slate-600">
                {pm25.toFixed(1)} µg/m³ · Sub-index {calcResult.subIndices.pm25}
              </span>
            </div>
            <input
              id="calc-pm25"
              type="range"
              min="0"
              max="350"
              step="0.5"
              value={Math.min(350, pm25)}
              onChange={(e) => setPm25(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-blue-700"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="calc-pm10" className="font-semibold text-slate-800">
                PM10 Coarse Particulate (µg/m³)
              </label>
              <span className="font-mono tabular-nums text-slate-600">
                {pm10.toFixed(1)} µg/m³ · Sub-index {calcResult.subIndices.pm10}
              </span>
            </div>
            <input
              id="calc-pm10"
              type="range"
              min="0"
              max="500"
              step="1"
              value={Math.min(500, pm10)}
              onChange={(e) => setPm10(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-blue-700"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="calc-o3" className="font-semibold text-slate-800">
                Ground-Level Ozone O₃ (µg/m³)
              </label>
              <span className="font-mono tabular-nums text-slate-600">
                {o3.toFixed(1)} µg/m³ · Sub-index {calcResult.subIndices.o3}
              </span>
            </div>
            <input
              id="calc-o3"
              type="range"
              min="0"
              max="260"
              step="1"
              value={o3}
              onChange={(e) => setO3(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-blue-700"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="calc-no2" className="font-semibold text-slate-800">
                Nitrogen Dioxide NO₂ (µg/m³)
              </label>
              <span className="font-mono tabular-nums text-slate-600">
                {no2.toFixed(1)} µg/m³ · Sub-index {calcResult.subIndices.no2}
              </span>
            </div>
            <input
              id="calc-no2"
              type="range"
              min="0"
              max="250"
              step="1"
              value={no2}
              onChange={(e) => setNo2(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer accent-blue-700"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
