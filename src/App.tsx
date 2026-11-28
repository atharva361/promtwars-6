import { AqiOverviewSection } from './components/AqiOverviewSection';
import { DistrictsAndCompareSection } from './components/DistrictsAndCompareSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ForecastChartSection } from './components/ForecastChartSection';
import { Header } from './components/Header';
import { HealthAndCalculatorSection } from './components/HealthAndCalculatorSection';
import { LifestyleActionPlannerSection } from './components/LifestyleActionPlannerSection';
import { SearchToolbar } from './components/SearchToolbar';
import { useAirQualityDashboard } from './hooks/useAirQualityDashboard';

export default function App() {
  const {
    activeCity,
    comparedCities,
    savedCities,
    scale,
    lifestyle,
    adoptedIds,
    loadingCity,
    locating,
    locationNotice,
    isCurrentSaved,
    isCurrentCompared,
    setScale,
    setLifestyle,
    selectCity,
    refreshActiveCity,
    selectComparedCity,
    removeComparedCity,
    toggleSaveCurrent,
    toggleCompareCurrent,
    toggleAdoptAction,
    useMyLocation,
    dismissNotice,
  } = useAirQualityDashboard();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-blue-700"
      >
        Skip to main content
      </a>

      <Header locating={locating} onUseMyLocation={useMyLocation} />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {loadingCity
          ? `Loading air quality telemetry for ${activeCity.name}`
          : `Showing ${activeCity.name} air quality: ${
              scale === 'us' ? activeCity.usAqi : activeCity.euAqi
            } ${scale === 'us' ? 'US EPA AQI' : 'EU EAQI'}`}
      </div>

      <ErrorBoundary>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          <SearchToolbar
            activeCityId={activeCity.id}
            activeCityName={activeCity.name}
            scale={scale}
            onScaleChange={setScale}
            onSelectCity={(city) => void selectCity(city)}
            savedCities={savedCities}
            isCurrentSaved={isCurrentSaved}
            onToggleSaveCurrent={toggleSaveCurrent}
            isCurrentCompared={isCurrentCompared}
            onToggleCompareCurrent={toggleCompareCurrent}
            compareCount={comparedCities.length}
            locationNotice={locationNotice}
            onDismissNotice={dismissNotice}
          />

          <AqiOverviewSection
            city={activeCity}
            scale={scale}
            loading={loadingCity}
            onRefresh={() => void refreshActiveCity()}
          />

          <LifestyleActionPlannerSection
            activeCity={activeCity}
            profile={lifestyle}
            onProfileChange={setLifestyle}
            adoptedIds={adoptedIds}
            onToggleAdopt={toggleAdoptAction}
          />

          <ForecastChartSection
            cityName={activeCity.name}
            hourly={activeCity.hourly}
            scale={scale}
          />

          <DistrictsAndCompareSection
            activeCity={activeCity}
            comparedCities={comparedCities}
            scale={scale}
            onSelectComparedCity={selectComparedCity}
            onRemoveComparedCity={removeComparedCity}
          />

          <HealthAndCalculatorSection activeCity={activeCity} />
        </main>
      </ErrorBoundary>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            AeroPulse Urban Air Quality Checker · Standards based on US EPA 2024 &amp; WHO 2021
            Guidelines
          </span>
          <span>
            Atmospheric telemetry via Open-Meteo Copernicus CAMS &amp; local reference stations
          </span>
        </div>
      </footer>
    </div>
  );
}
