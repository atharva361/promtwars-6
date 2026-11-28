import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePm25Aqi,
  calculatePm10Aqi,
  calculateOzoneAqi,
  calculateNo2Aqi,
  calculateCompositeAqi,
  getAqiCategory,
  getWhoRatio,
  computeUrbanMicroZones,
  getExposureGuidance,
  formatCompassDirection,
} from './airQuality';

test('PM2.5 EPA 2024 breakpoints interpolate accurately across tiers', () => {
  assert.equal(calculatePm25Aqi(0), 0);
  assert.equal(calculatePm25Aqi(9.0), 50);
  assert.equal(calculatePm25Aqi(9.1), 51);
  assert.equal(calculatePm25Aqi(35.4), 100);
  assert.equal(calculatePm25Aqi(55.4), 150);
  assert.equal(calculatePm25Aqi(125.4), 200);
  assert.equal(calculatePm25Aqi(225.4), 300);
});

test('PM10, O3, and NO2 sub-indices calculate non-negative valid AQI bounds', () => {
  assert.equal(calculatePm10Aqi(54), 50);
  assert.equal(calculatePm10Aqi(154), 100);
  assert.ok(calculateOzoneAqi(100) >= 40 && calculateOzoneAqi(100) <= 55);
  assert.ok(calculateNo2Aqi(40) <= 50);
  assert.equal(calculatePm10Aqi(-10), 0);
});

test('Composite AQI selects dominant pollutant sub-index', () => {
  const pmDominant = calculateCompositeAqi({
    pm25: 45,
    pm10: 60,
    o3: 50,
    no2: 30,
  });
  assert.equal(pmDominant.dominantPollutant, 'pm25');
  assert.ok(pmDominant.usAqi > 100 && pmDominant.usAqi <= 150);

  const o3Dominant = calculateCompositeAqi({
    pm25: 5,
    pm10: 15,
    o3: 150, // ~76.5 ppb -> Moderate/Sensitive (>100)
    no2: 20,
  });
  assert.equal(o3Dominant.dominantPollutant, 'o3');
  assert.ok(o3Dominant.usAqi > 100);
});

test('AQI category classification returns explicit non-hue labels', () => {
  assert.equal(getAqiCategory(32).id, 'good');
  assert.equal(getAqiCategory(78).id, 'moderate');
  assert.equal(getAqiCategory(135).id, 'sensitive');
  assert.equal(getAqiCategory(175).id, 'unhealthy');
  assert.equal(getAqiCategory(240).id, 'very_unhealthy');
  assert.equal(getAqiCategory(350).id, 'hazardous');
});

test('WHO guideline ratio flags within limit, elevated, and exceeded states', () => {
  assert.equal(getWhoRatio(8, 15).statusLabel, 'Within Limit');
  assert.equal(getWhoRatio(13, 15).statusLabel, 'Elevated');
  assert.equal(getWhoRatio(24, 15).statusLabel, 'Exceeds WHO');
});

test('Urban micro-zones show higher concentrations on traffic corridors than parkland', () => {
  const zones = computeUrbanMicroZones(
    { pm25: 18, pm10: 36, no2: 34, o3: 62, so2: 8, co: 420 },
    10,
    72
  );
  const traffic = zones.find((z) => z.id === 'traffic')!;
  const residential = zones.find((z) => z.id === 'residential')!;
  const parkland = zones.find((z) => z.id === 'parkland')!;
  assert.ok(traffic.estimatedAqi > parkland.estimatedAqi);
  assert.ok(traffic.pm25 > parkland.pm25);
  assert.ok(Math.abs(residential.deltaFromCity) <= 8);
});

test('Exposure guidance and compass direction format correctly', () => {
  const good = getExposureGuidance(30);
  const unhealthy = getExposureGuidance(170);
  assert.equal(good.activities[0].status, 'Recommended');
  assert.equal(unhealthy.activities[0].status, 'Move Indoors');
  assert.equal(formatCompassDirection(0), 'N');
  assert.equal(formatCompassDirection(225), 'SW');
});
