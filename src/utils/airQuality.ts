export type AqiScale = 'us' | 'eu';

export type AqiCategoryId =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous';

export interface PollutantReadings {
  pm25: number; // µg/m³
  pm10: number; // µg/m³
  no2: number; // µg/m³
  o3: number; // µg/m³
  so2: number; // µg/m³
  co: number; // µg/m³
}

export interface WeatherContext {
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
}

export interface HourlyForecastPoint {
  timeIso: string;
  label: string;
  usAqi: number;
  euAqi: number;
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
}

export interface CityAirQualityData {
  id: string;
  name: string;
  country: string;
  region?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  observedAt: string;
  source: 'live' | 'baseline';
  usAqi: number;
  euAqi: number;
  pollutants: PollutantReadings;
  weather: WeatherContext;
  uvIndex: number;
  pollenIndex: number;
  hourly: HourlyForecastPoint[];
}

export interface AqiCategoryMeta {
  id: AqiCategoryId;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  summary: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  strokeHex: string;
  fillHex: string;
}

export interface PollutantMeta {
  key: keyof PollutantReadings;
  symbol: string;
  name: string;
  unit: string;
  who24hLimit: number;
  whoLabel: string;
  sources: string;
}

export const POLLUTANT_CATALOG: PollutantMeta[] = [
  {
    key: 'pm25',
    symbol: 'PM2.5',
    name: 'Fine Particulate Matter',
    unit: 'µg/m³',
    who24hLimit: 15,
    whoLabel: 'WHO 24h: 15 µg/m³',
    sources: 'Combustion, vehicle exhaust, secondary aerosols',
  },
  {
    key: 'pm10',
    symbol: 'PM10',
    name: 'Coarse Inhalable Particles',
    unit: 'µg/m³',
    who24hLimit: 45,
    whoLabel: 'WHO 24h: 45 µg/m³',
    sources: 'Road dust, construction, brake & tire wear',
  },
  {
    key: 'no2',
    symbol: 'NO₂',
    name: 'Nitrogen Dioxide',
    unit: 'µg/m³',
    who24hLimit: 25,
    whoLabel: 'WHO 24h: 25 µg/m³',
    sources: 'Diesel traffic corridors, gas heating, power plants',
  },
  {
    key: 'o3',
    symbol: 'O₃',
    name: 'Ground-Level Ozone',
    unit: 'µg/m³',
    who24hLimit: 100,
    whoLabel: 'WHO 8h: 100 µg/m³',
    sources: 'Photochemical reaction of NOx and VOCs in sunlight',
  },
  {
    key: 'so2',
    symbol: 'SO₂',
    name: 'Sulphur Dioxide',
    unit: 'µg/m³',
    who24hLimit: 40,
    whoLabel: 'WHO 24h: 40 µg/m³',
    sources: 'Maritime shipping fuels, industrial smelting',
  },
  {
    key: 'co',
    symbol: 'CO',
    name: 'Carbon Monoxide',
    unit: 'µg/m³',
    who24hLimit: 4000,
    whoLabel: 'WHO 24h: 4,000 µg/m³',
    sources: 'Incomplete fuel combustion in dense congestion',
  },
];

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

// 2024 US EPA revised PM2.5 breakpoints (µg/m³)
const PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 500 },
];

const PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
];

// O3 8-hour breakpoints in ppb
const O3_PPB_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 70, iLow: 51, iHigh: 100 },
  { cLow: 71, cHigh: 85, iLow: 101, iHigh: 150 },
  { cLow: 86, cHigh: 105, iLow: 151, iHigh: 200 },
  { cLow: 106, cHigh: 200, iLow: 201, iHigh: 300 },
];

// NO2 1-hour breakpoints in ppb
const NO2_PPB_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 53, iLow: 0, iHigh: 50 },
  { cLow: 54, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 101, cHigh: 360, iLow: 101, iHigh: 150 },
  { cLow: 361, cHigh: 649, iLow: 151, iHigh: 200 },
  { cLow: 650, cHigh: 1249, iLow: 201, iHigh: 300 },
  { cLow: 1250, cHigh: 2049, iLow: 301, iHigh: 500 },
];

export function clampNumericInput(raw: string, max: number): number {
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(max, Math.max(0, parsed));
}

