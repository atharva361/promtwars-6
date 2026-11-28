import { memo, useMemo, useState } from 'react';
import {
  AqiScale,
  HourlyForecastPoint,
  getAqiCategory,
  getEuAqiCategory,
} from '../utils/airQuality';
import {
  ForecastChartMetric,
  computeForecastChartLayout,
} from '../utils/chartGeometry';

interface ForecastChartSectionProps {
  cityName: string;
  hourly: HourlyForecastPoint[];
  scale: AqiScale;
}

const METRIC_META: Record<
  ForecastChartMetric,
  { label: string; unit: string; whoThreshold: number; stroke: string }
> = {
  aqi: { label: 'AQI', unit: 'index', whoThreshold: 50, stroke: '#1D4ED8' },
  pm25: { label: 'PM2.5', unit: 'µg/m³', whoThreshold: 15, stroke: '#0284C7' },
  pm10: { label: 'PM10', unit: 'µg/m³', whoThreshold: 45, stroke: '#0D9488' },
  o3: { label: 'O₃', unit: 'µg/m³', whoThreshold: 100, stroke: '#D97706' },
  no2: { label: 'NO₂', unit: 'µg/m³', whoThreshold: 25, stroke: '#4F46E5' },
};

export const ForecastChartSection = memo(function ForecastChartSection({
  cityName,
  hourly,
  scale,
}: ForecastChartSectionProps) {
  const [metric, setMetric] = useState<ForecastChartMetric>('aqi');
  const [horizonHours, setHorizonHours] = useState<24 | 48>(24);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const slice = useMemo(() => hourly.slice(0, horizonHours), [hourly, horizonHours]);
  const meta = METRIC_META[metric];
  const threshold = metric === 'aqi' && scale === 'eu' ? 40 : meta.whoThreshold;

  const layout = useMemo(
    () => computeForecastChartLayout(slice, metric, scale, threshold),
    [slice, metric, scale, threshold]
  );

  const activeIdx =
    hoverIdx !== null && hoverIdx < slice.length ? hoverIdx : 0;
  const activePoint = slice[activeIdx];
  const activeValue = layout.series[activeIdx] ?? 0;

  const activeCategory =
    metric === 'aqi'
      ? scale === 'us'
        ? getAqiCategory(activeValue).shortLabel
        : getEuAqiCategory(activeValue).shortLabel
      : activeValue <= threshold
      ? 'Within Guideline'
      : 'Above Guideline';

  const xLabelStep = horizonHours === 24 ? 4 : 8;

  const handleChartKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (slice.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHoverIdx((prev) => Math.min(slice.length - 1, (prev ?? 0) + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHoverIdx((prev) => Math.max(0, (prev ?? 0) - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHoverIdx(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHoverIdx(slice.length - 1);
    }
  };

  return (
    <section
      id="forecast"
      aria-labelledby="forecast-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2
            id="forecast-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            {cityName} Diurnal Dispersion Forecast
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Hourly concentration trajectory modeled with traffic and photochemical cycles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Metric Selector */}
          <div
            role="group"
            aria-label="Forecast pollutant channel"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            {(Object.keys(METRIC_META) as ForecastChartMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                aria-pressed={metric === m}
                className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  metric === m
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {METRIC_META[m].label}
              </button>
            ))}
          </div>

          {/* Horizon Toggle */}
          <div
            role="group"
            aria-label="Forecast time window"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => {
                setHorizonHours(24);
                setHoverIdx(null);
              }}
              aria-pressed={horizonHours === 24}
              className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                horizonHours === 24
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              24 Hours
            </button>
            <button
              type="button"
              onClick={() => {
                setHorizonHours(48);
                setHoverIdx(null);
              }}
              aria-pressed={horizonHours === 48}
              className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                horizonHours === 48
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              48 Hours
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Inspect HUD Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3" aria-live="polite">
          <span className="font-medium text-slate-500">Inspected Hour:</span>
          <span className="font-mono font-semibold text-slate-900">
            {activePoint?.label ?? 'Now'}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono font-semibold tabular-nums text-blue-700">
            {metric === 'aqi' ? Math.round(activeValue) : activeValue.toFixed(1)}{' '}
            {meta.unit}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-medium text-slate-700">{activeCategory}</span>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-slate-600">
          <span>
            Peak:{' '}
            <strong className="text-slate-900">
              {metric === 'aqi'
                ? Math.round(layout.stats.max)
                : layout.stats.max.toFixed(1)}
            </strong>
          </span>
          <span>
            Low:{' '}
            <strong className="text-slate-900">
              {metric === 'aqi'
                ? Math.round(layout.stats.min)
                : layout.stats.min.toFixed(1)}
            </strong>
          </span>
          <span>
            Avg:{' '}
            <strong className="text-slate-900">
              {metric === 'aqi'
                ? Math.round(layout.stats.avg)
                : layout.stats.avg.toFixed(1)}
            </strong>
          </span>
        </div>
      </div>

      {/* Calibrated SVG Time-Series Chart */}
      <div
        className="mt-3 w-full rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        data-testid="forecast-chart"
        tabIndex={0}
        role="application"
        aria-label={`${meta.label} forecast chart for ${cityName}. Use Left and Right arrow keys to inspect hours.`}
        onKeyDown={handleChartKeyDown}
      >
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="h-52 w-full cursor-crosshair select-none sm:h-60"
          role="img"
          aria-label={`${meta.label} forecast over next ${horizonHours} hours`}
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            if (slice.length <= 1) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * layout.width;
            const norm = Math.max(
              0,
              Math.min(1, (relX - layout.padL) / layout.plotW)
            );
            const idx = Math.round(norm * (slice.length - 1));
            setHoverIdx(idx);
          }}
        >
          <defs>
            <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.stroke} stopOpacity="0.16" />
              <stop offset="100%" stopColor={meta.stroke} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Y Grid Lines */}
          {layout.yTicks.map((tick) => {
            const y =
              layout.padT +
              layout.plotH -
              (tick / layout.yMax) * layout.plotH;
            return (
              <g key={tick}>
                <line
                  x1={layout.padL}
                  y1={y}
                  x2={layout.width - layout.padR}
                  y2={y}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
                <text
                  x={layout.padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="font-mono text-[11px] tabular-nums"
                  fill="#64748B"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Reference Threshold Line */}
          {layout.thresholdY >= layout.padT &&
            layout.thresholdY <= layout.padT + layout.plotH && (
              <g>
                <line
                  x1={layout.padL}
                  y1={layout.thresholdY}
                  x2={layout.width - layout.padR}
                  y2={layout.thresholdY}
                  stroke="#D97706"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={layout.width - layout.padR}
                  y={layout.thresholdY - 5}
                  textAnchor="end"
                  className="font-mono text-[11px]"
                  fill="#B45309"
                >
                  {metric === 'aqi'
                    ? `Guideline (${threshold})`
                    : `WHO Limit (${threshold})`}
                </text>
              </g>
            )}

          {/* Area & Trajectory Line */}
          {layout.areaPath && (
            <path d={layout.areaPath} fill="url(#forecastFill)" />
          )}
          {layout.polylinePoints && (
            <polyline
              fill="none"
              stroke={meta.stroke}
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={layout.polylinePoints}
            />
          )}

          {/* X-Axis Hour Labels */}
          {slice.map((pt, i) => {
            if (i % xLabelStep !== 0 && i !== slice.length - 1) return null;
            const x = layout.coords[i]?.x ?? layout.padL;
            return (
              <text
                key={pt.timeIso + i}
                x={x}
                y={layout.height - 10}
                textAnchor="middle"
                className="font-mono text-[11px]"
                fill="#64748B"
              >
                {pt.label}
              </text>
            );
          })}

          {/* Crosshair & Active Data Marker */}
          {slice.length > 0 && layout.coords[activeIdx] && (
            <g>
              <line
                x1={layout.coords[activeIdx].x}
                y1={layout.padT}
                x2={layout.coords[activeIdx].x}
                y2={layout.padT + layout.plotH}
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={layout.coords[activeIdx].x}
                cy={layout.coords[activeIdx].y}
                r="4.5"
                fill="#FFFFFF"
                stroke={meta.stroke}
                strokeWidth="2.5"
              />
            </g>
          )}
        </svg>
      </div>
    </section>
  );
});
