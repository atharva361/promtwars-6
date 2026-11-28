import { useCallback, useEffect, useState } from 'react';
import { AqiOverviewSection } from './components/AqiOverviewSection';
import { DistrictsAndCompareSection } from './components/DistrictsAndCompareSection';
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

const WATCHLIST_STORAGE_KEY = 'aeropulse_saved_cities_v1';
const SCALE_STORAGE_KEY = 'aeropulse_aqi_scale_v1';

function loadSavedWatchlist(): CitySearchResult[] {
  try {
    const raw = localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedScale(): AqiScale {
  try {
    const raw = localStorage.getItem(SCALE_STORAGE_KEY);
    return raw === 'eu' ? 'eu' : 'us';
  } catch {
    return 'us';
  }
}

export default function App() {
  const initialCity = buildCityDataFromSeed(URBAN_CITY_SEEDS[0]); // New York deterministic first paint
  const initialLondon = buildCityDataFromSeed(URBAN_CITY_SEEDS[1]); // London for initial comparison

  const [activeCity, setActiveCity] = useState<CityAirQualityData>(initialCity);
  const [comparedCities, setComparedCities] = useState<CityAirQualityData[]>([
    initialCity,
    initialLondon,
  ]);
  const [savedCities, setSavedCities] = useState<CitySearchResult[]>(loadSavedWatchlist);
  const [scale, setScale] = useState<AqiScale>(loadSavedScale);
  const [loadingCity, setLoadingCity] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const loadCity = useCallback(async (target: CitySearchResult) => {
    setLoadingCity(true);
    const data = await fetchCityAirQuality(target);
    setActiveCity(data);
    setComparedCities((prev) =>
      prev.map((item) => (item.id === data.id ? data : item))
    );
    setLoadingCity(false);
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
  }, [loadCity]);

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(savedCities));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedCities]);

  useEffect(() => {
    try {
      localStorage.setItem(SCALE_STORAGE_KEY, scale);
    } catch {
      // Ignore storage quota issues
    }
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
    if (isCurrentSaved) {
      setSavedCities((prev) => prev.filter((c) => c.id !== activeCity.id));
    } else {
      const entry: CitySearchResult = {
        id: activeCity.id,
        name: activeCity.name,
        country: activeCity.country,
        region: activeCity.region,
        latitude: activeCity.latitude,
        longitude: activeCity.longitude,
        timezone: activeCity.timezone,
      };
      setSavedCities((prev) => [entry, ...prev].slice(0, 6));
    }
  };

  const isCurrentCompared = comparedCities.some((c) => c.id === activeCity.id);
  const handleToggleCompareCurrent = () => {
    if (isCurrentCompared) {
      setComparedCities((prev) => prev.filter((c) => c.id !== activeCity.id));
    } else {
      setComparedCities((prev) => {
        if (prev.length >= 3) {
          return [...prev.slice(1), activeCity];
        }
        return [...prev, activeCity];
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header locating={locating} onUseMyLocation={handleUseMyLocation} />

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

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>AeroPulse Urban Air Quality Checker · Standards based on US EPA 2024 &amp; WHO 2021 Guidelines</span>
          <span>Atmospheric telemetry via Open-Meteo Copernicus CAMS &amp; local reference stations</span>
        </div>
      </footer>
    </div>
  );
}
