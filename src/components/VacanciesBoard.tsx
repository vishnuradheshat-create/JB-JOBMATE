import { AlertCircle, Building2, CheckCircle2, MapPin, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ALL_INDIA_CITIES,
  CandidateProfile,
  Vacancy,
  VacancySplitPolicy,
} from '../types/jobmate';
import {
  INDIA_REGIONS,
  IndiaRegion,
  filterVacancies,
  formatLocationFilterLabel,
  getCitiesInRegion,
  getIndiaRegionForCity,
  parseLocationFilterValue,
} from '../utils/locationFilter';
import { formatINR } from '../utils/matching';

interface VacanciesBoardProps {
  vacancies: Vacancy[];
  activePartner: CandidateProfile | null;
  appliedVacancyIds: string[];
  onApplyAsPair: (vacancy: Vacancy) => void;
  onFindPartnerFirst: () => void;
}

const POLICY_TABS: { id: 'all' | VacancySplitPolicy; label: string }[] = [
  { id: 'all', label: 'All Jobs' },
  { id: 'job_sharing_permitted', label: 'Job-Share Ready' },
  { id: 'open_to_splitting', label: 'Open to Splitting' },
  { id: 'split_not_permitted', label: 'Full-Time Only' },
];

const REGION_ACCENTS: Record<
  IndiaRegion,
  { badge: string; dot: string; icon: string }
> = {
  'North India': {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    icon: 'text-indigo-600',
  },
  'West India': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    icon: 'text-amber-600',
  },
  'South India': {
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    dot: 'bg-teal-500',
    icon: 'text-teal-600',
  },
  'Central India': {
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    dot: 'bg-sky-500',
    icon: 'text-sky-600',
  },
  'East & North-East India': {
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    dot: 'bg-rose-500',
    icon: 'text-rose-600',
  },
};

