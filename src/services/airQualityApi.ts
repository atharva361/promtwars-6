import {
  URBAN_CITY_SEEDS,
  buildCityDataFromSeed,
  buildHourlyForecastFromBaseline,
} from '../data/urbanPresets';
import {
  CityAirQualityData,
  HourlyForecastPoint,
  PollutantReadings,
  calculateCompositeAqi,
  calculateEuEaqiScore,
} from '../utils/airQuality';

export interface CitySearchResult {
  id: string;
  name: string;
  country: string;
  region?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export function toCitySearchResult(
  city: Pick<
    CitySearchResult,
    'id' | 'name' | 'country' | 'region' | 'latitude' | 'longitude' | 'timezone'
  >
): CitySearchResult {
  return {
    id: city.id,
    name: city.name,
    country: city.country,
    region: city.region,
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
  };
}

const REQUEST_TIMEOUT_MS = 4500;
const CACHE_TTL_MS = 60_000;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const searchCache = new Map<string, CacheEntry<CitySearchResult[]>>();
const cityDataCache = new Map<string, CacheEntry<CityAirQualityData>>();

export function clearApiCache(): void {
  searchCache.clear();
  cityDataCache.clear();
}

function getCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (cache.size >= 40) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

async function fetchJsonWithTimeout<T>(
  url: string,
  externalSignal?: AbortSignal
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function searchUrbanCities(
  query: string,
  signal?: AbortSignal
): Promise<CitySearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return URBAN_CITY_SEEDS.slice(0, 6).map(toCitySearchResult);
  }

  const lower = trimmed.toLowerCase();
  const cached = getCachedValue(searchCache, lower);
  if (cached) {
    return cached;
  }

