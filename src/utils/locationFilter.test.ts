import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_VACANCIES } from '../data/seedData';
import { ALL_INDIA_CITIES } from '../types/jobmate';
import {
  CITY_TO_REGION,
  INDIA_REGIONS,
  filterVacancies,
  formatLocationFilterLabel,
  getCitiesInRegion,
  getIndiaRegionForCity,
  parseLocationFilterValue,
} from './locationFilter';

test('every city in ALL_INDIA_CITIES maps to a valid Indian region', () => {
  for (const city of ALL_INDIA_CITIES) {
    const region = getIndiaRegionForCity(city);
    assert.ok(INDIA_REGIONS.includes(region), `Missing valid region for ${city}`);
    assert.equal(CITY_TO_REGION[city], region);
  }
});

test('getCitiesInRegion covers all 17 cities without duplicates', () => {
  const collected = INDIA_REGIONS.flatMap((region) => getCitiesInRegion(region));
  assert.equal(collected.length, ALL_INDIA_CITIES.length);
  assert.equal(new Set(collected).size, ALL_INDIA_CITIES.length);
});

test('parseLocationFilterValue handles All, region:, and city: values', () => {
  assert.deepEqual(parseLocationFilterValue('All'), { kind: 'all' });
  assert.deepEqual(parseLocationFilterValue('region:West India'), {
    kind: 'region',
    region: 'West India',
  });
  assert.deepEqual(parseLocationFilterValue('city:Mumbai'), {
    kind: 'city',
    city: 'Mumbai',
  });
  assert.equal(formatLocationFilterLabel('All'), 'All India');
  assert.equal(formatLocationFilterLabel('region:South India'), 'South India');
  assert.equal(formatLocationFilterLabel('city:Delhi NCR'), 'Delhi NCR');
});

test('filterVacancies filters accurately by region in India', () => {
  const west = filterVacancies(SEED_VACANCIES, {
    policyFilter: 'all',
    locationFilter: 'region:West India',
    searchQuery: '',
  });
  assert.deepEqual(
    west.map((v) => v.city).sort(),
    ['Mumbai', 'Pune']
  );

  const north = filterVacancies(SEED_VACANCIES, {
    policyFilter: 'all',
    locationFilter: 'region:North India',
    searchQuery: '',
  });
  assert.deepEqual(
    north.map((v) => v.city),
    ['Delhi NCR']
  );

  const south = filterVacancies(SEED_VACANCIES, {
    policyFilter: 'all',
    locationFilter: 'region:South India',
    searchQuery: '',
  });
  assert.equal(south.length, 5);
  assert.ok(south.every((v) => getIndiaRegionForCity(v.city) === 'South India'));
});

test('filterVacancies filters by specific city and combines with policy and search query', () => {
  const mumbaiOnly = filterVacancies(SEED_VACANCIES, {
    policyFilter: 'all',
    locationFilter: 'city:Mumbai',
    searchQuery: '',
  });
  assert.equal(mumbaiOnly.length, 1);
  assert.equal(mumbaiOnly[0].id, 'vac-mum-fin');

  const southJobSharingOnly = filterVacancies(SEED_VACANCIES, {
    policyFilter: 'job_sharing_permitted',
    locationFilter: 'region:South India',
    searchQuery: 'Kochi',
  });
  assert.equal(southJobSharingOnly.length, 1);
  assert.equal(southJobSharingOnly[0].id, 'vac-kochi-cs');

  const emptyCentral = filterVacancies(SEED_VACANCIES, {
    policyFilter: 'all',
    locationFilter: 'region:Central India',
    searchQuery: '',
  });
  assert.equal(emptyCentral.length, 0);
});
