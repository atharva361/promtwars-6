import {
  CityAirQualityData,
  HourlyForecastPoint,
  PollutantReadings,
  WeatherContext,
  calculateCompositeAqi,
  calculateEuEaqiScore,
} from '../utils/airQuality';

export interface CityPresetSeed {
  id: string;
  name: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
  timezone: string;
  pollutants: PollutantReadings;
  weather: WeatherContext;
  uvIndex: number;
  pollenIndex: number;
}

export const URBAN_CITY_SEEDS: CityPresetSeed[] = [
  {
    id: 'new-york',
    name: 'New York',
    country: 'United States',
    region: 'New York',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
    pollutants: { pm25: 10.4, pm10: 21.8, no2: 28.4, o3: 64.2, so2: 4.1, co: 310 },
    weather: { temperatureC: 11.4, humidityPct: 58, windSpeedKmh: 16.2, windDirectionDeg: 285 },
    uvIndex: 3.1,
    pollenIndex: 18,
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    region: 'Greater London',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    pollutants: { pm25: 8.6, pm10: 16.5, no2: 24.9, o3: 54.0, so2: 3.2, co: 270 },
    weather: { temperatureC: 9.8, humidityPct: 74, windSpeedKmh: 19.4, windDirectionDeg: 240 },
    uvIndex: 1.8,
    pollenIndex: 14,
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    region: 'Kanto',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
    pollutants: { pm25: 12.2, pm10: 24.0, no2: 31.2, o3: 71.5, so2: 5.0, co: 340 },
    weather: { temperatureC: 14.2, humidityPct: 52, windSpeedKmh: 13.5, windDirectionDeg: 35 },
    uvIndex: 4.2,
    pollenIndex: 24,
  },
  {
    id: 'delhi',
    name: 'Delhi',
    country: 'India',
    region: 'NCT Delhi',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    pollutants: { pm25: 94.6, pm10: 178.4, no2: 58.2, o3: 82.0, so2: 18.4, co: 1240 },
    weather: { temperatureC: 23.6, humidityPct: 48, windSpeedKmh: 6.4, windDirectionDeg: 305 },
    uvIndex: 5.4,
    pollenIndex: 32,
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    region: 'Île-de-France',
    latitude: 48.8566,
    longitude: 2.3522,
    timezone: 'Europe/Paris',
    pollutants: { pm25: 14.8, pm10: 27.1, no2: 34.5, o3: 61.8, so2: 4.5, co: 335 },
    weather: { temperatureC: 10.5, humidityPct: 68, windSpeedKmh: 11.8, windDirectionDeg: 215 },
    uvIndex: 2.3,
    pollenIndex: 21,
  },
  {
    id: 'singapore',
    name: 'Singapore',
    country: 'Singapore',
    region: 'Central Region',
    latitude: 1.3521,
    longitude: 103.8198,
    timezone: 'Asia/Singapore',
    pollutants: { pm25: 15.1, pm10: 29.4, no2: 22.8, o3: 58.6, so2: 9.2, co: 390 },
    weather: { temperatureC: 29.1, humidityPct: 79, windSpeedKmh: 12.1, windDirectionDeg: 145 },
    uvIndex: 7.8,
    pollenIndex: 11,
  },
  {
    id: 'los-angeles',
    name: 'Los Angeles',
    country: 'United States',
    region: 'California',
    latitude: 34.0522,
    longitude: -118.2437,
    timezone: 'America/Los_Angeles',
    pollutants: { pm25: 22.8, pm10: 46.2, no2: 41.0, o3: 118.4, so2: 5.8, co: 480 },
    weather: { temperatureC: 21.5, humidityPct: 41, windSpeedKmh: 9.2, windDirectionDeg: 260 },
    uvIndex: 6.4,
    pollenIndex: 38,
  },
  {
    id: 'sao-paulo',
    name: 'São Paulo',
    country: 'Brazil',
    region: 'São Paulo',
    latitude: -23.5505,
    longitude: -46.6333,
    timezone: 'America/Sao_Paulo',
    pollutants: { pm25: 19.4, pm10: 39.8, no2: 37.6, o3: 79.4, so2: 7.4, co: 510 },
    weather: { temperatureC: 24.8, humidityPct: 64, windSpeedKmh: 10.6, windDirectionDeg: 130 },
    uvIndex: 7.1,
    pollenIndex: 27,
  },
  {
    id: 'berlin',
    name: 'Berlin',
    country: 'Germany',
    region: 'Berlin',
    latitude: 52.52,
    longitude: 13.405,
    timezone: 'Europe/Berlin',
    pollutants: { pm25: 9.8, pm10: 18.9, no2: 23.1, o3: 51.2, so2: 3.8, co: 265 },
    weather: { temperatureC: 7.6, humidityPct: 71, windSpeedKmh: 15.8, windDirectionDeg: 270 },
    uvIndex: 1.5,
    pollenIndex: 9,
  },
  {
    id: 'sydney',
    name: 'Sydney',
    country: 'Australia',
    region: 'New South Wales',
    latitude: -33.8688,
    longitude: 151.2093,
    timezone: 'Australia/Sydney',
    pollutants: { pm25: 6.4, pm10: 15.2, no2: 14.5, o3: 48.0, so2: 2.1, co: 195 },
    weather: { temperatureC: 22.4, humidityPct: 62, windSpeedKmh: 21.0, windDirectionDeg: 95 },
    uvIndex: 6.9,
    pollenIndex: 29,
  },
];

