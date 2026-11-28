import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CitySearchResult,
  fetchCityAirQuality,
  findNearestPresetCity,
  searchUrbanCities,
} from './airQualityApi';

test('searchUrbanCities returns default major hubs for blank queries', async () => {
  const results = await searchUrbanCities('   ');
  assert.equal(results.length, 6);
  assert.equal(results[0].name, 'New York');
});

test('searchUrbanCities parses live Open-Meteo geocoding responses cleanly', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        results: [
          {
            id: 2988507,
            name: 'Paris',
            country: 'France',
            admin1: 'Île-de-France',
            latitude: 48.8534,
            longitude: 2.3488,
            timezone: 'Europe/Paris',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;

  try {
    const results = await searchUrbanCities('Paris');
    assert.equal(results.length, 1);
    assert.equal(results[0].name, 'Paris');
    assert.equal(results[0].country, 'France');
    assert.equal(results[0].region, 'Île-de-France');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('searchUrbanCities falls back to local catalog or deterministic entry when offline', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error('Network unreachable');
  }) as typeof fetch;

  try {
    const localMatch = await searchUrbanCities('tokyo');
    assert.equal(localMatch[0].id, 'tokyo');

    const synthetic = await searchUrbanCities('Reykjavik');
    assert.equal(synthetic.length, 1);
    assert.equal(synthetic[0].name, 'Reykjavik');
    assert.equal(synthetic[0].country, 'Urban Monitoring Station');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchCityAirQuality integrates live air quality + weather payloads', async () => {
  const originalFetch = globalThis.fetch;
  const nowIso = new Date(Date.now() + 3600_000).toISOString().slice(0, 16);

  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('air-quality-api.open-meteo.com')) {
      return new Response(
        JSON.stringify({
          timezone: 'Europe/London',
          current: {
            time: nowIso,
            us_aqi: 42,
            european_aqi: 26,
            pm10: 14.2,
            pm2_5: 7.5,
            carbon_monoxide: 245,
            nitrogen_dioxide: 19.8,
            sulphur_dioxide: 2.6,
            ozone: 52.4,
            uv_index: 2.1,
            alder_pollen: 4,
            birch_pollen: 6,
            grass_pollen: 5,
          },
          hourly: {
            time: Array.from({ length: 14 }, (_, i) =>
              new Date(Date.now() + i * 3600_000).toISOString()
            ),
            pm2_5: Array(14).fill(7.5),
            pm10: Array(14).fill(14.2),
            us_aqi: Array(14).fill(42),
            european_aqi: Array(14).fill(26),
            ozone: Array(14).fill(52.4),
            nitrogen_dioxide: Array(14).fill(19.8),
          },
        }),
        { status: 200 }
      );
    }

    return new Response(
      JSON.stringify({
        current: {
          temperature_2m: 12.4,
          relative_humidity_2m: 70,
          wind_speed_10m: 18.5,
          wind_direction_10m: 230,
        },
      }),
      { status: 200 }
    );
  }) as typeof fetch;

  const target: CitySearchResult = {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    latitude: 51.5,
    longitude: -0.12,
    timezone: 'Europe/London',
  };

  try {
    const data = await fetchCityAirQuality(target);
    assert.equal(data.source, 'live');
    assert.equal(data.usAqi, 42);
    assert.equal(data.euAqi, 26);
    assert.equal(data.pollutants.pm25, 7.5);
    assert.equal(data.weather.windSpeedKmh, 18.5);
    assert.equal(data.pollenIndex, 15);
    assert.equal(data.hourly.length, 14);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchCityAirQuality falls back to baseline on HTTP 500 or offline error', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('Service unavailable', { status: 500 })) as typeof fetch;

  try {
    const presetFallback = await fetchCityAirQuality({
      id: 'delhi',
      name: 'Delhi',
      country: 'India',
      latitude: 28.61,
      longitude: 77.21,
      timezone: 'Asia/Kolkata',
    });
    assert.equal(presetFallback.source, 'baseline');
    assert.equal(presetFallback.id, 'delhi');
    assert.equal(presetFallback.hourly.length, 48);

    const customFallback = await fetchCityAirQuality({
      id: 'oslo-custom',
      name: 'Oslo',
      country: 'Norway',
      latitude: 59.91,
      longitude: 10.75,
      timezone: 'Europe/Oslo',
    });
    assert.equal(customFallback.source, 'baseline');
    assert.equal(customFallback.name, 'Oslo');
    assert.ok(customFallback.usAqi > 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('findNearestPresetCity resolves closest urban hub by coordinates', () => {
  const nearTokyo = findNearestPresetCity(35.7, 139.7);
  assert.equal(nearTokyo.id, 'tokyo');

  const nearSydney = findNearestPresetCity(-33.8, 151.1);
  assert.equal(nearSydney.id, 'sydney');
});
