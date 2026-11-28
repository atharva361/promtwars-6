import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { URBAN_CITY_SEEDS, buildCityDataFromSeed } from '../data/urbanPresets';
import { clearApiCache, CitySearchResult } from '../services/airQualityApi';
import {
  mountInJsdom,
  triggerClick,
  triggerFormSubmit,
  triggerInputChange,
  triggerKeyDown,
  triggerSelectChange,
} from '../test/domTestHarness';
import { DEFAULT_LIFESTYLE_PROFILE, LifestyleProfile } from '../utils/sustainableActions';
import { AqiOverviewSection } from './AqiOverviewSection';
import { DistrictsAndCompareSection } from './DistrictsAndCompareSection';
import { ErrorBoundary } from './ErrorBoundary';
import { ForecastChartSection } from './ForecastChartSection';
import { Header } from './Header';
import { HealthAndCalculatorSection } from './HealthAndCalculatorSection';
import { LifestyleActionPlannerSection } from './LifestyleActionPlannerSection';
import { SearchToolbar } from './SearchToolbar';

test('Header renders 3-zone navigation and triggers Use My Location click', async () => {
  let clicked = false;
  const { container, unmount } = await mountInJsdom(
    <Header
      locating={false}
      onUseMyLocation={() => {
        clicked = true;
      }}
    />
  );

  try {
    assert.ok(container.textContent?.includes('AeroPulse'));
    const navLinks = container.querySelectorAll('nav a');
    assert.equal(navLinks.length, 5);
    const cta = container.querySelector('button')!;
    assert.ok(cta.textContent?.includes('Use My Location'));
    await triggerClick(cta);
    assert.equal(clicked, true);
  } finally {
    await unmount();
  }
});

test('SearchToolbar validates blank submits, changes AQI scale, saves watchlist, and navigates hubs', async () => {
  const ny = URBAN_CITY_SEEDS[0]!;
  const selectedCities: CitySearchResult[] = [];
  let currentScale: 'us' | 'eu' = 'us';
  let saveClicks = 0;
  let compareClicks = 0;
  let dismissed = false;

  const { container, unmount } = await mountInJsdom(
    <SearchToolbar
      activeCityId={ny.id}
      activeCityName={ny.name}
      scale="us"
      onScaleChange={(s) => {
        currentScale = s;
      }}
      onSelectCity={(c) => {
        selectedCities.push(c);
      }}
      savedCities={[]}
      isCurrentSaved={false}
      onToggleSaveCurrent={() => {
        saveClicks += 1;
      }}
      isCurrentCompared={true}
      onToggleCompareCurrent={() => {
        compareClicks += 1;
      }}
      compareCount={2}
      locationNotice="Permission notice"
      onDismissNotice={() => {
        dismissed = true;
      }}
    />
  );

  try {
    // Empty submit triggers accessible validation alert
    const form = container.querySelector('form')!;
    await triggerFormSubmit(form);
    const alert = container.querySelector('[role="alert"]');
    assert.ok(alert?.textContent?.includes('Enter a city name'));

    // Dismiss location notice
    const dismissBtn = container.querySelector('button[aria-label="Dismiss notification"]')!;
    await triggerClick(dismissBtn);
    assert.equal(dismissed, true);

    // Switch to EU EAQI
    const buttons = Array.from(container.querySelectorAll('button'));
    const euBtn = buttons.find((b) => b.textContent === 'EU EAQI')!;
    await triggerClick(euBtn);
    assert.equal(currentScale, 'eu');

    // Toggle Save and Compare
    await triggerClick(buttons.find((b) => b.textContent?.includes('Save City'))!);
    await triggerClick(buttons.find((b) => b.textContent?.includes('In Compare'))!);
    assert.equal(saveClicks, 1);
    assert.equal(compareClicks, 1);

    // Click Tokyo hub button
    await triggerClick(buttons.find((b) => b.textContent === 'Tokyo')!);
    assert.equal(selectedCities[0]?.id, 'tokyo');
  } finally {
    await unmount();
  }
});

