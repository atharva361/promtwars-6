import test from 'node:test';
import assert from 'node:assert/strict';
import { URBAN_CITY_SEEDS, buildCityDataFromSeed } from '../data/urbanPresets';
import {
  DEFAULT_LIFESTYLE_PROFILE,
  calculateAdoptedImpactTotals,
  findCleanestOutdoorWindow,
  generateTailoredActionPlan,
} from './sustainableActions';

test('findCleanestOutdoorWindow handles standard 24h series and short hourly fallbacks', () => {
  const ny = buildCityDataFromSeed(URBAN_CITY_SEEDS[0]!);
  const win = findCleanestOutdoorWindow(ny);
  assert.ok(win.startLabel.length > 0);
  assert.ok(win.endLabel.length > 0);
  assert.ok(win.avgAqi <= win.peakAqi);

  const emptyCity = { ...ny, hourly: [] };
  const fallback = findCleanestOutdoorWindow(emptyCity);
  assert.equal(fallback.startLabel, 'Now');
  assert.equal(fallback.endLabel, 'Next hour');
  assert.equal(fallback.avgAqi, ny.usAqi);
});

test('generateTailoredActionPlan produces tailored routines, indoor hacks, and alternatives across all lifestyle modes', () => {
  const delhi = buildCityDataFromSeed(URBAN_CITY_SEEDS[3]!); // High AQI, low wind, high NO2
  const carGasPlan = generateTailoredActionPlan(delhi, {
    commute: 'car',
    homeType: 'apartment',
    cookingFuel: 'gas',
    activity: 'sensitive',
  });

  const categories = new Set(carGasPlan.actions.map((a) => a.category));
  assert.equal(categories.has('routine'), true);
  assert.equal(categories.has('indoor_hack'), true);
  assert.equal(categories.has('sustainable_alt'), true);
  assert.equal(carGasPlan.actions.length, 6);
  assert.ok(carGasPlan.actions.find((a) => a.id === 'indoor-ventilation-hack')?.title.toLowerCase().includes('seal'));
  assert.ok(carGasPlan.actions.find((a) => a.id === 'routine-shift-commute')?.whyHere.includes('Low wind'));

  // Transit + shared + dry + electric + standard
  const la = buildCityDataFromSeed(URBAN_CITY_SEEDS[6]!); // Dry humidity 41%, high O3 118.4
  const transitPlan = generateTailoredActionPlan(la, {
    commute: 'transit',
    homeType: 'shared',
    cookingFuel: 'electric',
    activity: 'standard',
  });
  assert.ok(transitPlan.actions.some((a) => a.id === 'routine-offpeak-transit'));
  const laAlt = transitPlan.actions.find((a) => a.id === 'alt-electrify-appliance');
  assert.ok(laAlt?.whyHere.includes('O₃'));

  // Remote + house + electric + athlete + humid (Singapore)
  const singapore = buildCityDataFromSeed(URBAN_CITY_SEEDS[5]!); // Humid 79%
  const remotePlan = generateTailoredActionPlan(singapore, {
    commute: 'remote',
    homeType: 'house',
    cookingFuel: 'electric',
    activity: 'athlete',
  });
  assert.ok(remotePlan.actions.some((a) => a.id === 'routine-remote-window'));
  assert.ok(
    remotePlan.actions
      .find((a) => a.id === 'indoor-kitchen-humidity-hack')
      ?.title.toLowerCase()
      .includes('dehumidification')
  );
  assert.ok(
    remotePlan.actions
      .find((a) => a.id === 'alt-electrify-appliance')
      ?.title.toLowerCase()
      .includes('yard')
  );

  // Bike/walk in clean windy Sydney
  const sydney = buildCityDataFromSeed(URBAN_CITY_SEEDS[9]!);
  const bikePlan = generateTailoredActionPlan(sydney, {
    commute: 'bike_walk',
    homeType: 'apartment',
    cookingFuel: 'electric',
    activity: 'athlete',
  });
  assert.ok(
    bikePlan.actions
      .find((a) => a.id === 'indoor-ventilation-hack')
      ?.title.toLowerCase()
      .includes('cross-ventilation')
  );
  assert.ok(bikePlan.actions[0]?.recommendation.includes('Sydney'));
});

test('calculateAdoptedImpactTotals aggregates CO2, NOx, and caps combined exposure reduction at 85%', () => {
  const delhi = buildCityDataFromSeed(URBAN_CITY_SEEDS[3]!);
  const plan = generateTailoredActionPlan(delhi, DEFAULT_LIFESTYLE_PROFILE);

  const zero = calculateAdoptedImpactTotals(plan.actions, []);
  assert.equal(zero.adoptedCount, 0);
  assert.equal(zero.dailyCo2SavedKg, 0);
  assert.equal(zero.combinedExposureReductionPct, 0);

  const allIds = plan.actions.map((a) => a.id);
  const all = calculateAdoptedImpactTotals(plan.actions, allIds);
  assert.equal(all.adoptedCount, 6);
  assert.ok(all.dailyCo2SavedKg > 5);
  assert.equal(all.weeklyCo2SavedKg, Math.round(all.dailyCo2SavedKg * 7 * 10) / 10);
  assert.ok(all.combinedExposureReductionPct > 0 && all.combinedExposureReductionPct <= 85);
});
