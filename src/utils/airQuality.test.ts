import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POLLUTANT_CATALOG,
  calculatePm25Aqi,
  calculatePm10Aqi,
  calculateOzoneAqi,
  calculateNo2Aqi,
  calculateCompositeAqi,
  calculateEuEaqiScore,
  clampNumericInput,
  getAqiCategory,
  getEuAqiCategory,
  getWhoRatio,
  computeUrbanMicroZones,
  getExposureGuidance,
  formatCompassDirection,
} from './airQuality';

test('clampNumericInput clamps invalid, negative, and oversized inputs cleanly', () => {
  assert.equal(clampNumericInput('42.5', 100), 42.5);
  assert.equal(clampNumericInput('-15', 100), 0);
  assert.equal(clampNumericInput('250', 100), 100);
  assert.equal(clampNumericInput('not-a-number', 100), 0);
  assert.equal(clampNumericInput('', 100), 0);
});

test('PM2.5 EPA 2024 breakpoints interpolate accurately across all tiers and non-finite inputs', () => {
  assert.equal(calculatePm25Aqi(Number.NaN), 0);
  assert.equal(calculatePm25Aqi(Number.POSITIVE_INFINITY), 0);
  assert.equal(calculatePm25Aqi(-5), 0);
  assert.equal(calculatePm25Aqi(0), 0);
  assert.equal(calculatePm25Aqi(9.0), 50);
  assert.equal(calculatePm25Aqi(9.1), 51);
  assert.equal(calculatePm25Aqi(35.4), 100);
  assert.equal(calculatePm25Aqi(55.4), 150);
  assert.equal(calculatePm25Aqi(125.4), 200);
  assert.equal(calculatePm25Aqi(225.4), 300);
  assert.equal(calculatePm25Aqi(325.4), 500);
  assert.equal(calculatePm25Aqi(600), 500);
});

test('PM10, O3, and NO2 sub-indices handle high tiers and non-finite values', () => {
  assert.equal(calculatePm10Aqi(Number.NaN), 0);
  assert.equal(calculatePm10Aqi(-10), 0);
  assert.equal(calculatePm10Aqi(54), 50);
  assert.equal(calculatePm10Aqi(154), 100);
  assert.equal(calculatePm10Aqi(254), 150);
  assert.equal(calculatePm10Aqi(354), 200);
  assert.equal(calculatePm10Aqi(424), 300);
  assert.equal(calculatePm10Aqi(700), 500);

  assert.equal(calculateOzoneAqi(Number.NaN), 0);
  assert.equal(calculateOzoneAqi(0), 0);
  assert.ok(calculateOzoneAqi(100) >= 40 && calculateOzoneAqi(100) <= 55);
  assert.ok(calculateOzoneAqi(250) >= 201);
  assert.equal(calculateOzoneAqi(600), 500);

  assert.equal(calculateNo2Aqi(Number.NaN), 0);
  assert.equal(calculateNo2Aqi(0), 0);
  assert.ok(calculateNo2Aqi(40) <= 50);
  assert.ok(calculateNo2Aqi(250) > 100);
  assert.ok(calculateNo2Aqi(1300) > 200);
  assert.equal(calculateNo2Aqi(5000), 500);
});

test('Composite AQI selects dominant pollutant sub-index and handles empty partial input', () => {
  const empty = calculateCompositeAqi({});
  assert.equal(empty.usAqi, 0);
  assert.equal(empty.euEaqiBand, 1);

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
    o3: 150,
    no2: 20,
  });
  assert.equal(o3Dominant.dominantPollutant, 'o3');
  assert.ok(o3Dominant.usAqi > 100);

  const no2Dominant = calculateCompositeAqi({
    pm25: 4,
    pm10: 10,
    o3: 30,
    no2: 280,
  });
  assert.equal(no2Dominant.dominantPollutant, 'no2');
});

test('EU EAQI scoring spans all 6 European air quality bands across pollutants', () => {
  assert.equal(calculateEuEaqiScore({ pm25: 5 }).band, 1);
  assert.equal(calculateEuEaqiScore({ pm25: 15 }).band, 2);
  assert.equal(calculateEuEaqiScore({ pm25: 22 }).band, 3);
  assert.equal(calculateEuEaqiScore({ pm25: 40 }).band, 4);
  assert.equal(calculateEuEaqiScore({ pm25: 65 }).band, 5);
  assert.equal(calculateEuEaqiScore({ pm25: 90 }).band, 6);
  assert.equal(calculateEuEaqiScore({ pm25: 90 }).label, 'Extremely Poor');
  assert.equal(calculateEuEaqiScore({ pm10: 160 }).band, 6);
  assert.equal(calculateEuEaqiScore({ no2: 250 }).band, 5);
  assert.equal(calculateEuEaqiScore({ o3: 260 }).band, 5);
  assert.equal(calculateEuEaqiScore({ pm25: Number.NaN }).band, 1);
});