function interpolateAqi(concentration: number, breakpoints: Breakpoint[], decimals: number): number {
  if (!Number.isFinite(concentration)) {
    return 0;
  }
  const safeVal = Math.max(0, concentration);
  const factor = Math.pow(10, decimals);
  const truncated = Math.floor(safeVal * factor) / factor;

  for (const bp of breakpoints) {
    if (truncated <= bp.cHigh) {
      const clamped = Math.max(bp.cLow, truncated);
      const raw = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (clamped - bp.cLow) + bp.iLow;
      return Math.round(raw);
    }
  }
  return 500;
}

export function calculatePm25Aqi(pm25UgM3: number): number {
  return interpolateAqi(pm25UgM3, PM25_BREAKPOINTS, 1);
}

export function calculatePm10Aqi(pm10UgM3: number): number {
  return interpolateAqi(pm10UgM3, PM10_BREAKPOINTS, 0);
}

export function calculateOzoneAqi(o3UgM3: number): number {
  if (!Number.isFinite(o3UgM3)) return 0;
  // Convert µg/m³ to ppb at 25°C, 1 atm (1 ppb O3 ≈ 1.96 µg/m³)
  const ppb = Math.max(0, o3UgM3) / 1.96;
  return interpolateAqi(ppb, O3_PPB_BREAKPOINTS, 0);
}

export function calculateNo2Aqi(no2UgM3: number): number {
  if (!Number.isFinite(no2UgM3)) return 0;
  // Convert µg/m³ to ppb at 25°C, 1 atm (1 ppb NO2 ≈ 1.88 µg/m³)
  const ppb = Math.max(0, no2UgM3) / 1.88;
  return interpolateAqi(ppb, NO2_PPB_BREAKPOINTS, 0);
}

export interface CompositeAqiResult {
  usAqi: number;
  euEaqiBand: number; // 1 (Good) to 6 (Extremely Poor)
  euEaqiLabel: string;
  dominantPollutant: keyof PollutantReadings;
  subIndices: {
    pm25: number;
    pm10: number;
    o3: number;
    no2: number;
  };
}

export function calculateCompositeAqi(readings: Partial<PollutantReadings>): CompositeAqiResult {
  const pm25Sub = calculatePm25Aqi(readings.pm25 ?? 0);
  const pm10Sub = calculatePm10Aqi(readings.pm10 ?? 0);
  const o3Sub = calculateOzoneAqi(readings.o3 ?? 0);
  const no2Sub = calculateNo2Aqi(readings.no2 ?? 0);

  const pairs: Array<{ key: keyof PollutantReadings; value: number }> = [
    { key: 'pm25', value: pm25Sub },
    { key: 'pm10', value: pm10Sub },
    { key: 'o3', value: o3Sub },
    { key: 'no2', value: no2Sub },
  ];

  pairs.sort((a, b) => b.value - a.value);
  const top = pairs[0] ?? { key: 'pm25' as const, value: 0 };
  const usAqi = top.value;
  const dominantPollutant = top.key;

  const euEaqi = calculateEuEaqiScore(readings);
  return {
    usAqi,
    euEaqiBand: euEaqi.band,
    euEaqiLabel: euEaqi.label,
    dominantPollutant,
    subIndices: {
      pm25: pm25Sub,
      pm10: pm10Sub,
      o3: o3Sub,
      no2: no2Sub,
    },
  };
}

export function calculateEuEaqiScore(readings: Partial<PollutantReadings>): {
  score: number;
  band: number;
  label: string;
} {
  const safe = (v: number | undefined): number =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0;

  const pm25 = safe(readings.pm25);
  const pm10 = safe(readings.pm10);
  const no2 = safe(readings.no2);
  const o3 = safe(readings.o3);

  const bandFor = (val: number, limits: readonly number[]): number => {
    for (let i = 0; i < limits.length; i++) {
      const limit = limits[i];
      if (limit !== undefined && val <= limit) return i + 1;
    }
    return 6;
  };

  const bPm25 = bandFor(pm25, [10, 20, 25, 50, 75]);
  const bPm10 = bandFor(pm10, [20, 40, 50, 100, 150]);
  const bNo2 = bandFor(no2, [40, 90, 120, 230, 340]);
  const bO3 = bandFor(o3, [50, 100, 130, 240, 380]);

  const band = Math.max(bPm25, bPm10, bNo2, bO3);
  const labels = ['Good', 'Fair', 'Moderate', 'Poor', 'Very Poor', 'Extremely Poor'] as const;
  // Approximate 0–100+ European EAQI continuous score aligned with Open-Meteo european_aqi
  const approxScore = Math.min(150, Math.round(Math.max(pm25 * 2, pm10, no2 * 0.5, o3 * 0.4)));

  return {
    score: approxScore,
    band,
    label: labels[band - 1] ?? 'Extremely Poor',
  };
}

