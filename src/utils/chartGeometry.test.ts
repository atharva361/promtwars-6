import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAqiGaugeGeometry,
  computeForecastChartLayout,
} from './chartGeometry';
import { HourlyForecastPoint } from './airQuality';

function makePoints(count: number): HourlyForecastPoint[] {
  return Array.from({ length: count }, (_, i) => ({
    timeIso: `2026-11-28T${String(i % 24).padStart(2, '0')}:00:00Z`,
    label: i === 0 ? 'Now' : `${i}h`,
    usAqi: 30 + i * 5,
    euAqi: 20 + i * 3,
    pm25: 8 + i * 1.5,
    pm10: 16 + i * 2,
    o3: 45 + i * 2,
    no2: 18 + i,
  }));
}

test('computeAqiGaugeGeometry clamps fractions cleanly and produces valid SVG paths', () => {
  const zero = computeAqiGaugeGeometry(-10, 'us');
  assert.equal(zero.clampedFraction, 0);
  assert.ok(zero.trackPath.startsWith('M '));
  assert.ok(zero.activePath.startsWith('M '));

  const midUs = computeAqiGaugeGeometry(150, 'us');
  assert.equal(midUs.clampedFraction, 0.5);

  const overEu = computeAqiGaugeGeometry(200, 'eu');
  assert.equal(overEu.clampedFraction, 1);

  const nanSafe = computeAqiGaugeGeometry(Number.NaN, 'us');
  assert.equal(nanSafe.clampedFraction, 0);
});

test('computeForecastChartLayout handles empty, single-point, and NaN inputs safely', () => {
  const empty = computeForecastChartLayout([], 'aqi', 'us', 50);
  assert.equal(empty.series.length, 0);
  assert.deepEqual(empty.stats, { min: 0, max: 0, avg: 0 });
  assert.equal(empty.polylinePoints, '');
  assert.equal(empty.areaPath, '');

  const single = computeForecastChartLayout(makePoints(1), 'pm25', 'us', 15);
  assert.equal(single.coords.length, 1);
  assert.equal(single.coords[0]?.x, single.padL);
  assert.equal(single.stats.min, 8);
  assert.equal(single.stats.max, 8);

  const noisyPoint: HourlyForecastPoint = {
    timeIso: '2026-11-28T00:00:00Z',
    label: 'Now',
    usAqi: Number.NaN,
    euAqi: Number.POSITIVE_INFINITY,
    pm25: -5,
    pm10: 10,
    o3: 40,
    no2: 15,
  };
  const sanitized = computeForecastChartLayout([noisyPoint], 'aqi', 'us', Number.NaN);
  assert.equal(sanitized.series[0], 0);
  assert.ok(!sanitized.polylinePoints.includes('NaN'));
});

test('computeForecastChartLayout computes accurate stats, ticks, and SVG paths across all metrics', () => {
  const pts = makePoints(6);
  const layout = computeForecastChartLayout(pts, 'aqi', 'us', 50);
  assert.equal(layout.series.length, 6);
  assert.equal(layout.stats.min, 30);
  assert.equal(layout.stats.max, 55);
  assert.equal(layout.stats.avg, 42.5);
  assert.equal(layout.yTicks.length, 5);
  assert.ok(layout.areaPath.endsWith('Z'));
  assert.equal(layout.polylinePoints.split(' ').length, 6);

  const euLayout = computeForecastChartLayout(pts, 'aqi', 'eu', 40);
  assert.equal(euLayout.stats.min, 20);
  assert.equal(euLayout.stats.max, 35);

  const o3Layout = computeForecastChartLayout(pts, 'o3', 'us', 100);
  assert.equal(o3Layout.stats.min, 45);
  const no2Layout = computeForecastChartLayout(pts, 'no2', 'us', 25);
  assert.equal(no2Layout.stats.min, 18);
  const pm10Layout = computeForecastChartLayout(pts, 'pm10', 'us', 45);
  assert.equal(pm10Layout.stats.min, 16);
});