test('AqiOverviewSection switches displayed scale score and invokes refresh', async () => {
  const city = buildCityDataFromSeed(URBAN_CITY_SEEDS[2]!); // Tokyo
  let refreshed = false;
  const { container, unmount } = await mountInJsdom(
    <AqiOverviewSection
      city={city}
      scale="eu"
      loading={false}
      onRefresh={() => {
        refreshed = true;
      }}
    />
  );

  try {
    assert.ok(container.textContent?.includes(`${city.name} Air Quality Index`));
    assert.ok(container.textContent?.includes(String(city.euAqi)));
    const refreshBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Refresh Reading')
    )!;
    await triggerClick(refreshBtn);
    assert.equal(refreshed, true);
  } finally {
    await unmount();
  }
});

test('LifestyleActionPlannerSection updates profile selects, filters categories, and toggles adoption', async () => {
  const delhi = buildCityDataFromSeed(URBAN_CITY_SEEDS[3]!);
  let latestProfile: LifestyleProfile = DEFAULT_LIFESTYLE_PROFILE;
  const toggledIds: string[] = [];

  const { container, unmount } = await mountInJsdom(
    <LifestyleActionPlannerSection
      activeCity={delhi}
      profile={DEFAULT_LIFESTYLE_PROFILE}
      onProfileChange={(next) => {
        latestProfile = next;
      }}
      adoptedIds={['routine-shift-commute']}
      onToggleAdopt={(id) => {
        toggledIds.push(id);
      }}
    />
  );

  try {
    // Verify initial adopted impact summary
    const summary = container.querySelector('[data-testid="direct-impact-summary"]')!;
    assert.ok(summary.textContent?.includes('1/ 6') || summary.textContent?.includes('1 / 6'));

    // Change commute select -> bike_walk
    const commuteSelect = container.querySelector<HTMLSelectElement>('#lifestyle-commute')!;
    await triggerSelectChange(commuteSelect, 'bike_walk');
    assert.equal(latestProfile.commute, 'bike_walk');

    // Filter to Indoor Air Hacks (2 items)
    const buttons = Array.from(container.querySelectorAll('button'));
    const indoorTab = buttons.find((b) => b.textContent === 'Indoor Air Hacks')!;
    await triggerClick(indoorTab);
    assert.equal(container.querySelectorAll('article').length, 2);

    // Click Adopt Choice button on first visible card
    const adoptBtn = container.querySelector('article button')!;
    await triggerClick(adoptBtn);
    assert.equal(toggledIds.length, 1);
  } finally {
    await unmount();
  }
});

test('ForecastChartSection switches pollutant channel, 48h horizon, and scrubs with keyboard arrows', async () => {
  const city = buildCityDataFromSeed(URBAN_CITY_SEEDS[2]!); // Tokyo
  const { container, unmount } = await mountInJsdom(
    <ForecastChartSection cityName={city.name} hourly={city.hourly} scale="us" />
  );

  try {
    const chartRegion = container.querySelector('[data-testid="forecast-chart"]')!;
    await triggerKeyDown(chartRegion, 'ArrowRight');
    assert.ok(!container.querySelector('[aria-live="polite"]')?.textContent?.includes('Now'));

    await triggerKeyDown(chartRegion, 'Home');
    assert.ok(container.querySelector('[aria-live="polite"]')?.textContent?.includes('Now'));

    await triggerKeyDown(chartRegion, 'End');
    const endLabel = city.hourly[23]!.label;
    assert.ok(container.querySelector('[aria-live="polite"]')?.textContent?.includes(endLabel));

    const buttons = Array.from(container.querySelectorAll('button'));
    await triggerClick(buttons.find((b) => b.textContent === 'PM2.5')!);
    assert.ok(container.textContent?.includes('WHO Limit (15)'));

    await triggerClick(buttons.find((b) => b.textContent === '48 Hours')!);
    assert.ok(container.textContent?.includes('WHO Limit (15)'));
  } finally {
    await unmount();
  }
});