export function getAqiCategory(usAqi: number): AqiCategoryMeta {
  const v = Number.isFinite(usAqi) ? Math.max(0, Math.round(usAqi)) : 0;
  if (v <= 50) {
    return {
      id: 'good',
      label: 'Good',
      shortLabel: 'Good',
      rangeLabel: '0–50',
      summary: 'Clean urban air with minimal respiratory risk for all groups.',
      textClass: 'text-emerald-700',
      bgClass: 'bg-emerald-50',
      borderClass: 'border-emerald-200',
      strokeHex: '#059669',
      fillHex: '#ECFDF5',
    };
  }
  if (v <= 100) {
    return {
      id: 'moderate',
      label: 'Moderate',
      shortLabel: 'Moderate',
      rangeLabel: '51–100',
      summary: 'Acceptable air quality; unusually sensitive individuals should pace exertion.',
      textClass: 'text-amber-700',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-200',
      strokeHex: '#D97706',
      fillHex: '#FFFBEB',
    };
  }
  if (v <= 150) {
    return {
      id: 'sensitive',
      label: 'Unhealthy for Sensitive Groups',
      shortLabel: 'Sensitive',
      rangeLabel: '101–150',
      summary: 'Sensitive groups (asthma, children, older adults) should shorten outdoor exertion.',
      textClass: 'text-orange-700',
      bgClass: 'bg-orange-50',
      borderClass: 'border-orange-200',
      strokeHex: '#EA580C',
      fillHex: '#FFF7ED',
    };
  }
  if (v <= 200) {
    return {
      id: 'unhealthy',
      label: 'Unhealthy',
      shortLabel: 'Unhealthy',
      rangeLabel: '151–200',
      summary: 'Everyone may experience respiratory effects; move vigorous workouts indoors.',
      textClass: 'text-rose-700',
      bgClass: 'bg-rose-50',
      borderClass: 'border-rose-200',
      strokeHex: '#E11D48',
      fillHex: '#FFF1F2',
    };
  }
  if (v <= 300) {
    return {
      id: 'very_unhealthy',
      label: 'Very Unhealthy',
      shortLabel: 'Very Unhealthy',
      rangeLabel: '201–300',
      summary: 'Health alert: avoid prolonged outdoor activity and keep indoor air filtered.',
      textClass: 'text-purple-700',
      bgClass: 'bg-purple-50',
      borderClass: 'border-purple-200',
      strokeHex: '#7E22CE',
      fillHex: '#FAF5FF',
    };
  }
  return {
    id: 'hazardous',
    label: 'Hazardous',
    shortLabel: 'Hazardous',
    rangeLabel: '301+',
    summary: 'Emergency conditions: remain indoors with windows sealed and HEPA filtration active.',
    textClass: 'text-red-900',
    bgClass: 'bg-red-100',
    borderClass: 'border-red-300',
    strokeHex: '#991B1B',
    fillHex: '#FEE2E2',
  };
}

export function getEuAqiCategory(euAqi: number): AqiCategoryMeta {
  const v = Number.isFinite(euAqi) ? Math.max(0, Math.round(euAqi)) : 0;
  if (v <= 20) return { ...getAqiCategory(25), label: 'Good', shortLabel: 'Good', rangeLabel: '0–20' };
  if (v <= 40) return { ...getAqiCategory(45), label: 'Fair', shortLabel: 'Fair', rangeLabel: '21–40' };
  if (v <= 60) return { ...getAqiCategory(75), label: 'Moderate', shortLabel: 'Moderate', rangeLabel: '41–60' };
  if (v <= 80) return { ...getAqiCategory(125), label: 'Poor', shortLabel: 'Poor', rangeLabel: '61–80' };
  if (v <= 100) return { ...getAqiCategory(175), label: 'Very Poor', shortLabel: 'Very Poor', rangeLabel: '81–100' };
  return { ...getAqiCategory(250), label: 'Extremely Poor', shortLabel: 'Extreme', rangeLabel: '100+' };
}

