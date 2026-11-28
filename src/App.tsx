import { useCallback, useEffect, useRef, useState } from 'react';
import { AqiOverviewSection } from './components/AqiOverviewSection';
import { DistrictsAndCompareSection } from './components/DistrictsAndCompareSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ForecastChartSection } from './components/ForecastChartSection';
import { Header } from './components/Header';
import { HealthAndCalculatorSection } from './components/HealthAndCalculatorSection';
import { SearchToolbar } from './components/SearchToolbar';
import { URBAN_CITY_SEEDS, buildCityDataFromSeed } from './data/urbanPresets';
import {
  CitySearchResult,
  fetchCityAirQuality,
  findNearestPresetCity,
} from './services/airQualityApi';
import { AqiScale, CityAirQualityData } from './utils/airQuality';
import {
  loadSavedScale,
  loadSavedWatchlist,
  saveScale,
  saveWatchlist,
  toggleComparisonCity,
  toggleWatchlistCity,
} from './utils/storage';

export default function App() {
  const initialCity = buildCityDataFromSeed(URBAN_CITY_SEEDS[0]); // New York deterministic first paint
  const initialLondon = buildCityDataFromSeed(URBAN_CITY_SEEDS[1]); // London for initial comparison

  const [activeCity, setActiveCity] = useState<CityAirQualityData>(initialCity);
  const [comparedCities, setComparedCities] = useState<CityAirQualityData[]>([
    initialCity,
    initialLondon,
  ]);
  const [savedCities, setSavedCities] = useState<CitySearchResult[]>(() => loadSavedWatchlist());
  const [scale, setScale] = useState<AqiScale>(() => loadSavedScale());
  const [loadingCity, setLoadingCity] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const activeAbortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  const loadCity = useCallback(async (target: CitySearchResult) => {
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;
    const reqId = ++requestSeqRef.current;

    setLoadingCity(true);
    try {
      const data = await fetchCityAirQuality(target, controller.signal);
      if (reqId !== requestSeqRef.current || controller.signal.aborted) {
        return;
      }
      setActiveCity(data);
      setComparedCities((prev) =>
        prev.map((item) => (item.id === data.id ? data : item))
      );
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoadingCity(false);
      }
    }
  }, []);

  // Hydrate initial New York reading with live Open-Meteo telemetry on mount
  useEffect(() => {
    const ny = URBAN_CITY_SEEDS[0];
    void loadCity({
      id: ny.id,
      name: ny.name,
      country: ny.country,
      region: ny.region,
      latitude: ny.latitude,
      longitude: ny.longitude,
      timezone: ny.timezone,
    });
    return () => {
      activeAbortRef.current?.abort();
    };
  }, [loadCity]);

  useEffect(() => {
    saveWatchlist(savedCities);
  }, [savedCities]);

  useEffect(() => {
    saveScale(scale);
  }, [scale]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice(
        'Geolocation is unavailable in this browser. Search any city above to inspect its air quality.'
      );
      return;
    }

    setLocating(true);
    setLocationNotice(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Math.round(pos.coords.latitude * 1000) / 1000;
        const lon = Math.round(pos.coords.longitude * 1000) / 1000;
        const nearest = findNearestPresetCity(lat, lon);
        const target: CitySearchResult = {
          id: `geo-${lat.toFixed(2)}-${lon.toFixed(2)}`,
          name: `Local Coordinates (${nearest.name} Metro)`,
          country: nearest.country,
          latitude: lat,
          longitude: lon,
          timezone: 'auto',
        };
        await loadCity(target);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationNotice(
          'Location permission was declined or unavailable. Select a hub or search any city below.'
        );
      },
      { timeout: 5000 }
    );
  };

  const isCurrentSaved = savedCities.some((c) => c.id === activeCity.id);
  const handleToggleSaveCurrent = () => {
    const entry: CitySearchResult = {
      id: activeCity.id,
      name: activeCity.name,
      country: activeCity.country,
      region: activeCity.region,
      latitude: activeCity.latitude,
      longitude: activeCity.longitude,
      timezone: activeCity.timezone,
    };
    setSavedCities((prev) => toggleWatchlistCity(prev, entry));
  };

  const isCurrentCompared = comparedCities.some((c) => c.id === activeCity.id);
  const handleToggleCompareCurrent = () => {
    setComparedCities((prev) => toggleComparisonCity(prev, activeCity));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header locating={locating} onUseMyLocation={handleUseMyLocation} />

      <ErrorBoundary>
        <main className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <SearchToolbar
            activeCityId={activeCity.id}
            activeCityName={activeCity.name}
            scale={scale}
            onScaleChange={setScale}
            onSelectCity={(city) => void loadCity(city)}
            savedCities={savedCities}
            isCurrentSaved={isCurrentSaved}
            onToggleSaveCurrent={handleToggleSaveCurrent}
            isCurrentCompared={isCurrentCompared}
            onToggleCompareCurrent={handleToggleCompareCurrent}
            compareCount={comparedCities.length}
            locationNotice={locationNotice}
            onDismissNotice={() => setLocationNotice(null)}
          />

          <AqiOverviewSection
            city={activeCity}
            scale={scale}
            loading={loadingCity}
            onRefresh={() =>
              void loadCity({
                id: activeCity.id,
                name: activeCity.name,
                country: activeCity.country,
                region: activeCity.region,
                latitude: activeCity.latitude,
                longitude: activeCity.longitude,
                timezone: activeCity.timezone,
              })
            }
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
            onSelectComparedCity={(city) => setActiveCity(city)}
            onRemoveComparedCity={(id) =>
              setComparedCities((prev) => prev.filter((c) => c.id !== id))
            }
          />

          <HealthAndCalculatorSection activeCity={activeCity} />
        </main>
      </ErrorBoundary>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>AeroPulse Urban Air Quality Checker · Standards based on US EPA 2024 &amp; WHO 2021 Guidelines</span>
          <span>Atmospheric telemetry via Open-Meteo Copernicus CAMS &amp; local reference stations</span>
        </div>
      </footer>
    </div>
  );
}