export function VacanciesBoard({
  vacancies,
  activePartner,
  appliedVacancyIds,
  onApplyAsPair,
  onFindPartnerFirst,
}: VacanciesBoardProps) {
  const [policyFilter, setPolicyFilter] = useState<'all' | VacancySplitPolicy>('all');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredVacancies = useMemo(
    () =>
      filterVacancies(vacancies, {
        policyFilter,
        locationFilter,
        searchQuery,
      }),
    [vacancies, policyFilter, locationFilter, searchQuery]
  );

  const activeLocationLabel = formatLocationFilterLabel(locationFilter);
  const parsedLocation = parseLocationFilterValue(locationFilter);
  const activeRegionAccent =
    parsedLocation.kind === 'region'
      ? REGION_ACCENTS[parsedLocation.region]
      : parsedLocation.kind === 'city'
      ? REGION_ACCENTS[getIndiaRegionForCity(parsedLocation.city)]
      : null;

  const policyLabel = (policy: VacancySplitPolicy) => {
    switch (policy) {
      case 'job_sharing_permitted':
        return {
          text: 'Job Sharing Permitted',
          tone: 'text-emerald-700',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
        };
      case 'open_to_splitting':
        return {
          text: 'Open to Two-Candidate Split',
          tone: 'text-orange-700',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-orange-600 shrink-0" />,
        };
      case 'split_not_permitted':
        return {
          text: 'Split Not Permitted (Employer Approval Required)',
          tone: 'text-rose-700',
          icon: <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />,
        };
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Filter Controls */}
      <section className="bg-white border border-indigo-100 rounded-xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Step 2: Shared Jobs Across India
            </h1>
            <p className="text-sm text-slate-600">
              Browse jobs by Indian city or region. Green roles welcome two-person teams; red roles require one full-time person.
            </p>
          </div>

          {activePartner ? (
            <div className="text-xs text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-lg px-3.5 py-2 shrink-0">
              Applying together with <strong className="text-emerald-700">{activePartner.name}</strong>
            </div>
          ) : (
            <button
              type="button"
              onClick={onFindPartnerFirst}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md whitespace-nowrap shrink-0 self-start"
            >
              Pick a Partner First &rarr;
            </button>
          )}
        </div>

        {/* Search & Location Filter Header */}
        <div className="pt-4 border-t border-indigo-100 space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1 min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="vacancy-search" className="sr-only">
                Search vacancies
              </label>
              <input
                id="vacancy-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchQuery) {
                    e.stopPropagation();
                    setSearchQuery('');
                  }
                }}
                placeholder="Search title, company, city, or skill..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-slate-300 hover:border-indigo-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear vacancy search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative min-w-[250px]">
              <MapPin
                className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                  activeRegionAccent ? activeRegionAccent.icon : 'text-indigo-600'
                }`}
              />
              <label htmlFor="vacancy-location" className="sr-only">
                Filter by city or region in India
              </label>
              <select
                id="vacancy-location"
                aria-label="Filter by city or region in India"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm font-medium bg-white border border-slate-300 hover:border-indigo-400 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-colors"
              >
                <option value="All">All India (Cities &amp; Regions)</option>
                <optgroup label="Regions in India">
                  {INDIA_REGIONS.map((region) => (
                    <option key={region} value={`region:${region}`}>
                      {region} ({getCitiesInRegion(region).length} hubs)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Specific Cities">
                  {ALL_INDIA_CITIES.map((city) => (
                    <option key={city} value={`city:${city}`}>
                      {city}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {(policyFilter !== 'all' || locationFilter !== 'All' || searchQuery.trim() !== '') && (
              <button
                type="button"
                onClick={() => {
                  setPolicyFilter('all');
                  setLocationFilter('All');
                  setSearchQuery('');
                }}
                className="px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Policy Segmented Control */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-indigo-50/90 border border-indigo-100 rounded-lg w-fit" role="group" aria-label="Filter by split policy">
              {POLICY_TABS.map((tab) => {
                const active = policyFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPolicyFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-150 whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-gradient-to-r from-indigo-600 to-teal-600 text-white shadow-xs'
                        : 'text-indigo-900 hover:bg-white hover:text-indigo-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>
                Showing <strong className="text-slate-900">{filteredVacancies.length}</strong>{' '}
                {filteredVacancies.length === 1 ? 'vacancy' : 'vacancies'} in
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-semibold rounded-md border ${
                  activeRegionAccent
                    ? activeRegionAccent.badge
                    : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeRegionAccent ? activeRegionAccent.dot : 'bg-indigo-600'
                  }`}
                  aria-hidden="true"
                />
                <span>{activeLocationLabel}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Vacancy List */}
      {filteredVacancies.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-slate-900">
            No vacancies match these filters
          </p>
          <p className="text-sm text-slate-600">
            No open listings currently match <strong className="text-slate-800">{activeLocationLabel}</strong> with the selected filters. Switch to All India to explore all shared roles.
          </p>
          <button
            type="button"
            onClick={() => {
              setPolicyFilter('all');
              setLocationFilter('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 rounded-lg transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
          >
            Show All Vacancies
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredVacancies.map((vacancy) => {
            const policy = policyLabel(vacancy.splitPolicy);
            const alreadyApplied = appliedVacancyIds.includes(vacancy.id);
            const isSplittable = vacancy.splitPolicy !== 'split_not_permitted';
            const halfSalary = Math.round(vacancy.monthlySalary / 2);
            const region = getIndiaRegionForCity(vacancy.city);
            const accent = REGION_ACCENTS[region];

            return (
              <article
                key={vacancy.id}
                className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:bg-indigo-50/25 transition-colors duration-150"
              >
                <div className="space-y-2.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {policy.icon}
                    <span className={policy.tone}>{policy.text}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-500 font-normal">Posted {vacancy.postedAt}</span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {vacancy.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 mt-1">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                        <Building2 className="w-4 h-4 text-slate-400" />
                        <span>{vacancy.company}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${accent.dot}`} aria-hidden="true" />
                        <span>{vacancy.city}, {region} ({vacancy.workPreference})</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{vacancy.workingDays[0]}–{vacancy.workingDays[vacancy.workingDays.length - 1]}, {vacancy.workingHours}</span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {vacancy.description}
                  </p>

                  <p className="text-xs text-slate-500">
                    <span className="font-medium text-slate-700">Required skills:</span>{' '}
                    {vacancy.requiredSkills.join(' · ')}
                  </p>
                </div>

                <div className="lg:text-right flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-200">
                  <div>
                    <p className="font-mono tabular-nums text-xl font-bold text-slate-900">
                      {formatINR(vacancy.monthlySalary)}
                      <span className="text-xs font-sans font-normal text-slate-500">/mo total</span>
                    </p>
                    {isSplittable ? (
                      <p className="text-xs text-emerald-700 font-semibold font-mono tabular-nums mt-0.5">
                        ~{formatINR(halfSalary)}/mo per partner (50/50)
                      </p>
                    ) : (
                      <p className="text-xs text-rose-600 mt-0.5">
                        Single incumbent only
                      </p>
                    )}
                  </div>

                  {!isSplittable ? (
                    <span className="inline-flex items-center px-3.5 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
                      Employer Disallows Splitting
                    </span>
                  ) : alreadyApplied ? (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Joint Application Submitted</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onApplyAsPair(vacancy)}
                      className="px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 rounded-lg transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md whitespace-nowrap shrink-0"
                    >
                      Apply Together
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