test('US and EU AQI category classifications return explicit non-hue labels and NaN guards', () => {
  assert.equal(getAqiCategory(Number.NaN).id, 'good');
  assert.equal(getAqiCategory(-5).id, 'good');
  assert.equal(getAqiCategory(32).id, 'good');
  assert.equal(getAqiCategory(78).id, 'moderate');
  assert.equal(getAqiCategory(135).id, 'sensitive');
  assert.equal(getAqiCategory(175).id, 'unhealthy');
  assert.equal(getAqiCategory(240).id, 'very_unhealthy');
  assert.equal(getAqiCategory(350).id, 'hazardous');

  assert.equal(getEuAqiCategory(Number.NaN).label, 'Good');
  assert.equal(getEuAqiCategory(15).label, 'Good');
  assert.equal(getEuAqiCategory(30).label, 'Fair');
  assert.equal(getEuAqiCategory(50).label, 'Moderate');
  assert.equal(getEuAqiCategory(70).label, 'Poor');
  assert.equal(getEuAqiCategory(90).label, 'Very Poor');
  assert.equal(getEuAqiCategory(120).label, 'Extremely Poor');
});

test('WHO guideline ratio flags within limit, elevated, exceeded, and invalid inputs cleanly', () => {
  assert.equal(getWhoRatio(8, 15).statusLabel, 'Within Limit');
  assert.equal(getWhoRatio(13, 15).statusLabel, 'Elevated');
  assert.equal(getWhoRatio(24, 15).statusLabel, 'Exceeds WHO');
  assert.equal(getWhoRatio(10, 0).statusLabel, 'Exceeds WHO');
  assert.equal(getWhoRatio(Number.NaN, 15).statusLabel, 'Within Limit');
});

test('Urban micro-zones scale coherently with and without explicit cityUsAqi', () => {
  const calmZones = computeUrbanMicroZones(
    { pm25: 18, pm10: 36, no2: 34, o3: 62, so2: 8, co: 420 },
    4,
    72
  );
  const midWindZones = computeUrbanMicroZones(
    { pm25: 18, pm10: 36, no2: 34, o3: 62, so2: 8, co: 420 },
    12
  );
  const windyZones = computeUrbanMicroZones(
    { pm25: 18, pm10: 36, no2: 34, o3: 62, so2: 8, co: 420 },
    22,
    72
  );
  const calmTraffic = calmZones.find((z) => z.id === 'traffic')!;
  const midTraffic = midWindZones.find((z) => z.id === 'traffic')!;
  const windyTraffic = windyZones.find((z) => z.id === 'traffic')!;
  const residential = calmZones.find((z) => z.id === 'residential')!;
  const parkland = calmZones.find((z) => z.id === 'parkland')!;

  assert.ok(calmTraffic.estimatedAqi > parkland.estimatedAqi);
  assert.ok(calmTraffic.pm25 > midTraffic.pm25);
  assert.ok(midTraffic.pm25 > windyTraffic.pm25);
  assert.ok(Math.abs(residential.deltaFromCity) <= 8);
});

test('Exposure guidance covers all 4 AQI tiers and compass handles wraparound & NaN', () => {
  assert.equal(getExposureGuidance(50).activities[0]?.status, 'Recommended');
  assert.equal(getExposureGuidance(51).activities[1]?.status, 'Modify Intensity');
  assert.equal(getExposureGuidance(150).activities[0]?.status, 'Modify Intensity');
  assert.equal(getExposureGuidance(151).activities[0]?.status, 'Move Indoors');

  assert.equal(formatCompassDirection(0), 'N');
  assert.equal(formatCompassDirection(360), 'N');
  assert.equal(formatCompassDirection(-90), 'W');
  assert.equal(formatCompassDirection(225), 'SW');
  assert.equal(formatCompassDirection(Number.NaN), 'N');
});

test('POLLUTANT_CATALOG includes all 6 core urban pollutants with positive WHO limits', () => {
  assert.equal(POLLUTANT_CATALOG.length, 6);
  for (const item of POLLUTANT_CATALOG) {
    assert.ok(item.who24hLimit > 0);
    assert.ok(item.symbol.length > 0);
    assert.ok(item.unit.length > 0);
  }
});
