import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FEATURED_CITY_IDS,
  URBAN_CITY_SEEDS,
  buildCityDataFromSeed,
  buildHourlyForecastFromBaseline,
} from './urbanPresets';

test('URBAN_CITY_SEEDS contains valid unique global cities and featured hubs resolve', () => {
  const ids = new Set(URBAN_CITY_SEEDS.map((s) => s.id));
  assert.equal(ids.size, URBAN_CITY_SEEDS.length);
  assert.ok(URBAN_CITY_SEEDS.length >= 10);

  for (const featuredId of FEATURED_CITY_IDS) {
    assert.ok(ids.has(featuredId), `Missing featured city id: ${featuredId}`);
  }

  for (const seed of URBAN_CITY_SEEDS) {
    assert.ok(seed.latitude >= -90 && seed.latitude <= 90);
    assert.ok(seed.longitude >= -180 && seed.longitude <= 180);
    assert.ok(seed.pollutants.pm25 > 0);
    assert.ok(seed.weather.windSpeedKmh >= 0);
  }
});

test('buildHourlyForecastFromBaseline generates 48 hourly points starting at Now', () => {
  const seed = URBAN_CITY_SEEDS[0]!;
  const hourly = buildHourlyForecastFromBaseline(
    seed.pollutants,
    3,
    '2026-11-28T10:15:00Z'
  );
  assert.equal(hourly.length, 48);
  assert.equal(hourly[0]?.label, 'Now');

  for (const pt of hourly) {
    assert.ok(pt.usAqi >= 0 && pt.usAqi <= 500);
    assert.ok(pt.euAqi >= 0);
    assert.ok(pt.pm25 >= 2);
    assert.ok(pt.o3 >= 12);
  }
});

test('buildCityDataFromSeed builds complete baseline CityAirQualityData', () => {
  const delhi = URBAN_CITY_SEEDS.find((s) => s.id === 'delhi')!;
  const built = buildCityDataFromSeed(delhi);
  assert.equal(built.id, 'delhi');
  assert.equal(built.source, 'baseline');
  assert.ok(built.usAqi > 150);
  assert.equal(built.hourly.length, 48);
});
