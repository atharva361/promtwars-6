import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { URBAN_CITY_SEEDS, buildCityDataFromSeed } from '../data/urbanPresets';
import {
  CitySearchResult,
  fetchCityAirQuality,
  findNearestPresetCity,
  toCitySearchResult,
} from '../services/airQualityApi';
import { AqiScale, CityAirQualityData } from '../utils/airQuality';
import {
  loadAdoptedActionIds,
  loadLifestyleProfile,
  loadSavedScale,
  loadSavedWatchlist,
  saveAdoptedActionIds,
  saveLifestyleProfile,
  saveScale,
  saveWatchlist,
  toggleComparisonCity,
  toggleWatchlistCity,
} from '../utils/storage';
import { LifestyleProfile } from '../utils/sustainableActions';

export interface AirQualityDashboardState {
  activeCity: CityAirQualityData;
  comparedCities: CityAirQualityData[];
  savedCities: CitySearchResult[];
  scale: AqiScale;
  lifestyle: LifestyleProfile;
  adoptedIds: string[];
  loadingCity: boolean;
  locating: boolean;
  locationNotice: string | null;
  isCurrentSaved: boolean;
  isCurrentCompared: boolean;
  setScale: (scale: AqiScale) => void;
  setLifestyle: (profile: LifestyleProfile) => void;
  selectCity: (city: CitySearchResult) => Promise<void>;
  refreshActiveCity: () => Promise<void>;
  selectComparedCity: (city: CityAirQualityData) => void;
  removeComparedCity: (cityId: string) => void;
  toggleSaveCurrent: () => void;
  toggleCompareCurrent: () => void;
  toggleAdoptAction: (actionId: string) => void;
  useMyLocation: () => void;
  dismissNotice: () => void;
}

/**
 * Manages urban air quality state, live Open-Meteo hydration with abort safety,
 * geolocation resolution, comparison matrix, watchlist, and lifestyle action plan state.
 */
export function useAirQualityDashboard(): AirQualityDashboardState {
  const initialCity = useMemo(() => buildCityDataFromSeed(URBAN_CITY_SEEDS[0]!), []);
  const initialLondon = useMemo(() => buildCityDataFromSeed(URBAN_CITY_SEEDS[1]!), []);

  const [activeCity, setActiveCity] = useState<CityAirQualityData>(initialCity);
  const [comparedCities, setComparedCities] = useState<CityAirQualityData[]>([
    initialCity,
    initialLondon,
  ]);
  const [savedCities, setSavedCities] = useState<CitySearchResult[]>(() => loadSavedWatchlist());
  const [scale, setScale] = useState<AqiScale>(() => loadSavedScale());
  const [lifestyle, setLifestyle] = useState<LifestyleProfile>(() => loadLifestyleProfile());
  const [adoptedIds, setAdoptedIds] = useState<string[]>(() => loadAdoptedActionIds());
  const [loadingCity, setLoadingCity] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const activeAbortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const mountedRef = useRef(true);

  const loadCity = useCallback(
    async (target: CitySearchResult, forceRefresh = false): Promise<void> => {
      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;
      const reqId = ++requestSeqRef.current;

      setLoadingCity(true);
      try {
        const data = await fetchCityAirQuality(target, controller.signal, forceRefresh);
        if (!mountedRef.current || reqId !== requestSeqRef.current || controller.signal.aborted) {
          return;
        }
        setActiveCity(data);
        setComparedCities((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      } catch {
        // Ignore aborted fetch cancellations cleanly
      } finally {
        if (mountedRef.current && reqId === requestSeqRef.current) {
          setLoadingCity(false);
        }
      }
    },
    []
  );

  // Hydrate initial New York reading with live Open-Meteo telemetry on mount
  useEffect(() => {
    mountedRef.current = true;
    const ny = URBAN_CITY_SEEDS[0]!;
    void loadCity(toCitySearchResult(ny));
    return () => {
      mountedRef.current = false;
      activeAbortRef.current?.abort();
    };
  }, [loadCity]);

  useEffect(() => {
    saveWatchlist(savedCities);
  }, [savedCities]);

  useEffect(() => {
    saveScale(scale);
  }, [scale]);

  useEffect(() => {
    saveLifestyleProfile(lifestyle);
  }, [lifestyle]);

  useEffect(() => {
    saveAdoptedActionIds(adoptedIds);
  }, [adoptedIds]);

  const useMyLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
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
        if (mountedRef.current) {
          setLocating(false);
        }
      },
      () => {
        if (mountedRef.current) {
          setLocating(false);
          setLocationNotice(
            'Location permission was declined or unavailable. Select a hub or search any city below.'
          );
        }
      },
      { timeout: 5000 }
    );
  }, [loadCity]);

  const refreshActiveCity = useCallback(
    () => loadCity(toCitySearchResult(activeCity), true),
    [activeCity, loadCity]
  );

  const selectCity = useCallback(
    (city: CitySearchResult) => loadCity(city, false),
    [loadCity]
  );

  const selectComparedCity = useCallback((city: CityAirQualityData) => {
    setActiveCity(city);
  }, []);

  const removeComparedCity = useCallback((cityId: string) => {
    setComparedCities((prev) => prev.filter((c) => c.id !== cityId));
  }, []);

  const isCurrentSaved = useMemo(
    () => savedCities.some((c) => c.id === activeCity.id),
    [savedCities, activeCity.id]
  );

  const toggleSaveCurrent = useCallback(() => {
    const entry = toCitySearchResult(activeCity);
    setSavedCities((prev) => toggleWatchlistCity(prev, entry));
  }, [activeCity]);

  const isCurrentCompared = useMemo(
    () => comparedCities.some((c) => c.id === activeCity.id),
    [comparedCities, activeCity.id]
  );

  const toggleCompareCurrent = useCallback(() => {
    setComparedCities((prev) => toggleComparisonCity(prev, activeCity));
  }, [activeCity]);

  const toggleAdoptAction = useCallback((actionId: string) => {
    setAdoptedIds((prev) =>
      prev.includes(actionId) ? prev.filter((id) => id !== actionId) : [...prev, actionId]
    );
  }, []);

  const dismissNotice = useCallback(() => {
    setLocationNotice(null);
  }, []);

  return {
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
  };
}
