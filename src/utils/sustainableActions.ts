import {
  CityAirQualityData,
  calculateCompositeAqi,
  POLLUTANT_CATALOG,
} from './airQuality';

export type CommuteMode = 'car' | 'transit' | 'bike_walk' | 'remote';
export type HomeType = 'apartment' | 'house' | 'shared';
export type CookingFuel = 'gas' | 'electric';
export type ActivityProfile = 'athlete' | 'sensitive' | 'standard';

export interface LifestyleProfile {
  commute: CommuteMode;
  homeType: HomeType;
  cookingFuel: CookingFuel;
  activity: ActivityProfile;
}

export const DEFAULT_LIFESTYLE_PROFILE: LifestyleProfile = {
  commute: 'car',
  homeType: 'apartment',
  cookingFuel: 'gas',
  activity: 'standard',
};

export type ActionCategory = 'routine' | 'indoor_hack' | 'sustainable_alt';

export interface TailoredActionItem {
  id: string;
  category: ActionCategory;
  title: string;
  recommendation: string;
  whyHere: string;
  directImpactSummary: string;
  co2SavedKgPerDay: number;
  exposureReductionPct: number;
  noxReductionGramsPerDay: number;
}

export interface CleanestWindowResult {
  startLabel: string;
  endLabel: string;
  avgAqi: number;
  peakAvoidLabel: string;
  peakAqi: number;
}

/**
 * Finds the cleanest 2-hour continuous outdoor window and peak pollution hour
 * from the active city's next 24 hours of telemetry.
 */
export function findCleanestOutdoorWindow(
  city: CityAirQualityData
): CleanestWindowResult {
  const next24 = city.hourly.slice(0, 24);
  if (next24.length < 2) {
    return {
      startLabel: 'Now',
      endLabel: 'Next hour',
      avgAqi: city.usAqi,
      peakAvoidLabel: 'Midday',
      peakAqi: city.usAqi,
    };
  }

  let bestIdx = 0;
  let bestAvg = Infinity;
  let peakIdx = 0;
  let peakAqi = -1;

  for (let i = 0; i < next24.length; i++) {
    const curr = next24[i];
    if (!curr) continue;
    if (curr.usAqi > peakAqi) {
      peakAqi = curr.usAqi;
      peakIdx = i;
    }
    const next = next24[i + 1];
    if (next) {
      const pairAvg = (curr.usAqi + next.usAqi) / 2;
      if (pairAvg < bestAvg) {
        bestAvg = pairAvg;
        bestIdx = i;
      }
    }
  }

  const startPoint = next24[bestIdx];
  const endPoint = next24[bestIdx + 1];
  const peakPoint = next24[peakIdx];

  return {
    startLabel: startPoint?.label ?? 'Now',
    endLabel: endPoint?.label ?? 'Next hour',
    avgAqi: Math.round(bestAvg),
    peakAvoidLabel: peakPoint?.label ?? 'Midday',
    peakAqi: Math.round(peakAqi),
  };
}

/**
 * Generates location- and lifestyle-tailored low-emission daily routines,
 * indoor air quality hacks, and sustainable alternatives with direct impact metrics.
 */
