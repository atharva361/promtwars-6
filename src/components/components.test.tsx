import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { URBAN_CITY_SEEDS, buildCityDataFromSeed } from '../data/urbanPresets';
import { AqiOverviewSection } from './AqiOverviewSection';
import { DistrictsAndCompareSection } from './DistrictsAndCompareSection';
import { ErrorBoundary } from './ErrorBoundary';
import { ForecastChartSection } from './ForecastChartSection';
import { Header } from './Header';
import { HealthAndCalculatorSection } from './HealthAndCalculatorSection';
import { SearchToolbar } from './SearchToolbar';

test('Header renders strict 3-zone navigation and Use My Location CTA', () => {
  const html = renderToStaticMarkup(
    <Header locating={false} onUseMyLocation={() => {}} />
  );
  assert.ok(html.includes('AeroPulse'));
  assert.ok(html.includes('Overview'));
  assert.ok(html.includes('Forecast'));
  assert.ok(html.includes('Districts'));
  assert.ok(html.includes('Calculator'));
  assert.ok(html.includes('Use My Location'));
});

test('SearchToolbar renders accessible combobox, scale controls, and watchlist', () => {
  const ny = URBAN_CITY_SEEDS[0];
  const html = renderToStaticMarkup(
    <SearchToolbar
      activeCityId={ny.id}
      activeCityName={ny.name}
      scale="us"
      onScaleChange={() => {}}
      onSelectCity={() => {}}
      savedCities={[
        {
          id: 'paris',
          name: 'Paris',
          country: 'France',
          latitude: 48.85,
          longitude: 2.35,
          timezone: 'Europe/Paris',
        },
      ]}
      isCurrentSaved={false}
      onToggleSaveCurrent={() => {}}
      isCurrentCompared={true}
      onToggleCompareCurrent={() => {}}
      compareCount={2}
      locationNotice="Test notice"
      onDismissNotice={() => {}}
    />
  );

  assert.ok(html.includes('role="combobox"'));
  assert.ok(html.includes('US EPA AQI'));
  assert.ok(html.includes('EU EAQI'));
  assert.ok(html.includes('Saved Watchlist'));
  assert.ok(html.includes('Paris'));
  assert.ok(html.includes('Test notice'));
});

test('AqiOverviewSection renders AQI gauge, dispersion metrics, and 6 WHO pollutant rows', () => {
  const city = buildCityDataFromSeed(URBAN_CITY_SEEDS[0]);
  const html = renderToStaticMarkup(
    <AqiOverviewSection
      city={city}
      scale="us"
      loading={false}
      onRefresh={() => {}}
    />
  );

  assert.ok(html.includes(`${city.name} Air Quality Index`));
  assert.ok(html.includes('Measured Urban Pollutants'));
  assert.ok(html.includes('PM2.5'));
  assert.ok(html.includes('PM10'));
  assert.ok(html.includes('NO₂'));
  assert.ok(html.includes('O₃'));
  assert.ok(html.includes('SO₂'));
  assert.ok(html.includes('CO'));
});

test('ForecastChartSection renders keyboard-accessible SVG forecast chart', () => {
  const city = buildCityDataFromSeed(URBAN_CITY_SEEDS[2]); // Tokyo
  const html = renderToStaticMarkup(
    <ForecastChartSection cityName={city.name} hourly={city.hourly} scale="us" />
  );

  assert.ok(html.includes(`${city.name} Diurnal Dispersion Forecast`));
  assert.ok(html.includes('tabindex="0"'));
  assert.ok(html.includes('Guideline (50)'));
  assert.ok(html.includes('<polyline'));
});

test('DistrictsAndCompareSection renders micro-zones and handles empty comparison state', () => {
  const delhi = buildCityDataFromSeed(URBAN_CITY_SEEDS[3]);
  const emptyHtml = renderToStaticMarkup(
    <DistrictsAndCompareSection
      activeCity={delhi}
      comparedCities={[]}
      scale="us"
      onSelectComparedCity={() => {}}
      onRemoveComparedCity={() => {}}
    />
  );

  assert.ok(emptyHtml.includes('Downtown Traffic Corridor'));
  assert.ok(emptyHtml.includes('No cities added for comparison'));

  const london = buildCityDataFromSeed(URBAN_CITY_SEEDS[1]);
  const tableHtml = renderToStaticMarkup(
    <DistrictsAndCompareSection
      activeCity={delhi}
      comparedCities={[delhi, london]}
      scale="us"
      onSelectComparedCity={() => {}}
      onRemoveComparedCity={() => {}}
    />
  );
  assert.ok(tableHtml.includes('Cleanest Air'));
  assert.ok(tableHtml.includes('2/3 Active'));
});

test('HealthAndCalculatorSection renders guidance matrix and synced numeric controls', () => {
  const city = buildCityDataFromSeed(URBAN_CITY_SEEDS[3]); // Delhi
  const html = renderToStaticMarkup(
    <HealthAndCalculatorSection activeCity={city} />
  );

  assert.ok(html.includes('Health &amp; Outdoor Exposure Guidance'));
  assert.ok(html.includes('Activity Suitability Matrix'));
  assert.ok(html.includes('Interactive AQI Breakpoint Calculator'));
  assert.ok(html.includes('type="number"'));
  assert.ok(html.includes('type="range"'));
});

test('ErrorBoundary renders children normally when healthy', () => {
  const html = renderToStaticMarkup(
    <ErrorBoundary>
      <div>Healthy Dashboard</div>
    </ErrorBoundary>
  );
  assert.ok(html.includes('Healthy Dashboard'));
});
