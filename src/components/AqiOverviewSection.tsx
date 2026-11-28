import { RefreshCw, Wind, Droplets, Thermometer, Sun } from 'lucide-react';
import {
  AqiScale,
  CityAirQualityData,
  POLLUTANT_CATALOG,
  calculateCompositeAqi,
  formatCompassDirection,
  getAqiCategory,
  getEuAqiCategory,
  getWhoRatio,
} from '../utils/airQuality';

interface AqiOverviewSectionProps {
  city: CityAirQualityData;
  scale: AqiScale;
  loading: boolean;
  onRefresh: () => void;
}

export function AqiOverviewSection({
  city,
  scale,
  loading,
  onRefresh,
}: AqiOverviewSectionProps) {
  const composite = calculateCompositeAqi(city.pollutants);
  const displayedScore = scale === 'us' ? city.usAqi : city.euAqi;
  const category =
    scale === 'us' ? getAqiCategory(city.usAqi) : getEuAqiCategory(city.euAqi);
  const dominantMeta = POLLUTANT_CATALOG.find((p) => p.key === composite.dominantPollutant);

  // Gauge geometry (220-degree arc from -200deg to +20deg)
  const maxGauge = scale === 'us' ? 300 : 120;
  const clampedFraction = Math.min(1, Math.max(0, displayedScore / maxGauge));
  const radius = 84;
  const cx = 110;
  const cy = 104;
  const startAngle = -205;
  const endAngle = 25;
  const totalSpan = endAngle - startAngle; // 230 deg
  const currentAngle = startAngle + totalSpan * clampedFraction;

  const polarToCartesian = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (a1: number, a2: number) => {
    const p1 = polarToCartesian(a1);
    const p2 = polarToCartesian(a2);
    const largeArc = a2 - a1 <= 180 ? 0 : 1;
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${p2.x.toFixed(
      2
    )} ${p2.y.toFixed(2)}`;
  };

  const needleTip = polarToCartesian(currentAngle);
  const observedTimeLabel = (() => {
    const dt = new Date(city.observedAt);
    if (Number.isNaN(dt.getTime())) return 'Recent';
    return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  })();

  return (
    <section
      id="overview"
      aria-labelledby="city-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      {/* Top Location Header Row */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1
            id="city-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            {city.name} Air Quality Index
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span>
              {city.region ? `${city.region}, ` : ''}
              {city.country}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {city.latitude.toFixed(2)}°, {city.longitude.toFixed(2)}°
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {city.source === 'live' ? 'Live Open-Meteo Telemetry' : 'Reference Urban Baseline'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Updated {observedTimeLabel}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{loading ? 'Refreshing…' : 'Refresh Reading'}</span>
        </button>
      </div>

      {/* Main Split: Left AQI Instrument Gauge + Weather | Right 6 Pollutant Breakdown */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left: Primary Focal AQI Gauge */}
        <div className="flex flex-col justify-between p-6 lg:col-span-5">
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
            <div className="relative shrink-0" data-testid="aqi-gauge">
              <svg
                width="220"
                height="156"
                viewBox="0 0 220 156"
                role="img"
                aria-label={`${scale === 'us' ? 'US EPA AQI' : 'EU EAQI'} score ${displayedScore}, ${category.label}`}
              >
                {/* Background Track */}
                <path
                  d={describeArc(startAngle, endAngle)}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                {/* Active Measurement Arc */}
                <path
                  d={describeArc(startAngle, Math.max(startAngle + 2, currentAngle))}
                  fill="none"
                  stroke={category.strokeHex}
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                {/* Indicator Marker */}
                <circle
                  cx={needleTip.x}
                  cy={needleTip.y}
                  r="6"
                  fill="#FFFFFF"
                  stroke={category.strokeHex}
                  strokeWidth="3.5"
                />
                {/* Central Numeric Value */}
                <text
                  x={cx}
                  y={cy - 4}
                  textAnchor="middle"
                  className="font-mono text-4xl font-semibold tabular-nums"
                  fill="#0F172A"
                >
                  {displayedScore}
                </text>
                <text
                  x={cx}
                  y={cy + 20}
                  textAnchor="middle"
                  className="font-mono text-[11px] font-medium"
                  fill="#64748B"
                >
                  {scale === 'us' ? 'US EPA AQI' : 'EU EAQI'}
                </text>
              </svg>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="text-xs font-medium text-slate-500">Air Quality Classification</div>
                <div className={`mt-0.5 font-display text-xl font-bold ${category.textClass}`}>
                  {category.label}
                </div>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">{category.summary}</p>
              <div className="text-xs text-slate-500">
                Primary Driver:{' '}
                <span className="font-semibold text-slate-800">
                  {dominantMeta?.symbol ?? 'PM2.5'} ({dominantMeta?.name ?? 'Fine Particulate'})
                </span>
              </div>
            </div>
          </div>

          {/* Atmospheric Dispersion Strip */}
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Wind className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>Wind</span>
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                {city.weather.windSpeedKmh} <span className="text-xs font-normal text-slate-500">km/h {formatCompassDirection(city.weather.windDirectionDeg)}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Droplets className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>Humidity</span>
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                {city.weather.humidityPct}
                <span className="text-xs font-normal text-slate-500">%</span>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Thermometer className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>Temp</span>
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                {city.weather.temperatureC}
                <span className="text-xs font-normal text-slate-500">°C</span>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Sun className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span>UV / Pollen</span>
              </div>
              <div className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-900">
                {city.uvIndex} <span className="text-xs font-normal text-slate-500">UV · {city.pollenIndex}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: 6-Pollutant Analytical Table */}
        <div className="p-6 lg:col-span-7">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Measured Urban Pollutants
            </h2>
            <span className="text-xs text-slate-500">Compared against WHO 2021 Guidelines</span>
          </div>

          <div className="divide-y divide-slate-100">
            {POLLUTANT_CATALOG.map((meta) => {
              const value = city.pollutants[meta.key];
              const who = getWhoRatio(value, meta.who24hLimit);
              const barPct = Math.min(100, Math.max(4, Math.round((value / (meta.who24hLimit * 1.5)) * 100)));
              const barColor =
                who.statusLabel === 'Within Limit'
                  ? 'bg-emerald-600'
                  : who.statusLabel === 'Elevated'
                  ? 'bg-amber-500'
                  : 'bg-rose-600';
              const statusColor =
                who.statusLabel === 'Within Limit'
                  ? 'text-emerald-700'
                  : who.statusLabel === 'Elevated'
                  ? 'text-amber-700'
                  : 'text-rose-700';

              return (
                <div
                  key={meta.key}
                  className="grid grid-cols-12 items-center gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="col-span-5 sm:col-span-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        {meta.symbol}
                      </span>
                      <span className="truncate text-xs text-slate-500">{meta.name}</span>
                    </div>
                  </div>

                  <div className="col-span-4 sm:col-span-5">
                    <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-100">
                      <div
                        className={`h-full transition-all duration-200 ${barColor}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{meta.whoLabel}</span>
                      <span className={`font-medium ${statusColor}`}>{who.statusLabel}</span>
                    </div>
                  </div>

                  <div className="col-span-3 text-right">
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {meta.key === 'co' ? Math.round(value).toLocaleString() : value.toFixed(1)}
                    </span>
                    <span className="ml-1 font-mono text-[11px] text-slate-400">{meta.unit}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