export function generateTailoredActionPlan(
  city: CityAirQualityData,
  profile: LifestyleProfile
): {
  cleanestWindow: CleanestWindowResult;
  dominantPollutantSymbol: string;
  actions: TailoredActionItem[];
} {
  const composite = calculateCompositeAqi(city.pollutants);
  const dominantMeta = POLLUTANT_CATALOG.find(
    (p) => p.key === composite.dominantPollutant
  );
  const dominantSymbol = dominantMeta?.symbol ?? 'PM2.5';
  const cleanestWindow = findCleanestOutdoorWindow(city);

  const highPollution = city.usAqi > 100;
  const moderateOrHigher = city.usAqi > 50;
  const highNo2 = city.pollutants.no2 >= 25;
  const lowWind = city.weather.windSpeedKmh < 10;
  const humid = city.weather.humidityPct >= 70;

  const actions: TailoredActionItem[] = [];

  // 1. Low-Emission Daily Routines
  if (profile.commute === 'car') {
    actions.push({
      id: 'routine-shift-commute',
      category: 'routine',
      title: `Shift 2 short car errands to transit or walking in ${city.name}`,
      recommendation: highNo2
        ? `${city.name} NO₂ is ${city.pollutants.no2.toFixed(1)} µg/m³ (above WHO 24h limit). Replacing cold-engine trips under 5 km cuts street-level tailpipe buildup.`
        : `Consolidate errands during ${cleanestWindow.startLabel}–${cleanestWindow.endLabel} (forecast AQI ${cleanestWindow.avgAqi}) and leave the car parked for trips under 3 km.`,
      whyHere: lowWind
        ? `Low wind (${city.weather.windSpeedKmh} km/h) traps exhaust emissions inside urban street canyons.`
        : `Avoids adding tailpipe NOx and brake dust during ${cleanestWindow.peakAvoidLabel} peak (${cleanestWindow.peakAqi} AQI).`,
      directImpactSummary:
        'Eliminates ~2.6 kg CO₂e and 3.4 g NOx daily while keeping cabin PM2.5 exposure down.',
      co2SavedKgPerDay: 2.6,
      exposureReductionPct: 16,
      noxReductionGramsPerDay: 3.4,
    });
  } else if (profile.commute === 'bike_walk') {
    actions.push({
      id: 'routine-clean-corridor',
      category: 'routine',
      title: 'Take greenbelt or side-street corridors away from arterial traffic',
      recommendation: `Schedule your ${city.name} walk or ride around ${cleanestWindow.startLabel}–${cleanestWindow.endLabel} (AQI ${cleanestWindow.avgAqi}) and stay one block off main bus/diesel avenues.`,
      whyHere: `Side-street parkland lowers local PM2.5 and NO₂ by ~24–32% compared to downtown traffic corridors in ${city.name}.`,
      directImpactSummary:
        'Cuts inhaled roadside NO₂ and fine particulates by ~28% while maintaining zero tailpipe emissions.',
      co2SavedKgPerDay: 2.9,
      exposureReductionPct: 28,
      noxReductionGramsPerDay: 3.8,
    });
  } else if (profile.commute === 'transit') {
    actions.push({
      id: 'routine-offpeak-transit',
      category: 'routine',
      title: 'Time outdoor station walks for the cleanest diurnal window',
      recommendation: `Walk the first/last mile around ${cleanestWindow.startLabel}–${cleanestWindow.endLabel} (forecast AQI ${cleanestWindow.avgAqi}) and avoid idling near bus bays during ${cleanestWindow.peakAvoidLabel}.`,
      whyHere: `Electric rail and bus transit already spares ${city.name} roads from solo-vehicle cold starts.`,
      directImpactSummary:
        'Sustains ~2.2 kg CO₂e/day savings over solo driving and trims waiting-zone particulate inhalation by ~18%.',
      co2SavedKgPerDay: 2.2,
      exposureReductionPct: 18,
      noxReductionGramsPerDay: 2.9,
    });
  } else {
    actions.push({
      id: 'routine-remote-window',
      category: 'routine',
      title: `Batch outdoor breaks into ${cleanestWindow.startLabel}–${cleanestWindow.endLabel}`,
      recommendation: `Use ${cleanestWindow.startLabel}–${cleanestWindow.endLabel} (AQI ${cleanestWindow.avgAqi}) for midday walks and shift non-urgent deliveries to consolidated drop days.`,
      whyHere: `${city.name} peaks near AQI ${cleanestWindow.peakAqi} around ${cleanestWindow.peakAvoidLabel}.`,
      directImpactSummary:
        'Avoids peak-hour exposure (~20% lower inhaled dose) and saves ~1.4 kg CO₂e/day in urban courier trips.',
      co2SavedKgPerDay: 1.4,
      exposureReductionPct: 20,
      noxReductionGramsPerDay: 1.6,
    });
  }

  actions.push({
    id: 'routine-workout-timing',
    category: 'routine',
    title:
      profile.activity === 'athlete'
        ? 'Time high-ventilation cardio for low-ozone hours'
        : profile.activity === 'sensitive'
        ? 'Pace outdoor errands for sensitive respiratory protection'
        : 'Align daily outdoor time with wind dispersion',
    recommendation: highPollution
      ? `At US AQI ${city.usAqi} in ${city.name}, move strenuous exertion indoors and restrict outdoor errands to ${cleanestWindow.startLabel}–${cleanestWindow.endLabel}.`
      : `Keep active outdoor sessions inside ${cleanestWindow.startLabel}–${cleanestWindow.endLabel} when ${dominantSymbol} levels settle to ${cleanestWindow.avgAqi} AQI.`,
    whyHere:
      profile.activity === 'athlete'
        ? 'Deep exercise breathing increases minute ventilation 8–12×, amplifying pollutant uptake.'
        : `Current wind is ${city.weather.windSpeedKmh} km/h with ${city.pollutants.o3.toFixed(1)} µg/m³ ozone.`,
    directImpactSummary: highPollution
      ? 'Prevents ~45% spike in deep-lung particulate deposition during elevated urban haze.'
      : 'Reduces daily respiratory pollutant dose by ~22% without sacrificing outdoor routine.',
    co2SavedKgPerDay: 0.4,
    exposureReductionPct: highPollution ? 45 : 22,
    noxReductionGramsPerDay: 0.3,
  });

  // 2. Indoor Air Quality Hacks
  actions.push({
    id: 'indoor-ventilation-hack',
    category: 'indoor_hack',
    title: highPollution
      ? 'Seal street-facing windows & run DIY/HEPA recirculation'
      : 'Timed cross-ventilation flush during clean breeze hours',
    recommendation: highPollution
      ? `Close exterior trickle vents in ${city.name} while AQI is ${city.usAqi}. Tape a MERV-13 filter onto a standard box fan (Corsi-Rosenthal style) or run HEPA on medium.`
      : `Open opposing windows for 20 minutes during ${cleanestWindow.startLabel}–${cleanestWindow.endLabel} to flush indoor CO₂ without drawing peak ${cleanestWindow.peakAvoidLabel} traffic air.`,
    whyHere: highPollution
      ? `Outdoor PM2.5 (${city.pollutants.pm25.toFixed(1)} µg/m³) rapidly infiltrates unsealed rooms.`
      : `Wind speed (${city.weather.windSpeedKmh} km/h) enables rapid indoor air exchange when timed right.`,
    directImpactSummary: highPollution
      ? 'Lowers indoor PM2.5 concentration by 50–70% within 45 minutes using low-wattage fan filtration.'
      : 'Cuts indoor CO₂ and VOC buildup by ~35% with zero mechanical cooling energy.',
    co2SavedKgPerDay: highPollution ? 0.3 : 0.7,
    exposureReductionPct: highPollution ? 55 : 25,
    noxReductionGramsPerDay: 0.2,
  });

  actions.push({
    id: 'indoor-kitchen-humidity-hack',
    category: 'indoor_hack',
    title:
      profile.cookingFuel === 'gas'
        ? 'Back-burner cooking + vented exhaust + pre-boil kettle hack'
        : humid
        ? 'Dry-mode dehumidification & damp microfiber dust capture'
        : 'High-heat searing exhaust & entryway shoe-mat barrier',
    recommendation:
      profile.cookingFuel === 'gas'
        ? `Always run your range hood (or crack a kitchen window if AQI < 100) on the back burners, and pre-boil water in an electric kettle rather than open gas flame.`
        : humid
        ? `With ${city.name} humidity at ${city.weather.humidityPct}%, keep indoor RH under 55% and damp-mop floors weekly instead of dry sweeping to keep settled PM10 down.`
        : `Leave outdoor shoes at the door and wipe sills with a damp microfiber cloth to prevent resuspended PM2.5/PM10 indoor dust.`,
    whyHere:
      profile.cookingFuel === 'gas'
        ? `Gas burners add indoor NO₂ on top of ${city.name}'s outdoor ${city.pollutants.no2.toFixed(1)} µg/m³ baseline.`
        : `Tracked-in urban road dust carries heavy metals and coarse PM10 (${city.pollutants.pm10.toFixed(1)} µg/m³ outdoors).`,
    directImpactSummary:
      profile.cookingFuel === 'gas'
        ? 'Cuts indoor kitchen NO₂ spikes by ~48% and trims burner gas consumption by ~15%.'
        : 'Reduces resuspended indoor coarse particulate exposure by ~30%.',
    co2SavedKgPerDay: profile.cookingFuel === 'gas' ? 0.5 : 0.3,
    exposureReductionPct: profile.cookingFuel === 'gas' ? 42 : 24,
    noxReductionGramsPerDay: profile.cookingFuel === 'gas' ? 1.9 : 0.2,
  });

  // 3. Sustainable Alternatives
  actions.push({
    id: 'alt-electrify-appliance',
    category: 'sustainable_alt',
    title:
      profile.cookingFuel === 'gas'
        ? 'Swap daily burner tasks to portable induction or electric appliances'
        : profile.homeType === 'house'
        ? 'Replace gas yard/heating cycles with electric heat-pump or battery tools'
        : 'Switch to fragrance-free, zero-VOC cleaners & line/cold-wash cycles',
    recommendation:
      profile.cookingFuel === 'gas'
        ? 'Use a single portable induction burner or electric pressure cooker for 70% of weekday meals instead of open gas flames.'
        : profile.homeType === 'house'
        ? 'Replace two-stroke garden equipment or space combustion with electric alternatives and smart thermostat setbacks.'
        : 'Choose unscented plant-based cleaners and wash laundry cold to avoid indoor secondary VOC-ozone reactions.',
    whyHere:
      city.pollutants.o3 >= 60
        ? `In ${city.name} (O₃ ${city.pollutants.o3.toFixed(1)} µg/m³), terpenes in scented sprays react with ozone to form ultrafine indoor particles.`
        : `Lowers household combustion emissions that contribute to ${city.name}'s regional ${dominantSymbol} load.`,
    directImpactSummary:
      profile.cookingFuel === 'gas'
        ? 'Removes ~0.9 kg CO₂e/day and eliminates indoor combustion NO₂ and benzene from meal prep.'
        : 'Prevents ~1.1 kg CO₂e/day and stops ozone-terpene ultrafine particle formation indoors.',
    co2SavedKgPerDay: profile.cookingFuel === 'gas' ? 0.9 : 1.1,
    exposureReductionPct: profile.cookingFuel === 'gas' ? 35 : 18,
    noxReductionGramsPerDay: profile.cookingFuel === 'gas' ? 2.1 : 0.8,
  });

  actions.push({
    id: 'alt-micro-mobility-energy',
    category: 'sustainable_alt',
    title:
      profile.commute === 'car'
        ? 'Adopt e-bike / micromobility pass or car-share for urban hops'
        : 'Shift electricity peak loads & choose low-carbon local food swaps',
    recommendation:
      profile.commute === 'car'
        ? `Replace 3 weekly solo-car commutes in ${city.name} with an e-bike or rail pass—especially on calm-wind days under 10 km/h.`
        : 'Run dishwashers/laundry off-peak and swap 2 red-meat lunches/week for plant-forward options to cut upstream regional particulate emissions.',
    whyHere: moderateOrHigher
      ? `${city.name} is currently at ${city.usAqi} AQI; cutting urban vehicle-kilometers directly lowers neighborhood PM2.5 and NO₂.`
      : `Keeps ${city.name}'s air in the Good tier while compounding personal carbon savings.`,
    directImpactSummary:
      profile.commute === 'car'
        ? 'Cuts ~3.2 kg CO₂e/day (22.4 kg/week) and ~4.1 g/day of urban tailpipe NOx.'
        : 'Saves ~1.8 kg CO₂e/day while lowering upstream agricultural ammonia/PM2.5 precursors.',
    co2SavedKgPerDay: profile.commute === 'car' ? 3.2 : 1.8,
    exposureReductionPct: profile.commute === 'car' ? 14 : 10,
    noxReductionGramsPerDay: profile.commute === 'car' ? 4.1 : 0.7,
  });

  return {
    cleanestWindow,
    dominantPollutantSymbol: dominantSymbol,
    actions,
  };
}

