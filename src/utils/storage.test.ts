import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_COMPARED_CITIES,
  MAX_SAVED_CITIES,
  StorageLike,
  WATCHLIST_STORAGE_KEY,
  isValidCitySearchResult,
  loadSavedScale,
  loadSavedWatchlist,
  saveScale,
  saveWatchlist,
  toggleComparisonCity,
  toggleWatchlistCity,
} from './storage';
import { buildCityDataFromSeed, URBAN_CITY_SEEDS } from '../data/urbanPresets';
import { CitySearchResult } from '../services/airQualityApi';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
}

function makeCityResult(id: string): CitySearchResult {
  return {
    id,
    name: `City ${id}`,
    country: 'Testland',
    latitude: 10,
    longitude: 20,
    timezone: 'UTC',
  };
}

test('isValidCitySearchResult rejects malformed entries', () => {
  assert.equal(isValidCitySearchResult(null), false);
  assert.equal(isValidCitySearchResult({ id: '', name: 'A' }), false);
  assert.equal(
    isValidCitySearchResult({
      id: 'ny',
      name: 'New York',
      country: 'US',
      latitude: Number.NaN,
      longitude: -74,
      timezone: 'UTC',
    }),
    false
  );
  assert.equal(isValidCitySearchResult(makeCityResult('paris')), true);
});

test('loadSavedWatchlist handles corrupt JSON and filters invalid items', () => {
  const storage = createMemoryStorage();
  storage.setItem(WATCHLIST_STORAGE_KEY, '{broken json');
  assert.deepEqual(loadSavedWatchlist(storage), []);

  storage.setItem(
    WATCHLIST_STORAGE_KEY,
    JSON.stringify([makeCityResult('tokyo'), { invalid: true }, makeCityResult('paris')])
  );
  const loaded = loadSavedWatchlist(storage);
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0].id, 'tokyo');
  assert.equal(loaded[1].id, 'paris');
});

test('saveWatchlist and toggleWatchlistCity enforce MAX_SAVED_CITIES cap', () => {
  const storage = createMemoryStorage();
  let list: CitySearchResult[] = [];
  for (let i = 0; i < MAX_SAVED_CITIES + 2; i++) {
    list = toggleWatchlistCity(list, makeCityResult(`c${i}`));
  }
  assert.equal(list.length, MAX_SAVED_CITIES);
  saveWatchlist(list, storage);
  assert.equal(loadSavedWatchlist(storage).length, MAX_SAVED_CITIES);

  // Toggling an existing city removes it
  const removed = toggleWatchlistCity(list, list[0]);
  assert.equal(removed.length, MAX_SAVED_CITIES - 1);
});

test('loadSavedScale and saveScale validate scale tokens', () => {
  const storage = createMemoryStorage();
  assert.equal(loadSavedScale(storage), 'us');
  saveScale('eu', storage);
  assert.equal(loadSavedScale(storage), 'eu');
  storage.setItem('aeropulse_aqi_scale_v1', 'invalid');
  assert.equal(loadSavedScale(storage), 'us');
});

test('toggleComparisonCity adds, removes, and rolls FIFO at MAX_COMPARED_CITIES', () => {
  const cities = URBAN_CITY_SEEDS.slice(0, 4).map(buildCityDataFromSeed);
  let compared = [cities[0], cities[1]];
  compared = toggleComparisonCity(compared, cities[2]);
  assert.equal(compared.length, MAX_COMPARED_CITIES);

  // Adding a 4th city evicts oldest
  compared = toggleComparisonCity(compared, cities[3]);
  assert.equal(compared.length, MAX_COMPARED_CITIES);
  assert.equal(compared.some((c) => c.id === cities[0].id), false);
  assert.equal(compared.some((c) => c.id === cities[3].id), true);

  // Toggling existing removes it
  compared = toggleComparisonCity(compared, cities[3]);
  assert.equal(compared.length, MAX_COMPARED_CITIES - 1);
});
