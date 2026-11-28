import { memo, useEffect, useMemo, useState } from 'react';
import {
  ActivityGuidance,
  CityAirQualityData,
  POLLUTANT_CATALOG,
  calculateCompositeAqi,
  clampNumericInput,
  getAqiCategory,
  getExposureGuidance,
} from '../utils/airQuality';

interface HealthAndCalculatorSectionProps {
  activeCity: CityAirQualityData;
}

function getActivityStatusTone(status: ActivityGuidance['status']): string {
  if (status === 'Recommended') return 'text-emerald-700';
  if (status === 'Modify Intensity') return 'text-amber-700';
  return 'text-rose-700';
}

export const HealthAndCalculatorSection = memo(function HealthAndCalculatorSection({
  activeCity,
}: HealthAndCalculatorSectionProps) {
  const guidance = useMemo(
    () => getExposureGuidance(activeCity.usAqi),
    [activeCity.usAqi]
  );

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

  const calcResult = useMemo(
    () => calculateCompositeAqi({ pm25, pm10, o3, no2 }),
    [pm25, pm10, o3, no2]
  );
  const calcCategory = useMemo(
    () => getAqiCategory(calcResult.usAqi),
    [calcResult.usAqi]
  );
  const dominantMeta = POLLUTANT_CATALOG.find(
    (p) => p.key === calcResult.dominantPollutant
  );

  const handleSyncCity = () => {
    setPm25(activeCity.pollutants.pm25);
    setPm10(activeCity.pollutants.pm10);
    setO3(activeCity.pollutants.o3);
    setNo2(activeCity.pollutants.no2);
  };

  const sliders = [
    {
      id: 'calc-pm25',
      numId: 'calc-pm25-num',
      label: 'PM2.5 Fine Particulate (µg/m³)',
      value: pm25,
      onChange: setPm25,
      max: 350,
      step: 0.5,
      subIndex: calcResult.subIndices.pm25,
    },
    {
      id: 'calc-pm10',
      numId: 'calc-pm10-num',
      label: 'PM10 Coarse Particulate (µg/m³)',
      value: pm10,
      onChange: setPm10,
      max: 500,
      step: 1,
      subIndex: calcResult.subIndices.pm10,
    },
    {
      id: 'calc-o3',
      numId: 'calc-o3-num',
      label: 'Ground-Level Ozone O₃ (µg/m³)',
      value: o3,
      onChange: setO3,
      max: 260,
      step: 1,
      subIndex: calcResult.subIndices.o3,
    },
    {
      id: 'calc-no2',
      numId: 'calc-no2-num',
      label: 'Nitrogen Dioxide NO₂ (µg/m³)',
      value: no2,
      onChange: setNo2,
      max: 250,
      step: 1,
      subIndex: calcResult.subIndices.no2,
    },
  ];

  return (
    <section
      id="calculator"
      aria-labelledby="guidance-heading"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Health & Outdoor Activity Guidance */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
        <div className="border-b border-slate-100 pb-4">
          <h2
            id="guidance-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Health & Outdoor Exposure Guidance
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Evidence-based recommendations calibrated for {activeCity.name} (US AQI{' '}
            {activeCity.usAqi})
          </p>
        </div>

        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          <div className="py-3 first:pt-0">
            <dt className="text-xs font-semibold text-slate-500">
              General Population
            </dt>
            <dd className="mt-1 text-slate-800">{guidance.generalPublic}</dd>
          </div>
          <div className="py-3">
            <dt className="text-xs font-semibold text-slate-500">
              Sensitive Groups (Asthma, Children, Elderly)
            </dt>
            <dd className="mt-1 text-slate-800">{guidance.sensitiveGroups}</dd>
          </div>
          <div className="py-3">
            <dt className="text-xs font-semibold text-slate-500">
              Indoor Ventilation & Filtration
            </dt>
            <dd className="mt-1 text-slate-800">{guidance.ventilation}</dd>
          </div>
          <div className="py-3 last:pb-0">
            <dt className="text-xs font-semibold text-slate-500">Respirator Note</dt>
            <dd className="mt-1 text-slate-800">{guidance.maskGuidance}</dd>
          </div>
        </dl>

        <div className="mt-5 border-t border-slate-200 pt-4">
          <h3 className="text-xs font-semibold text-slate-500">
            Activity Suitability Matrix
          </h3>
          <div className="mt-2 divide-y divide-slate-100">
            {guidance.activities.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-2.5 text-xs"
              >
                <span className="font-medium text-slate-900">{item.activity}</span>
                <div className="flex items-center gap-3 text-right">
                  <span className="text-slate-500">{item.windowNote}</span>
                  <span className={`font-semibold ${getActivityStatusTone(item.status)}`}>
                    {item.status}
                  </span>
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
            className="min-h-8 rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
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
            <div className="text-xs font-medium text-slate-600">
              Simulated Composite Index
            </div>
            <div
              className={`mt-0.5 font-display text-lg font-bold ${calcCategory.textClass}`}
            >
              {calcCategory.label}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">
              Instantaneous EPA 2024 · Dominant: {dominantMeta?.symbol ?? 'PM2.5'} · EU Band{' '}
              {calcResult.euEaqiBand}/6 ({calcResult.euEaqiLabel})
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
          {sliders.map((ctrl) => (
            <div key={ctrl.id}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label htmlFor={ctrl.id} className="font-semibold text-slate-800">
                  {ctrl.label}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={ctrl.numId}
                    type="number"
                    min={0}
                    max={ctrl.max}
                    step={ctrl.step}
                    aria-label={`${ctrl.label} numeric value`}
                    value={ctrl.value}
                    onChange={(e) =>
                      ctrl.onChange(clampNumericInput(e.target.value, ctrl.max))
                    }
                    className="h-7 w-20 rounded border border-slate-200 bg-slate-50 px-2 text-right font-mono text-xs tabular-nums text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                  />
                  <span className="font-mono tabular-nums text-slate-500">
                    Sub-index {ctrl.subIndex}
                  </span>
                </div>
              </div>
              <input
                id={ctrl.id}
                type="range"
                min={0}
                max={ctrl.max}
                step={ctrl.step}
                value={Math.min(ctrl.max, ctrl.value)}
                aria-valuetext={`${ctrl.value} µg/m³, sub-index ${ctrl.subIndex}`}
                onChange={(e) => ctrl.onChange(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer accent-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
