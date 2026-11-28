import { AqiScale, HourlyForecastPoint } from './airQuality';

export interface GaugeGeometry {
  cx: number;
  cy: number;
  radius: number;
  trackPath: string;
  activePath: string;
  needleTip: { x: number; y: number };
  clampedFraction: number;
}

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeSvgArc(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, radius, startDeg);
  const p2 = polarToCartesian(cx, cy, radius, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${p2.x.toFixed(
    2
  )} ${p2.y.toFixed(2)}`;
}

/**
 * Computes SVG geometry for the 230-degree semicircular AQI instrument gauge.
 */
export function computeAqiGaugeGeometry(
  score: number,
  scale: AqiScale
): GaugeGeometry {
  const maxGauge = scale === 'us' ? 300 : 120;
  const safeScore = Number.isFinite(score) ? score : 0;
  const clampedFraction = Math.min(1, Math.max(0, safeScore / maxGauge));

  const radius = 84;
  const cx = 110;
  const cy = 104;
  const startAngle = -205;
  const endAngle = 25;
  const totalSpan = endAngle - startAngle;
  const currentAngle = startAngle + totalSpan * clampedFraction;

  return {
    cx,
    cy,
    radius,
    trackPath: describeSvgArc(cx, cy, radius, startAngle, endAngle),
    activePath: describeSvgArc(
      cx,
      cy,
      radius,
      startAngle,
      Math.max(startAngle + 2, currentAngle)
    ),
    needleTip: polarToCartesian(cx, cy, radius, currentAngle),
    clampedFraction,
  };
}

export type ForecastChartMetric = 'aqi' | 'pm25' | 'pm10' | 'o3' | 'no2';

export interface ForecastChartLayout {
  width: number;
  height: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
  plotW: number;
  plotH: number;
  series: number[];
  stats: { min: number; max: number; avg: number };
  yMax: number;
  yTicks: number[];
  thresholdY: number;
  polylinePoints: string;
  areaPath: string;
  coords: Array<{ x: number; y: number }>;
}

/**
 * Computes pure SVG scaling, paths, ticks, and summary statistics for the forecast chart.
 */
export function computeForecastChartLayout(
  slice: HourlyForecastPoint[],
  metric: ForecastChartMetric,
  scale: AqiScale,
  threshold: number
): ForecastChartLayout {
  const width = 920;
  const height = 240;
  const padL = 48;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const series = slice.map((pt) => {
    const raw = metric === 'aqi' ? (scale === 'us' ? pt.usAqi : pt.euAqi) : pt[metric];
    return Number.isFinite(raw) ? Math.max(0, raw) : 0;
  });

  const safeThreshold = Number.isFinite(threshold) ? Math.max(0, threshold) : 0;

  const stats =
    series.length === 0
      ? { min: 0, max: 0, avg: 0 }
      : {
          min: Math.min(...series),
          max: Math.max(...series),
          avg: series.reduce((a, b) => a + b, 0) / series.length,
        };

  const yMax = Math.max(safeThreshold * 1.25, stats.max * 1.15, 10);
  const yMin = 0;

  const getX = (i: number) =>
    slice.length <= 1 ? padL : padL + (i / (slice.length - 1)) * plotW;
  const getY = (val: number) =>
    padT + plotH - ((val - yMin) / (yMax - yMin)) * plotH;

  const coords = series.map((v, i) => ({ x: getX(i), y: getY(v) }));
  const polylinePoints = coords
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const areaPath =
    firstCoord && lastCoord
      ? `M ${firstCoord.x.toFixed(1)},${(padT + plotH).toFixed(1)} L ${coords
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' L ')} L ${lastCoord.x.toFixed(1)},${(
          padT + plotH
        ).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  return {
    width,
    height,
    padL,
    padR,
    padT,
    padB,
    plotW,
    plotH,
    series,
    stats,
    yMax,
    yTicks,
    thresholdY: getY(safeThreshold),
    polylinePoints,
    areaPath,
    coords,
  };
}