  const localMatches: CitySearchResult[] = URBAN_CITY_SEEDS.filter(
    (s) =>
      s.name.toLowerCase().includes(lower) ||
      s.country.toLowerCase().includes(lower) ||
      s.region.toLowerCase().includes(lower)
  ).map(toCitySearchResult);

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=6&language=en&format=json`;
    const data = await fetchJsonWithTimeout<{
      results?: Array<{
        id: number;
        name: string;
        country?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
        timezone?: string;
      }>;
    }>(url, signal);

    if (data.results && data.results.length > 0) {
      const mapped = data.results.map((r) => ({
        id: `${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${r.id}`,
        name: r.name,
        country: r.country ?? 'Global',
        region: r.admin1,
        latitude: r.latitude,
        longitude: r.longitude,
        timezone: r.timezone ?? 'auto',
      }));
      setCachedValue(searchCache, lower, mapped);
      return mapped;
    }
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    // Graceful fallback to local catalog
  }

  if (localMatches.length > 0) {
    return localMatches;
  }

  // Synthesize a deterministic fallback coordinate entry if offline and not in preset list
  const hash = Array.from(trimmed).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const lat = ((hash % 90) - 35) + 0.42;
  const lon = ((hash * 7) % 240) - 120 + 0.18;
  return [
    {
      id: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: trimmed.replace(/\b\w/g, (c) => c.toUpperCase()),
      country: 'Urban Monitoring Station',
      latitude: Math.round(lat * 100) / 100,
      longitude: Math.round(lon * 100) / 100,
      timezone: 'UTC',
    },
  ];
}

interface OpenMeteoAirResponse {
  current?: {
    time?: string;
    us_aqi?: number;
    european_aqi?: number;
    pm10?: number;
    pm2_5?: number;
    carbon_monoxide?: number;
    nitrogen_dioxide?: number;
    sulphur_dioxide?: number;
    ozone?: number;
    uv_index?: number;
    alder_pollen?: number;
    birch_pollen?: number;
    grass_pollen?: number;
  };
  hourly?: {
    time?: string[];
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
    us_aqi?: Array<number | null>;
    european_aqi?: Array<number | null>;
    ozone?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
  };
  timezone?: string;
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
}

export async function fetchCityAirQuality(
  city: CitySearchResult,
  signal?: AbortSignal,
  forceRefresh = false
): Promise<CityAirQualityData> {
  const cacheKey = `${city.id}:${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`;
  if (!forceRefresh) {
    const cached = getCachedValue(cityDataCache, cacheKey);
    if (cached) {
      return cached;
    }
  }

  const presetMatch = URBAN_CITY_SEEDS.find(
    (s) => s.id === city.id || s.name.toLowerCase() === city.name.toLowerCase()
  );

  try {
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${city.latitude}&longitude=${city.longitude}&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,uv_index,alder_pollen,birch_pollen,grass_pollen&hourly=pm2_5,pm10,us_aqi,european_aqi,ozone,nitrogen_dioxide&timezone=auto&forecast_days=2`;
    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m&timezone=auto`;

    const [aqData, wxData] = await Promise.all([
      fetchJsonWithTimeout<OpenMeteoAirResponse>(aqUrl, signal),
      fetchJsonWithTimeout<OpenMeteoWeatherResponse>(wxUrl, signal).catch(() => null),
    ]);

    if (!aqData.current) {
      throw new Error('Missing current air quality data');
    }

    const c = aqData.current;
    const pollutants: PollutantReadings = {
      pm25: Math.round((c.pm2_5 ?? presetMatch?.pollutants.pm25 ?? 12) * 10) / 10,
      pm10: Math.round((c.pm10 ?? presetMatch?.pollutants.pm10 ?? 24) * 10) / 10,
      no2: Math.round((c.nitrogen_dioxide ?? presetMatch?.pollutants.no2 ?? 22) * 10) / 10,
      o3: Math.round((c.ozone ?? presetMatch?.pollutants.o3 ?? 58) * 10) / 10,
      so2: Math.round((c.sulphur_dioxide ?? presetMatch?.pollutants.so2 ?? 4) * 10) / 10,
      co: Math.round(c.carbon_monoxide ?? presetMatch?.pollutants.co ?? 310),
    };

    const computedComposite = calculateCompositeAqi(pollutants);
    const computedEu = calculateEuEaqiScore(pollutants);
    const usAqi = typeof c.us_aqi === 'number' && c.us_aqi > 0 ? Math.round(c.us_aqi) : computedComposite.usAqi;
    const euAqi =
      typeof c.european_aqi === 'number' && c.european_aqi > 0 ? Math.round(c.european_aqi) : computedEu.score;

    const hourlyTimes = aqData.hourly?.time ?? [];
    const hourly: HourlyForecastPoint[] = [];
    const nowTime = Date.now();
    let startIdx = hourlyTimes.findIndex((t) => new Date(t).getTime() >= nowTime - 3600_000);
    if (startIdx < 0) startIdx = 0;

    for (let i = startIdx; i < Math.min(hourlyTimes.length, startIdx + 48); i++) {
      const tIso = hourlyTimes[i];
      if (!tIso) continue;
      const dt = new Date(tIso);
      const validTime = !Number.isNaN(dt.getTime());
      const pm25Val = Math.round((aqData.hourly?.pm2_5?.[i] ?? pollutants.pm25) * 10) / 10;
      const pm10Val = Math.round((aqData.hourly?.pm10?.[i] ?? pollutants.pm10) * 10) / 10;
      const o3Val = Math.round((aqData.hourly?.ozone?.[i] ?? pollutants.o3) * 10) / 10;
      const no2Val = Math.round((aqData.hourly?.nitrogen_dioxide?.[i] ?? pollutants.no2) * 10) / 10;

      const rawUs = aqData.hourly?.us_aqi?.[i];
      const rawEu = aqData.hourly?.european_aqi?.[i];

      hourly.push({
        timeIso: tIso,
        label:
          hourly.length === 0
            ? 'Now'
            : validTime
            ? dt.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true })
            : `+${hourly.length}h`,
        usAqi:
          typeof rawUs === 'number' && rawUs > 0
            ? Math.round(rawUs)
            : calculateCompositeAqi({ pm25: pm25Val, pm10: pm10Val, o3: o3Val, no2: no2Val }).usAqi,
        euAqi:
          typeof rawEu === 'number' && rawEu > 0
            ? Math.round(rawEu)
            : calculateEuEaqiScore({ pm25: pm25Val, pm10: pm10Val, o3: o3Val, no2: no2Val }).score,
        pm25: pm25Val,
        pm10: pm10Val,
        o3: o3Val,
        no2: no2Val,
      });
    }

    const pollenSum = Math.round((c.alder_pollen ?? 0) + (c.birch_pollen ?? 0) + (c.grass_pollen ?? 0));

    const result: CityAirQualityData = {
      id: city.id,
      name: city.name,
      country: city.country,
      region: city.region,
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: aqData.timezone ?? city.timezone,
      observedAt: c.time ?? new Date().toISOString(),
      source: 'live',
      usAqi,
      euAqi,
      pollutants,
      weather: {
        temperatureC: Math.round((wxData?.current?.temperature_2m ?? presetMatch?.weather.temperatureC ?? 18) * 10) / 10,
        humidityPct: Math.round(wxData?.current?.relative_humidity_2m ?? presetMatch?.weather.humidityPct ?? 55),
        windSpeedKmh: Math.round((wxData?.current?.wind_speed_10m ?? presetMatch?.weather.windSpeedKmh ?? 12) * 10) / 10,
        windDirectionDeg: Math.round(
          wxData?.current?.wind_direction_10m ?? presetMatch?.weather.windDirectionDeg ?? 220
        ),
      },
      uvIndex: Math.round((c.uv_index ?? presetMatch?.uvIndex ?? 2.4) * 10) / 10,
      pollenIndex: pollenSum > 0 ? pollenSum : presetMatch?.pollenIndex ?? 12,
      hourly:
        hourly.length >= 12
          ? hourly
          : buildHourlyForecastFromBaseline(pollutants, Math.round(Math.abs(city.latitude))),
    };

    setCachedValue(cityDataCache, cacheKey, result);
    return result;
  } catch (err) {
    if (signal?.aborted) {
      throw err;
    }
    if (presetMatch) {
      return buildCityDataFromSeed(presetMatch);
    }

    // Deterministic synthetic city baseline when offline for any searched query
    const seedVal = Math.abs(Math.round(city.latitude * 13 + city.longitude * 7));
    const pm25 = Math.round((7 + (seedVal % 26)) * 10) / 10;
    const pollutants: PollutantReadings = {
      pm25,
      pm10: Math.round(pm25 * 1.9 * 10) / 10,
      no2: Math.round((15 + (seedVal % 32)) * 10) / 10,
      o3: Math.round((45 + (seedVal % 45)) * 10) / 10,
      so2: Math.round((3 + (seedVal % 9)) * 10) / 10,
      co: Math.round(240 + (seedVal % 320)),
    };
    const composite = calculateCompositeAqi(pollutants);
    const eu = calculateEuEaqiScore(pollutants);

    return {
      id: city.id,
      name: city.name,
      country: city.country,
      region: city.region,
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone,
      observedAt: new Date().toISOString(),
      source: 'baseline',
      usAqi: composite.usAqi,
      euAqi: eu.score,
      pollutants,
      weather: {
        temperatureC: 16.5,
        humidityPct: 58,
        windSpeedKmh: 14.2,
        windDirectionDeg: 245,
      },
      uvIndex: 3.4,
      pollenIndex: 16,
      hourly: buildHourlyForecastFromBaseline(pollutants, seedVal),
    };
  }
}

export function findNearestPresetCity(lat: number, lon: number): CitySearchResult {
  let best = URBAN_CITY_SEEDS[0]!;
  let minDist = Infinity;
  for (const seed of URBAN_CITY_SEEDS) {
    const d = Math.hypot(seed.latitude - lat, seed.longitude - lon);
    if (d < minDist) {
      minDist = d;
      best = seed;
    }
  }
  return toCitySearchResult(best);
}