export interface AdoptedImpactTotals {
  adoptedCount: number;
  dailyCo2SavedKg: number;
  weeklyCo2SavedKg: number;
  dailyNoxAvoidedG: number;
  combinedExposureReductionPct: number;
}

/**
 * Aggregates direct environmental and personal respiratory impact across adopted actions.
 * Uses diminishing-returns compounding for exposure reduction so total stays realistic (< 85%).
 */
export function calculateAdoptedImpactTotals(
  actions: TailoredActionItem[],
  adoptedIds: string[]
): AdoptedImpactTotals {
  const adopted = actions.filter((a) => adoptedIds.includes(a.id));
  if (adopted.length === 0) {
    return {
      adoptedCount: 0,
      dailyCo2SavedKg: 0,
      weeklyCo2SavedKg: 0,
      dailyNoxAvoidedG: 0,
      combinedExposureReductionPct: 0,
    };
  }

  const dailyCo2SavedKg =
    Math.round(adopted.reduce((sum, a) => sum + a.co2SavedKgPerDay, 0) * 10) / 10;
  const dailyNoxAvoidedG =
    Math.round(
      adopted.reduce((sum, a) => sum + a.noxReductionGramsPerDay, 0) * 10
    ) / 10;

  // Compounding non-overlapping exposure reduction: 1 - prod(1 - r_i)
  const remainingExposure = adopted.reduce(
    (prod, a) => prod * (1 - Math.min(0.75, a.exposureReductionPct / 100)),
    1
  );
  const combinedExposureReductionPct = Math.min(
    85,
    Math.round((1 - remainingExposure) * 100)
  );

  return {
    adoptedCount: adopted.length,
    dailyCo2SavedKg,
    weeklyCo2SavedKg: Math.round(dailyCo2SavedKg * 7 * 10) / 10,
    dailyNoxAvoidedG,
    combinedExposureReductionPct,
  };
}
