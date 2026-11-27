import {
  ALL_INDIA_CITIES,
  CityName,
  Vacancy,
  VacancySplitPolicy,
} from '../types/jobmate';

export const INDIA_REGIONS = [
  'North India',
  'West India',
  'South India',
  'Central India',
  'East & North-East India',
] as const;

export type IndiaRegion = (typeof INDIA_REGIONS)[number];

export const CITY_TO_REGION: Record<CityName, IndiaRegion> = {
  Mumbai: 'West India',
  Pune: 'West India',
  Ahmedabad: 'West India',
  'Delhi NCR': 'North India',
  Jaipur: 'North India',
  Chandigarh: 'North India',
  Lucknow: 'North India',
  Bengaluru: 'South India',
  Hyderabad: 'South India',
  Chennai: 'South India',
  Kochi: 'South India',
  Thiruvananthapuram: 'South India',
  Coimbatore: 'South India',
  Indore: 'Central India',
  Bhopal: 'Central India',
  Kolkata: 'East & North-East India',
  Guwahati: 'East & North-East India',
};

export function getIndiaRegionForCity(city: CityName): IndiaRegion {
  return CITY_TO_REGION[city];
}

export function getCitiesInRegion(region: IndiaRegion): CityName[] {
  return ALL_INDIA_CITIES.filter((city) => CITY_TO_REGION[city] === region);
}

export type ParsedLocationFilter =
  | { kind: 'all' }
  | { kind: 'region'; region: IndiaRegion }
  | { kind: 'city'; city: CityName };

export function parseLocationFilterValue(value: string): ParsedLocationFilter {
  if (!value || value === 'All') {
    return { kind: 'all' };
  }
  if (value.startsWith('region:')) {
    const region = value.slice('region:'.length) as IndiaRegion;
    if ((INDIA_REGIONS as readonly string[]).includes(region)) {
      return { kind: 'region', region };
    }
  }
  if (value.startsWith('city:')) {
    const city = value.slice('city:'.length) as CityName;
    if ((ALL_INDIA_CITIES as readonly string[]).includes(city)) {
      return { kind: 'city', city };
    }
  }
  // Backward-compatible direct city string
  if ((ALL_INDIA_CITIES as readonly string[]).includes(value)) {
    return { kind: 'city', city: value as CityName };
  }
  return { kind: 'all' };
}

export function formatLocationFilterLabel(value: string): string {
  const parsed = parseLocationFilterValue(value);
  switch (parsed.kind) {
    case 'all':
      return 'All India';
    case 'region':
      return parsed.region;
    case 'city':
      return parsed.city;
  }
}

export function matchesLocationFilter(city: CityName, locationFilter: string): boolean {
  const parsed = parseLocationFilterValue(locationFilter);
  switch (parsed.kind) {
    case 'all':
      return true;
    case 'region':
      return CITY_TO_REGION[city] === parsed.region;
    case 'city':
      return city === parsed.city;
  }
}

export interface VacancyFilterCriteria {
  policyFilter: 'all' | VacancySplitPolicy;
  locationFilter: string;
  searchQuery: string;
}

export function filterVacancies(
  vacancies: Vacancy[],
  { policyFilter, locationFilter, searchQuery }: VacancyFilterCriteria
): Vacancy[] {
  const q = searchQuery.trim().toLowerCase();
  return vacancies.filter((v) => {
    if (policyFilter !== 'all' && v.splitPolicy !== policyFilter) return false;
    if (!matchesLocationFilter(v.city, locationFilter)) return false;
    if (q) {
      const hit =
        v.title.toLowerCase().includes(q) ||
        v.company.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        getIndiaRegionForCity(v.city).toLowerCase().includes(q) ||
        v.requiredSkills.some((s) => s.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });
}