export function getWhoRatio(value: number, limit: number): {
  ratio: number;
  percentOfLimit: number;
  statusLabel: 'Within Limit' | 'Elevated' | 'Exceeds WHO';
} {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 1;
  const safeVal = Number.isFinite(value) ? Math.max(0, value) : 0;
  const ratio = safeVal / safeLimit;
  const percentOfLimit = Math.round(ratio * 100);
  if (ratio <= 0.75) {
    return { ratio, percentOfLimit, statusLabel: 'Within Limit' };
  }
  if (ratio <= 1.0) {
    return { ratio, percentOfLimit, statusLabel: 'Elevated' };
  }
  return { ratio, percentOfLimit, statusLabel: 'Exceeds WHO' };
}

export function formatCompassDirection(degrees: number): string {
  if (!Number.isFinite(degrees)) return 'N';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
  const normalized = ((degrees % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8] ?? 'N';
}

export interface MicroZoneReading {
  id: string;
  zoneName: string;
  zoneType: string;
  estimatedAqi: number;
  pm25: number;
  no2: number;
  deltaFromCity: number;
  category: AqiCategoryMeta;
  dispersionNote: string;
}

export function computeUrbanMicroZones(
  basePollutants: PollutantReadings,
  windSpeedKmh: number,
  cityUsAqi?: number
): MicroZoneReading[] {
  const safeWind = Number.isFinite(windSpeedKmh) ? Math.max(0, windSpeedKmh) : 10;
  // Higher wind speed narrows micro-environment variance by dispersing street-canyon buildup
  const stagnationBoost = safeWind < 8 ? 1.18 : safeWind < 16 ? 1.0 : 0.88;
  const instantBaseAqi = Math.max(1, calculateCompositeAqi(basePollutants).usAqi);
  const referenceCityAqi =
    typeof cityUsAqi === 'number' && Number.isFinite(cityUsAqi) && cityUsAqi >= 0
      ? Math.round(cityUsAqi)
      : instantBaseAqi;

  const basePm25 = Number.isFinite(basePollutants.pm25) ? Math.max(0, basePollutants.pm25) : 0;
  const baseNo2 = Number.isFinite(basePollutants.no2) ? Math.max(0, basePollutants.no2) : 0;

  const specs = [
    {
      id: 'traffic',
      zoneName: 'Downtown Traffic Corridor',
      zoneType: 'Street Canyon · Arterial Roads',
      pmFactor: 1.24 * stagnationBoost,
      no2Factor: 1.48 * stagnationBoost,
      note: 'Brake dust and tailpipe NO₂ accumulate between dense mid-rise blocks.',
    },
    {
      id: 'industrial',
      zoneName: 'Port & Logistics Belt',
      zoneType: 'Freight & Light Industrial',
      pmFactor: 1.32 * stagnationBoost,
      no2Factor: 1.35 * stagnationBoost,
      note: 'Heavy diesel transit and freight terminals elevate coarse and fine particulates.',
    },
    {
      id: 'residential',
      zoneName: 'Inner Residential Grid',
      zoneType: 'Mixed Neighborhoods',
      pmFactor: 0.96,
      no2Factor: 0.92,
      note: 'Tracks closely with citywide ambient station baseline.',
    },
    {
      id: 'parkland',
      zoneName: 'Urban Canopy & Riverfront',
      zoneType: 'Greenbelt · Open Airflow',
      pmFactor: 0.76,
      no2Factor: 0.68,
      note: 'Tree canopy deposition and unobstructed breeze reduce local particulates.',
    },
  ];

  return specs.map((spec) => {
    const zonePm25 = Math.round(basePm25 * spec.pmFactor * 10) / 10;
    const zoneNo2 = Math.round(baseNo2 * spec.no2Factor * 10) / 10;
    const rawZoneAqi = calculateCompositeAqi({
      ...basePollutants,
      pm25: zonePm25,
      no2: zoneNo2,
    }).usAqi;

    // Preserve relative micro-environment ratio against the displayed citywide AQI
    const zoneAqi = Math.min(
      500,
      Math.max(0, Math.round((rawZoneAqi / instantBaseAqi) * referenceCityAqi))
    );

    return {
      id: spec.id,
      zoneName: spec.zoneName,
      zoneType: spec.zoneType,
      estimatedAqi: zoneAqi,
      pm25: zonePm25,
      no2: zoneNo2,
      deltaFromCity: zoneAqi - referenceCityAqi,
      category: getAqiCategory(zoneAqi),
      dispersionNote: spec.note,
    };
  });
}

export interface ActivityGuidance {
  id: string;
  activity: string;
  status: 'Recommended' | 'Modify Intensity' | 'Move Indoors';
  windowNote: string;
}

export interface ExposureGuidance {
  generalPublic: string;
  sensitiveGroups: string;
  ventilation: string;
  maskGuidance: string;
  activities: ActivityGuidance[];
}

export function getExposureGuidance(usAqi: number): ExposureGuidance {
  if (usAqi <= 50) {
    return {
      generalPublic: 'Normal outdoor routines, commuting, and endurance workouts are unobstructed.',
      sensitiveGroups: 'No special precautions required under baseline clean air.',
      ventilation: 'Open windows for cross-ventilation throughout the day.',
      maskGuidance: 'No respirator needed.',
      activities: [
        { id: 'run', activity: 'Outdoor Running', status: 'Recommended', windowNote: 'All day' },
        { id: 'cycle', activity: 'Cycle Commute', status: 'Recommended', windowNote: 'All day' },
        { id: 'school', activity: 'Outdoor Play & Recess', status: 'Recommended', windowNote: 'Unrestricted' },
        { id: 'windows', activity: 'Natural Window Cooling', status: 'Recommended', windowNote: 'Open freely' },
      ],
    };
  }
  if (usAqi <= 100) {
    return {
      generalPublic: 'Outdoor activity remains safe; watch for midday ozone peaks near traffic.',
      sensitiveGroups: 'People with asthma or COPD should carry rescue inhalers and take breaks.',
      ventilation: 'Ventilate during early morning or late evening breeze windows.',
      maskGuidance: 'Optional on high-traffic arterial streets.',
      activities: [
        { id: 'run', activity: 'Outdoor Running', status: 'Recommended', windowNote: 'Prefer park routes' },
        { id: 'cycle', activity: 'Cycle Commute', status: 'Modify Intensity', windowNote: 'Avoid heavy arteries' },
        { id: 'school', activity: 'Outdoor Play & Recess', status: 'Recommended', windowNote: 'Monitor sensitive kids' },
        { id: 'windows', activity: 'Natural Window Cooling', status: 'Recommended', windowNote: 'Morning / night' },
      ],
    };
  }
  if (usAqi <= 150) {
    return {
      generalPublic: 'Reduce prolonged vigorous outdoor exertion near dense roadways.',
      sensitiveGroups: 'Limit outdoor time to short low-effort errands; stay indoors when possible.',
      ventilation: 'Keep street-facing windows closed; run MERV-13 or HEPA air purifiers.',
      maskGuidance: 'N95/FFP2 recommended for sensitive commuters.',
      activities: [
        { id: 'run', activity: 'Outdoor Running', status: 'Modify Intensity', windowNote: 'Shorten by 40%' },
        { id: 'cycle', activity: 'Cycle Commute', status: 'Modify Intensity', windowNote: 'Low pace or transit' },
        { id: 'school', activity: 'Outdoor Play & Recess', status: 'Modify Intensity', windowNote: 'Limit to 20 min' },
        { id: 'windows', activity: 'Natural Window Cooling', status: 'Move Indoors', windowNote: 'Keep closed + filter' },
      ],
    };
  }
  return {
    generalPublic: 'Avoid strenuous outdoor exertion; reschedule long outdoor workouts.',
    sensitiveGroups: 'Remain indoors with active HEPA filtration and monitor symptoms closely.',
    ventilation: 'Seal exterior windows and set HVAC to recirculate with clean filters.',
    maskGuidance: 'Wear a well-fitted N95/KN95 respirator for essential outdoor transit.',
    activities: [
      { id: 'run', activity: 'Outdoor Running', status: 'Move Indoors', windowNote: 'Use indoor treadmill' },
      { id: 'cycle', activity: 'Cycle Commute', status: 'Move Indoors', windowNote: 'Switch to enclosed transit' },
      { id: 'school', activity: 'Outdoor Play & Recess', status: 'Move Indoors', windowNote: 'Indoor gymnasium' },
      { id: 'windows', activity: 'Natural Window Cooling', status: 'Move Indoors', windowNote: 'Seal & run HEPA' },
    ],
  };
}
