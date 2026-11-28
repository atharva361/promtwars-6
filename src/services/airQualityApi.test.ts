import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CitySearchResult,
  clearApiCache,
  fetchCityAirQuality,
  findNearestPresetCity,
  searchUrbanCities,
  toCitySearchResult,
} from './airQualityApi';

test('searchUrbanCities returns default major hubs for blank queries', async () => {
  clearApiCache();
  const results = await searchUrbanCities('   ');
  assert.equal(results.length, 6);
  assert.equal(results[0]?.name, 'New York');
});

test('searchUrbanCities parses and caches live Open-Meteo geocoding responses', async () => {
  clearApiCache();
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = (async () => {
    fetchCount += 1;
    return new Response(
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
    );
  }) as typeof fetch;

  try {
    const first = await searchUrbanCities('Paris');
    const second = await searchUrbanCities('paris');
    assert.equal(first.length, 1);
    assert.equal(first[0]?.name, 'Paris');
    assert.equal(first[0]?.country, 'France');
    assert.equal(first[0]?.region, 'Île-de-France');
    assert.equal(second.length, 1);
    assert.equal(fetchCount, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('searchUrbanCities falls back to local catalog or synthetic station on HTTP error or empty results', async () => {
  clearApiCache();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ results: [] }), { status: 200 })) as typeof fetch;

  try {
    const localMatch = await searchUrbanCities('tokyo');
    assert.equal(localMatch[0]?.id, 'tokyo');

    const synthetic = await searchUrbanCities('Reykjavik');
    assert.equal(synthetic.length, 1);
    assert.equal(synthetic[0]?.name, 'Reykjavik');
    assert.equal(synthetic[0]?.country, 'Urban Monitoring Station');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchCityAirQuality integrates live payloads, handles missing weather, caches results, and respects forceRefresh', async () => {
  clearApiCache();
  const originalFetch = globalThis.fetch;
  const nowIso = new Date(Date.now() + 3600_000).toISOString().slice(0, 16);
  let aqFetchCount = 0;

  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes('air-quality-api.open-meteo.com')) {
      aqFetchCount += 1;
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

    // Simulate weather endpoint timeout/failure while AQ succeeds
    return new Response('Weather offline', { status: 503 });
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
    assert.equal(data.weather.windSpeedKmh, 19.4); // Preset weather fallback when weather API fails
    assert.equal(data.pollenIndex, 15);
    assert.equal(data.hourly.length, 14);
    assert.equal(aqFetchCount, 1);

    // Cached second call avoids network
    await fetchCityAirQuality(target);
    assert.equal(aqFetchCount, 1);

    // forceRefresh bypasses cache
    await fetchCityAirQuality(target, undefined, true);
    assert.equal(aqFetchCount, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchCityAirQuality propagates pre-aborted signals cleanly and falls back on server errors', async () => {
  clearApiCache();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('Service unavailable', { status: 500 })) as typeof fetch;

  try {
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(() =>
      fetchCityAirQuality(
        {
          id: 'delhi',
          name: 'Delhi',
          country: 'India',
          latitude: 28.61,
          longitude: 77.21,
          timezone: 'Asia/Kolkata',
        },
        controller.signal
      )
    );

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

test('findNearestPresetCity and toCitySearchResult map coordinates cleanly', () => {
  const nearTokyo = findNearestPresetCity(35.7, 139.7);
  assert.equal(nearTokyo.id, 'tokyo');

  const nearSydney = findNearestPresetCity(-33.8, 151.1);
  assert.equal(nearSydney.id, 'sydney');

  const mapped = toCitySearchResult(nearTokyo);
  assert.deepEqual(mapped, nearTokyo);
});
