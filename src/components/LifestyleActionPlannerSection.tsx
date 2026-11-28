import { memo, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { CityAirQualityData } from '../utils/airQuality';
import {
  ActionCategory,
  ActivityProfile,
  CommuteMode,
  CookingFuel,
  HomeType,
  LifestyleProfile,
  calculateAdoptedImpactTotals,
  generateTailoredActionPlan,
} from '../utils/sustainableActions';

interface LifestyleActionPlannerSectionProps {
  activeCity: CityAirQualityData;
  profile: LifestyleProfile;
  onProfileChange: (next: LifestyleProfile) => void;
  adoptedIds: string[];
  onToggleAdopt: (actionId: string) => void;
}

type CategoryFilter = 'all' | ActionCategory;

const CATEGORY_LABEL: Record<ActionCategory, string> = {
  routine: 'Low-Emission Routine',
  indoor_hack: 'Indoor Air Quality Hack',
  sustainable_alt: 'Sustainable Alternative',
};

export const LifestyleActionPlannerSection = memo(function LifestyleActionPlannerSection({
  activeCity,
  profile,
  onProfileChange,
  adoptedIds,
  onToggleAdopt,
}: LifestyleActionPlannerSectionProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const plan = useMemo(
    () => generateTailoredActionPlan(activeCity, profile),
    [activeCity, profile]
  );
  const visibleActions = useMemo(
    () =>
      filter === 'all'
        ? plan.actions
        : plan.actions.filter((item) => item.category === filter),
    [plan.actions, filter]
  );

  const impact = useMemo(
    () => calculateAdoptedImpactTotals(plan.actions, adoptedIds),
    [plan.actions, adoptedIds]
  );

  return (
    <section
      id="action-plan"
      aria-labelledby="action-plan-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      {/* Header & Cleanest Window Callout */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2
            id="action-plan-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Tailored Routines, Indoor Air Hacks &amp; Sustainable Alternatives
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Personalized for {activeCity.name} ({activeCity.usAqi} US AQI · Primary driver{' '}
            {plan.dominantPollutantSymbol}) and your daily household profile
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span>
            Cleanest Outdoor Window:{' '}
            <strong className="font-mono text-slate-900">
              {plan.cleanestWindow.startLabel}–{plan.cleanestWindow.endLabel}
            </strong>{' '}
            <span className="font-mono tabular-nums text-emerald-700">
              ({plan.cleanestWindow.avgAqi} AQI)
            </span>
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span>
            Avoid Peak:{' '}
            <strong className="font-mono text-slate-900">
              {plan.cleanestWindow.peakAvoidLabel}
            </strong>{' '}
            <span className="font-mono tabular-nums text-slate-500">
              ({plan.cleanestWindow.peakAqi} AQI)
            </span>
          </span>
        </div>
      </div>

      {/* Lifestyle Profile Selectors */}
      <div className="mt-5 grid grid-cols-1 gap-3 border-b border-slate-100 pb-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="lifestyle-commute"
            className="block text-xs font-semibold text-slate-700"
          >
            Daily Commute Mode
          </label>
          <select
            id="lifestyle-commute"
            value={profile.commute}
            onChange={(e) =>
              onProfileChange({
                ...profile,
                commute: e.target.value as CommuteMode,
              })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
          >
            <option value="car">Solo Car / Rideshare</option>
            <option value="transit">Bus / Metro Rail</option>
            <option value="bike_walk">Bike / Walk</option>
            <option value="remote">Remote / Hybrid Home</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="lifestyle-home"
            className="block text-xs font-semibold text-slate-700"
          >
            Living Space
          </label>
          <select
            id="lifestyle-home"
            value={profile.homeType}
            onChange={(e) =>
              onProfileChange({
                ...profile,
                homeType: e.target.value as HomeType,
              })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
          >
            <option value="apartment">Urban Apartment / Flat</option>
            <option value="house">Detached / Suburban Home</option>
            <option value="shared">Shared Housing / Dorm</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="lifestyle-cooking"
            className="block text-xs font-semibold text-slate-700"
          >
            Kitchen Cooking Fuel
          </label>
          <select
            id="lifestyle-cooking"
            value={profile.cookingFuel}
            onChange={(e) =>
              onProfileChange({
                ...profile,
                cookingFuel: e.target.value as CookingFuel,
              })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
          >
            <option value="gas">Gas Stove / Open Burner</option>
            <option value="electric">Induction / Electric</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="lifestyle-activity"
            className="block text-xs font-semibold text-slate-700"
          >
            Household Routine &amp; Sensitivity
          </label>
          <select
            id="lifestyle-activity"
            value={profile.activity}
            onChange={(e) =>
              onProfileChange({
                ...profile,
                activity: e.target.value as ActivityProfile,
              })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
          >
            <option value="standard">Standard Urban Routine</option>
            <option value="athlete">Daily Runner / Outdoor Cyclist</option>
            <option value="sensitive">Sensitive Lungs / Kids / Asthma</option>
          </select>
        </div>
      </div>

      {/* Live Direct Impact Summary Strip */}
      <div
        className="mt-5 grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4"
        data-testid="direct-impact-summary"
        aria-live="polite"
      >
        <div>
          <div className="text-xs font-medium text-slate-500">Choices Adopted</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {impact.adoptedCount}
            <span className="ml-1 text-xs font-normal text-slate-500">
              / {plan.actions.length}
            </span>
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-500">
            Personal Exposure Cut
          </div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700">
            −{impact.combinedExposureReductionPct}%
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-500">
            Weekly CO₂e Avoided
          </div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-blue-700">
            {impact.weeklyCo2SavedKg.toFixed(1)}{' '}
            <span className="text-xs font-normal text-slate-500">kg</span>
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-500">
            Daily NOx Emissions Cut
          </div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {impact.dailyNoxAvoidedG.toFixed(1)}{' '}
            <span className="text-xs font-normal text-slate-500">g/day</span>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Recommendation category filter"
          className="inline-flex flex-wrap items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
          {(
            [
              { id: 'all', label: 'All Recommendations' },
              { id: 'routine', label: 'Low-Emission Routines' },
              { id: 'indoor_hack', label: 'Indoor Air Hacks' },
              { id: 'sustainable_alt', label: 'Sustainable Alternatives' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={filter === tab.id}
              className={`min-h-8 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500">
          Toggle actions below to calculate your direct daily impact
        </span>
      </div>

      {/* Tailored Action Grid */}
      <div className="mt-4 grid grid-cols-1 divide-y divide-slate-200 border-t border-slate-200 md:grid-cols-2 md:divide-y-0 md:gap-px md:bg-slate-200">
        {visibleActions.map((item) => {
          const isAdopted = adoptedIds.includes(item.id);
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between bg-white p-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      {CATEGORY_LABEL[item.category]}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleAdopt(item.id)}
                    aria-pressed={isAdopted}
                    aria-label={`${isAdopted ? 'Adopted' : 'Adopt Choice'}: ${item.title}`}
                    className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                      isAdopted
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {isAdopted && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{isAdopted ? 'Adopted' : 'Adopt Choice'}</span>
                  </button>
                </div>

                <p className="text-sm leading-relaxed text-slate-700">
                  {item.recommendation}
                </p>

                <p className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Why for {activeCity.name}:
                  </span>{' '}
                  {item.whyHere}
                </p>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="text-xs font-semibold text-slate-800">
                  Direct Impact: <span className="font-normal text-slate-600">{item.directImpactSummary}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums text-slate-600">
                  <span className="text-emerald-700 font-medium">
                    −{item.exposureReductionPct}% exposure
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-blue-700 font-medium">
                    −{item.co2SavedKgPerDay.toFixed(1)} kg CO₂e/day
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>−{item.noxReductionGramsPerDay.toFixed(1)} g NOx/day</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
});