export const FEATURED_CITY_IDS = [
  'new-york',
  'london',
  'tokyo',
  'delhi',
  'paris',
  'singapore',
];

export function buildHourlyForecastFromBaseline(
  pollutants: PollutantReadings,
  seedOffset = 0,
  anchorIso?: string
): HourlyForecastPoint[] {
  const baseDate = anchorIso ? new Date(anchorIso) : new Date();
  baseDate.setMinutes(0, 0, 0);

  const points: HourlyForecastPoint[] = [];
  for (let h = 0; h < 48; h++) {
    const dt = new Date(baseDate.getTime() + h * 3600_000);
    const hourOfDay = dt.getHours();

    // Realistic urban diurnal curves:
    // NO2 and PM2.5 peak during morning (7-9) and evening (18-21) traffic
    const rushMorning = Math.exp(-Math.pow((hourOfDay - 8.5) / 2.2, 2));
    const rushEvening = Math.exp(-Math.pow((hourOfDay - 19.5) / 2.6, 2));
    const trafficWave = 0.84 + 0.24 * rushMorning + 0.28 * rushEvening;
    const solarWave = 0.72 + 0.42 * Math.exp(-Math.pow((hourOfDay - 14.5) / 3.4, 2));
    const gentleDrift = 1 + 0.08 * Math.sin((h + seedOffset) * 0.28);

    const pm25 = Math.max(2, Math.round(pollutants.pm25 * trafficWave * gentleDrift * 10) / 10);
    const pm10 = Math.max(4, Math.round(pollutants.pm10 * trafficWave * gentleDrift * 10) / 10);
    const no2 = Math.max(3, Math.round(pollutants.no2 * (0.78 + 0.38 * (rushMorning + rushEvening * 0.9)) * 10) / 10);
    const o3 = Math.max(12, Math.round(pollutants.o3 * solarWave * (1 + 0.05 * Math.cos(h * 0.22)) * 10) / 10);

    const comp = calculateCompositeAqi({ pm25, pm10, no2, o3 });
    const eu = calculateEuEaqiScore({ pm25, pm10, no2, o3 });

    const label =
      h === 0
        ? 'Now'
        : dt.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });

    points.push({
      timeIso: dt.toISOString(),
      label,
      usAqi: comp.usAqi,
      euAqi: eu.score,
      pm25,
      pm10,
      o3,
      no2,
    });
  }
  return points;
}

export function buildCityDataFromSeed(seed: CityPresetSeed): CityAirQualityData {
  const composite = calculateCompositeAqi(seed.pollutants);
  const eu = calculateEuEaqiScore(seed.pollutants);
  const offset = seed.name.length + Math.round(Math.abs(seed.latitude));

  return {
    id: seed.id,
    name: seed.name,
    country: seed.country,
    region: seed.region,
    latitude: seed.latitude,
    longitude: seed.longitude,
    timezone: seed.timezone,
    observedAt: new Date().toISOString(),
    source: 'baseline',
    usAqi: composite.usAqi,
    euAqi: eu.score,
    pollutants: { ...seed.pollutants },
    weather: { ...seed.weather },
    uvIndex: seed.uvIndex,
    pollenIndex: seed.pollenIndex,
    hourly: buildHourlyForecastFromBaseline(seed.pollutants, offset),
  };
}
