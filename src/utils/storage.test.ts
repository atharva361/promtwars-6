import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADOPTED_ACTIONS_STORAGE_KEY,
  LIFESTYLE_STORAGE_KEY,
  MAX_COMPARED_CITIES,
  MAX_SAVED_CITIES,
  SCALE_STORAGE_KEY,
  StorageLike,
  WATCHLIST_STORAGE_KEY,
  isValidCitySearchResult,
  loadAdoptedActionIds,
  loadLifestyleProfile,
  loadSavedScale,
  loadSavedWatchlist,
  saveAdoptedActionIds,
  saveLifestyleProfile,
  saveScale,
  saveWatchlist,
  toggleComparisonCity,
  toggleWatchlistCity,
} from './storage';
import { buildCityDataFromSeed, URBAN_CITY_SEEDS } from '../data/urbanPresets';
import { CitySearchResult } from '../services/airQualityApi';
import { DEFAULT_LIFESTYLE_PROFILE } from './sustainableActions';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
}

function createThrowingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error('Storage access denied');
    },
    setItem: () => {
      throw new Error('Quota exceeded');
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

test('loadSavedWatchlist handles null, throwing, non-array, and corrupt JSON safely', () => {
  assert.deepEqual(loadSavedWatchlist(null), []);
  assert.deepEqual(loadSavedWatchlist(createThrowingStorage()), []);

  const storage = createMemoryStorage();
  storage.setItem(WATCHLIST_STORAGE_KEY, '{broken json');
  assert.deepEqual(loadSavedWatchlist(storage), []);

  storage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify({ notAnArray: true }));
  assert.deepEqual(loadSavedWatchlist(storage), []);

  storage.setItem(
    WATCHLIST_STORAGE_KEY,
    JSON.stringify([makeCityResult('tokyo'), { invalid: true }, makeCityResult('paris')])
  );
  const loaded = loadSavedWatchlist(storage);
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0]?.id, 'tokyo');
  assert.equal(loaded[1]?.id, 'paris');
});

test('saveWatchlist and toggleWatchlistCity enforce MAX_SAVED_CITIES cap and tolerate errors', () => {
  const storage = createMemoryStorage();
  let list: CitySearchResult[] = [];
  for (let i = 0; i < MAX_SAVED_CITIES + 2; i++) {
    list = toggleWatchlistCity(list, makeCityResult(`c${i}`));
  }
  assert.equal(list.length, MAX_SAVED_CITIES);
  saveWatchlist(list, storage);
  assert.equal(loadSavedWatchlist(storage).length, MAX_SAVED_CITIES);

  saveWatchlist(list, null);
  saveWatchlist(list, createThrowingStorage());

  const removed = toggleWatchlistCity(list, list[0]!);
  assert.equal(removed.length, MAX_SAVED_CITIES - 1);
});

test('loadSavedScale and saveScale validate scale tokens and tolerate storage errors', () => {
  assert.equal(loadSavedScale(null), 'us');
  assert.equal(loadSavedScale(createThrowingStorage()), 'us');
  saveScale('eu', null);
  saveScale('eu', createThrowingStorage());

  const storage = createMemoryStorage();
  assert.equal(loadSavedScale(storage), 'us');
  saveScale('eu', storage);
  assert.equal(loadSavedScale(storage), 'eu');
  storage.setItem(SCALE_STORAGE_KEY, 'invalid');
  assert.equal(loadSavedScale(storage), 'us');
});

test('toggleComparisonCity adds, removes, and rolls FIFO at MAX_COMPARED_CITIES', () => {
  const cities = URBAN_CITY_SEEDS.slice(0, 4).map(buildCityDataFromSeed);
  let compared = [cities[0]!, cities[1]!];
  compared = toggleComparisonCity(compared, cities[2]!);
  assert.equal(compared.length, MAX_COMPARED_CITIES);

  compared = toggleComparisonCity(compared, cities[3]!);
  assert.equal(compared.length, MAX_COMPARED_CITIES);
  assert.equal(compared.some((c) => c.id === cities[0]!.id), false);
  assert.equal(compared.some((c) => c.id === cities[3]!.id), true);

  compared = toggleComparisonCity(compared, cities[3]!);
  assert.equal(compared.length, MAX_COMPARED_CITIES - 1);
});

test('loadLifestyleProfile and loadAdoptedActionIds validate corrupt, null, and throwing storage states', () => {
  assert.deepEqual(loadLifestyleProfile(null), DEFAULT_LIFESTYLE_PROFILE);
  assert.deepEqual(loadLifestyleProfile(createThrowingStorage()), DEFAULT_LIFESTYLE_PROFILE);
  assert.deepEqual(loadAdoptedActionIds(null), [
    'routine-shift-commute',
    'indoor-ventilation-hack',
  ]);
  assert.deepEqual(loadAdoptedActionIds(createThrowingStorage()), []);

  saveLifestyleProfile(DEFAULT_LIFESTYLE_PROFILE, null);
  saveLifestyleProfile(DEFAULT_LIFESTYLE_PROFILE, createThrowingStorage());
  saveAdoptedActionIds([], null);
  saveAdoptedActionIds([], createThrowingStorage());

  const storage = createMemoryStorage();
  assert.deepEqual(loadLifestyleProfile(storage), DEFAULT_LIFESTYLE_PROFILE);

  storage.setItem(LIFESTYLE_STORAGE_KEY, '{corrupt');
  assert.deepEqual(loadLifestyleProfile(storage), DEFAULT_LIFESTYLE_PROFILE);

  storage.setItem(LIFESTYLE_STORAGE_KEY, 'null');
  assert.deepEqual(loadLifestyleProfile(storage), DEFAULT_LIFESTYLE_PROFILE);

  storage.setItem(
    LIFESTYLE_STORAGE_KEY,
    JSON.stringify({
      commute: 'invalid',
      homeType: 'bad_home',
      cookingFuel: 'electric',
      activity: 'bad_activity',
    })
  );
  const sanitized = loadLifestyleProfile(storage);
  assert.equal(sanitized.commute, DEFAULT_LIFESTYLE_PROFILE.commute);
  assert.equal(sanitized.homeType, DEFAULT_LIFESTYLE_PROFILE.homeType);
  assert.equal(sanitized.cookingFuel, 'electric');
  assert.equal(sanitized.activity, DEFAULT_LIFESTYLE_PROFILE.activity);

  storage.setItem(ADOPTED_ACTIONS_STORAGE_KEY, JSON.stringify({ notArray: true }));
  assert.deepEqual(loadAdoptedActionIds(storage), []);

  storage.setItem(
    ADOPTED_ACTIONS_STORAGE_KEY,
    JSON.stringify([123, 'routine-clean-corridor', null])
  );
  assert.deepEqual(loadAdoptedActionIds(storage), ['routine-clean-corridor']);
});
