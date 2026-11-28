import { useEffect, useRef, useState } from 'react';
import { Bookmark, GitCompareArrows, Search, X } from 'lucide-react';
import { FEATURED_CITY_IDS, URBAN_CITY_SEEDS } from '../data/urbanPresets';
import { CitySearchResult, searchUrbanCities } from '../services/airQualityApi';
import { AqiScale } from '../utils/airQuality';

interface SearchToolbarProps {
  activeCityId: string;
  activeCityName: string;
  scale: AqiScale;
  onScaleChange: (scale: AqiScale) => void;
  onSelectCity: (city: CitySearchResult) => void;
  savedCities: CitySearchResult[];
  isCurrentSaved: boolean;
  onToggleSaveCurrent: () => void;
  isCurrentCompared: boolean;
  onToggleCompareCurrent: () => void;
  compareCount: number;
  locationNotice: string | null;
  onDismissNotice: () => void;
}

export function SearchToolbar({
  activeCityId,
  activeCityName,
  scale,
  onScaleChange,
  onSelectCity,
  savedCities,
  isCurrentSaved,
  onToggleSaveCurrent,
  isCurrentCompared,
  onToggleCompareCurrent,
  compareCount,
  locationNotice,
  onDismissNotice,
}: SearchToolbarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CitySearchResult[]>([]);
  const [openDropdown, setOpenDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const featuredCities = URBAN_CITY_SEEDS.filter((c) => FEATURED_CITY_IDS.includes(c.id));

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      const found = await searchUrbanCities(trimmed);
      if (!cancelled) {
        setResults(found);
        setSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleChoose = (city: CitySearchResult) => {
    setQuery('');
    setOpenDropdown(false);
    onSelectCity(city);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    const found = await searchUrbanCities(trimmed);
    setSearching(false);
    if (found.length > 0) {
      handleChoose(found[0]);
    }
  };

  return (
    <section aria-label="City search and monitoring controls" className="space-y-4">
      {locationNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700"
        >
          <span>{locationNotice}</span>
          <button
            type="button"
            onClick={onDismissNotice}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input with Autocomplete */}
        <div ref={containerRef} className="relative w-full lg:max-w-md">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <label htmlFor="city-search" className="sr-only">
              Search city or urban monitoring zone
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="city-search"
              type="text"
              value={query}
              onFocus={() => {
                if (query.trim()) setOpenDropdown(true);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenDropdown(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setOpenDropdown(false);
                }
              }}
              placeholder="Search any city (e.g., Tokyo, Paris, Chicago)…"
              autoComplete="off"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-24 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-700 focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 inline-flex h-8 items-center rounded-md bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {searching ? 'Checking…' : 'Check Air'}
            </button>
          </form>

          {openDropdown && query.trim().length > 0 && (
            <div
              role="listbox"
              aria-label="Matching cities"
              className="absolute left-0 right-0 top-12 z-20 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
            >
              {searching && results.length === 0 ? (
                <div className="px-4 py-3 text-xs text-slate-500">Searching urban stations…</div>
              ) : results.length === 0 ? (
                <div className="px-4 py-3 text-xs text-slate-500">
                  Press Enter to check air quality for "{query.trim()}".
                </div>
              ) : (
                results.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    role="option"
                    aria-selected={city.id === activeCityId}
                    onClick={() => handleChoose(city)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-900">
                      {city.name}
                      <span className="font-normal text-slate-500">
                        {city.region ? `, ${city.region}` : ''} · {city.country}
                      </span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                      {city.latitude.toFixed(2)}, {city.longitude.toFixed(2)}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Workspace Controls: Scale Switch + Save + Compare */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="AQI standard scale"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => onScaleChange('us')}
              aria-pressed={scale === 'us'}
              className={`min-h-8 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                scale === 'us'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              US EPA AQI
            </button>
            <button
              type="button"
              onClick={() => onScaleChange('eu')}
              aria-pressed={scale === 'eu'}
              className={`min-h-8 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                scale === 'eu'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EU EAQI
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSaveCurrent}
            aria-pressed={isCurrentSaved}
            aria-label={isCurrentSaved ? `Remove ${activeCityName} from saved` : `Save ${activeCityName}`}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isCurrentSaved
                ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5 shrink-0"
              fill={isCurrentSaved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span>{isCurrentSaved ? 'Saved' : 'Save City'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCompareCurrent}
            aria-pressed={isCurrentCompared}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isCurrentCompared
                ? 'border-slate-900 bg-slate-900 text-white hover:bg-slate-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {isCurrentCompared ? `In Compare (${compareCount}/3)` : `Compare (${compareCount}/3)`}
            </span>
          </button>
        </div>
      </div>

      {/* Quick Presets + Watchlist Strip */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-slate-500">Major Hubs</span>
          {featuredCities.map((city) => {
            const active = city.id === activeCityId;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() =>
                  onSelectCity({
                    id: city.id,
                    name: city.name,
                    country: city.country,
                    region: city.region,
                    latitude: city.latitude,
                    longitude: city.longitude,
                    timezone: city.timezone,
                  })
                }
                aria-pressed={active}
                className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>

        {savedCities.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 sm:border-l sm:border-t-0 sm:border-slate-200 sm:pl-4 sm:pt-0">
            <span className="mr-1 text-xs font-medium text-slate-500">Saved Watchlist</span>
            {savedCities.map((city) => {
              const active = city.id === activeCityId;
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectCity(city)}
                  aria-pressed={active}
                  className={`min-h-8 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
