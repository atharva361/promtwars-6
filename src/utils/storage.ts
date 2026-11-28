import { CitySearchResult } from '../services/airQualityApi';
import { AqiScale, CityAirQualityData } from './airQuality';

export const WATCHLIST_STORAGE_KEY = 'aeropulse_saved_cities_v1';
export const SCALE_STORAGE_KEY = 'aeropulse_aqi_scale_v1';
export const MAX_SAVED_CITIES = 6;
export const MAX_COMPARED_CITIES = 3;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidCitySearchResult(value: unknown): value is CitySearchResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    candidate.name.length > 0 &&
    typeof candidate.country === 'string' &&
    typeof candidate.latitude === 'number' &&
    Number.isFinite(candidate.latitude) &&
    typeof candidate.longitude === 'number' &&
    Number.isFinite(candidate.longitude) &&
    typeof candidate.timezone === 'string'
  );
}

/**
 * Safely reads and validates saved watchlist cities from storage.
 */
export function loadSavedWatchlist(
  storage: StorageLike | null = getDefaultStorage()
): CitySearchResult[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCitySearchResult).slice(0, MAX_SAVED_CITIES);
  } catch {
    return [];
  }
}

export function saveWatchlist(
  cities: CitySearchResult[],
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(
      WATCHLIST_STORAGE_KEY,
      JSON.stringify(cities.slice(0, MAX_SAVED_CITIES))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedScale(
  storage: StorageLike | null = getDefaultStorage()
): AqiScale {
  if (!storage) return 'us';
  try {
    const raw = storage.getItem(SCALE_STORAGE_KEY);
    return raw === 'eu' ? 'eu' : 'us';
  } catch {
    return 'us';
  }
}

export function saveScale(
  scale: AqiScale,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(SCALE_STORAGE_KEY, scale);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Toggles a city in the saved watchlist, capping at MAX_SAVED_CITIES.
 */
export function toggleWatchlistCity(
  list: CitySearchResult[],
  city: CitySearchResult
): CitySearchResult[] {
  const exists = list.some((item) => item.id === city.id);
  if (exists) {
    return list.filter((item) => item.id !== city.id);
  }
  return [city, ...list].slice(0, MAX_SAVED_CITIES);
}

/**
 * Toggles a city in the comparison list, capping at MAX_COMPARED_CITIES.
 */
export function toggleComparisonCity(
  list: CityAirQualityData[],
  city: CityAirQualityData
): CityAirQualityData[] {
  const exists = list.some((item) => item.id === city.id);
  if (exists) {
    return list.filter((item) => item.id !== city.id);
  }
  if (list.length >= MAX_COMPARED_CITIES) {
    return [...list.slice(1), city];
  }
  return [...list, city];
}