test('DistrictsAndCompareSection selects and removes compared cities and renders empty state', async () => {
  const delhi = buildCityDataFromSeed(URBAN_CITY_SEEDS[3]!);
  const london = buildCityDataFromSeed(URBAN_CITY_SEEDS[1]!);
  let selectedId = '';
  let removedId = '';

  const { container, unmount } = await mountInJsdom(
    <DistrictsAndCompareSection
      activeCity={delhi}
      comparedCities={[delhi, london]}
      scale="us"
      onSelectComparedCity={(c) => {
        selectedId = c.id;
      }}
      onRemoveComparedCity={(id) => {
        removedId = id;
      }}
    />
  );

  try {
    assert.ok(container.textContent?.includes('Cleanest Air'));
    const selectLondonBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'London'
    )!;
    await triggerClick(selectLondonBtn);
    assert.equal(selectedId, 'london');

    const removeBtn = container.querySelector(
      'button[aria-label="Remove Delhi from comparison"]'
    )!;
    await triggerClick(removeBtn);
    assert.equal(removedId, 'delhi');
  } finally {
    await unmount();
  }

  const emptyHtml = renderToStaticMarkup(
    <DistrictsAndCompareSection
      activeCity={delhi}
      comparedCities={[]}
      scale="us"
      onSelectComparedCity={() => {}}
      onRemoveComparedCity={() => {}}
    />
  );
  assert.ok(emptyHtml.includes('No cities added for comparison'));
});

test('HealthAndCalculatorSection updates composite AQI on numeric input and resets on Sync click', async () => {
  const ny = buildCityDataFromSeed(URBAN_CITY_SEEDS[0]!);
  const { container, unmount } = await mountInJsdom(
    <HealthAndCalculatorSection activeCity={ny} />
  );

  try {
    const pm25Input = container.querySelector<HTMLInputElement>('#calc-pm25-num')!;
    await triggerInputChange(pm25Input, '150');
    const result = container.querySelector('[data-testid="calculator-result"]')!;
    assert.ok(result.textContent?.includes('Very Unhealthy'));

    const pm25Slider = container.querySelector<HTMLInputElement>('#calc-pm25')!;
    await triggerInputChange(pm25Slider, '260');
    assert.ok(result.textContent?.includes('Hazardous'));

    const syncBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes(`Sync with ${ny.name}`)
    )!;
    await triggerClick(syncBtn);
    assert.ok(result.textContent?.includes('Moderate'));
  } finally {
    await unmount();
  }
});

test('ErrorBoundary catches thrown child render errors and recovers on Try Again', async () => {
  let shouldThrow = true;
  function FlakyDashboard() {
    if (shouldThrow) {
      throw new Error('Simulated telemetry failure');
    }
    return <div>Recovered Dashboard</div>;
  }

  const origConsoleError = console.error;
  console.error = () => {};

  const { container, unmount } = await mountInJsdom(
    <ErrorBoundary>
      <FlakyDashboard />
    </ErrorBoundary>
  );

  try {
    const alert = container.querySelector('[role="alert"]');
    assert.ok(alert?.textContent?.includes('Unable to display air quality dashboard'));
    assert.ok(alert?.textContent?.includes('Simulated telemetry failure'));

    shouldThrow = false;
    const retryBtn = container.querySelector('button')!;
    await triggerClick(retryBtn);
    assert.ok(container.textContent?.includes('Recovered Dashboard'));
  } finally {
    console.error = origConsoleError;
    await unmount();
  }
});

test('App integrates full dashboard workflows including hub switch, action adoption, and persistence', async () => {
  clearApiCache();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('Offline fallback', { status: 503 })) as typeof fetch;

  const { container, window, unmount } = await mountInJsdom(<App />);

  try {
    // Initial render shows New York baseline
    assert.ok(container.querySelector('h1')?.textContent?.includes('New York Air Quality Index'));
    assert.ok(container.querySelector('a[href="#main-content"]')?.textContent?.includes('Skip to main content'));

    // Adopt a third sustainable action and verify persistence in localStorage
    const adoptBtn = container.querySelector(
      'button[aria-label^="Adopt Choice:"]'
    )!;
    await triggerClick(adoptBtn);
    const savedAdopted = window.localStorage.getItem('aeropulse_adopted_actions_v1');
    assert.ok(savedAdopted && JSON.parse(savedAdopted).length === 3);

    // Change cooking fuel to electric and verify persistence
    const cookingSelect = container.querySelector<HTMLSelectElement>('#lifestyle-cooking')!;
    await triggerSelectChange(cookingSelect, 'electric');
    assert.ok(window.localStorage.getItem('aeropulse_lifestyle_v1')?.includes('"electric"'));

    // Switch active city to Delhi via Major Hubs button
    const delhiBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === 'Delhi'
    )!;
    await triggerClick(delhiBtn);
    assert.ok(container.querySelector('h1')?.textContent?.includes('Delhi Air Quality Index'));
  } finally {
    globalThis.fetch = originalFetch;
    await unmount();
  }
});
