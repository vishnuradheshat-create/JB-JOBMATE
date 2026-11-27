import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProportionalSalarySplit,
  computePartnerCompatibility,
  computeRoleWeeklyHours,
  computeSharedVacancySalaryBenchmark,
  computeShiftDurationHours,
  findReplacementCandidates,
  formatApplicationTimestamp,
  formatDateShort,
  formatTime12h,
  getDefaultStartDate,
  rankPartnerMatches,
  validateProfileInput,
  validateSplitHours,
  validateVacancyInput,
} from './matching';
import { CandidateProfile, Vacancy } from '../types/jobmate';

const rahul: CandidateProfile = {
  id: 'rahul',
  name: 'Rahul Menon',
  headline: 'Customer Support Specialist',
  city: 'Kochi',
  workPreference: 'On-site',
  skills: ['Customer Support', 'CRM', 'Malayalam & English'],
  experienceYears: 1,
  expectedMonthlySalary: 12000,
  preferredDays: ['Mon', 'Tue', 'Wed'],
  preferredHours: '9 AM–6 PM',
  bio: 'Focused on empathetic customer resolution.',
  trustStatus: 'Identity & Experience Verified',
  backgroundSummary: '1 yr support desk at Kochi e-commerce hub',
};

const arjun: CandidateProfile = {
  id: 'arjun',
  name: 'Arjun Nair',
  headline: 'Senior Customer Support Executive',
  city: 'Kochi',
  workPreference: 'On-site',
  skills: ['Customer Support', 'Ticket Triage', 'Malayalam & English'],
  experienceYears: 2,
  expectedMonthlySalary: 12000,
  preferredDays: ['Thu', 'Fri', 'Sat'],
  preferredHours: '9 AM–6 PM',
  bio: 'Experienced in SLA escalations and client calls.',
  trustStatus: 'Identity & Experience Verified',
  backgroundSummary: '2 yrs customer operations in Ernakulam',
};

const overlappingCandidate: CandidateProfile = {
  id: 'overlap',
  name: 'Sameer K',
  headline: 'Support Associate',
  city: 'Chennai',
  workPreference: 'On-site',
  skills: ['Customer Support'],
  experienceYears: 1,
  expectedMonthlySalary: 14000,
  preferredDays: ['Mon', 'Tue', 'Wed'],
  preferredHours: '9 AM–6 PM',
  bio: 'Available first half of week.',
  trustStatus: 'ID Verified',
  backgroundSummary: '1 yr retail desk',
};

test('Mon-Wed and Thu-Sat partners achieve full 6-day coverage with 0 overlaps', () => {
  const result = computePartnerCompatibility(rahul, arjun);
  assert.equal(result.coveredDays.length, 6);
  assert.equal(result.gapDays.length, 0);
  assert.equal(result.overlapDays.length, 0);
  assert.equal(result.breakdown.schedule, 100);
  assert.equal(result.combinedMonthlySalary, 24000);
  assert.equal(result.suggestedSplitA, 50);
  assert.equal(result.suggestedSplitB, 50);
  assert.ok(result.score >= 85, `Expected high compatibility score, got ${result.score}`);
});

test('overlapping Mon-Wed partner scores significantly lower than complementary Thu-Sat partner', () => {
  const ranked = rankPartnerMatches(rahul, [overlappingCandidate, arjun]);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].partner.id, 'arjun');
  assert.ok(ranked[0].score > ranked[1].score);
  assert.equal(ranked[1].overlapDays.length, 3);
});

test('findReplacementCandidates prioritizes candidates covering the exiting partner days', () => {
  const replacements = findReplacementCandidates(
    'arjun',
    rahul,
    ['Thu', 'Fri', 'Sat'],
    [rahul, arjun, overlappingCandidate]
  );
  assert.equal(replacements.length, 0);

  const thursdayCover: CandidateProfile = {
    ...overlappingCandidate,
    id: 'ananya',
    name: 'Ananya Varma',
    city: 'Kochi',
    preferredDays: ['Thu', 'Fri', 'Sat'],
  };
  const found = findReplacementCandidates(
    'arjun',
    rahul,
    ['Thu', 'Fri', 'Sat'],
    [rahul, arjun, overlappingCandidate, thursdayCover]
  );
  assert.equal(found.length, 1);
  assert.equal(found[0].partner.id, 'ananya');
});

test('validateVacancyInput rejects missing required fields without silent fallback', () => {
  const errors = validateVacancyInput({
    title: '',
    company: '',
    city: 'Kochi',
    workingHours: '',
    monthlySalary: '1000',
    skillsText: '',
    splitPolicy: 'job_sharing_permitted',
    workingDays: ['Mon'],
    description: 'short',
  });
  assert.ok(errors.title);
  assert.ok(errors.company);
  assert.ok(errors.workingHours);
  assert.ok(errors.monthlySalary);
  assert.ok(errors.workingDays);
  assert.ok(errors.skillsText);
  assert.ok(errors.description);
});

test('validateProfileInput catches empty name and missing working days', () => {
  const errors = validateProfileInput({
    name: '',
    headline: 'Analyst',
    expectedMonthlySalary: '12000',
    skillsText: 'Support',
    preferredDays: [],
    bio: 'Ready to share a role',
  });
  assert.ok(errors.name);
  assert.ok(errors.preferredDays);
});

test('calculateProportionalSalarySplit computes exact 50/50 and unequal hours splits', () => {
  const even = calculateProportionalSalarySplit(24000, 24, 24);
  assert.equal(even.percentA, 50);
  assert.equal(even.percentB, 50);
  assert.equal(even.shareA, 12000);
  assert.equal(even.shareB, 12000);
  assert.equal(even.totalHours, 48);
  assert.equal(even.effectiveHourlyRate, 125);

  const weighted = calculateProportionalSalarySplit(24000, 30, 10);
  assert.equal(weighted.percentA, 75);
  assert.equal(weighted.percentB, 25);
  assert.equal(weighted.shareA, 18000);
  assert.equal(weighted.shareB, 6000);

  const higherPay = calculateProportionalSalarySplit(36000, 30, 10);
  assert.equal(higherPay.shareA, 27000);
  assert.equal(higherPay.shareB, 9000);
});

test('calculateProportionalSalarySplit preserves total monthly salary on odd splits', () => {
  const odd = calculateProportionalSalarySplit(25001, 17, 31);
  assert.equal(odd.shareA + odd.shareB, 25001);
  assert.equal(Math.round((odd.percentA + odd.percentB) * 10) / 10, 100);
  assert.equal(computeRoleWeeklyHours(6), 48);
  assert.equal(computeRoleWeeklyHours(5), 40);
});

test('validateSplitHours rejects zero or out-of-range hours', () => {
  assert.ok(validateSplitHours(0, 24));
  assert.ok(validateSplitHours(24, 0));
  assert.ok(validateSplitHours(65, 24));
  assert.equal(validateSplitHours(24, 24), '');
});

test('computeShiftDurationHours and date/time formatters behave deterministically', () => {
  assert.equal(computeShiftDurationHours('09:00', '17:00'), 8);
  assert.equal(computeShiftDurationHours('09:00', '13:30'), 4.5);
  assert.equal(computeShiftDurationHours('17:00', '09:00'), 0);
  assert.equal(formatTime12h('17:45'), '5:45 PM');
  assert.equal(formatTime12h('09:00'), '9:00 AM');
  assert.equal(formatDateShort('2026-12-01'), '1 Dec 2026');
  assert.equal(
    formatApplicationTimestamp(new Date(2026, 10, 27, 16, 45)),
    '27 Nov 2026 · 4:45 PM'
  );
  // Friday 2026-11-27 -> next Monday 2026-11-30
  assert.equal(getDefaultStartDate(new Date(2026, 10, 27)), '2026-11-30');
});

test('computeSharedVacancySalaryBenchmark excludes non-splittable roles and computes platform average', () => {
  const sampleVacancies: Vacancy[] = [
    {
      id: 'v1',
      title: 'Customer Support Executive',
      company: 'Malabari Commerce',
      city: 'Kochi',
      workPreference: 'On-site',
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      workingHours: '9 AM–6 PM',
      monthlySalary: 24000,
      requiredSkills: ['Support'],
      splitPolicy: 'job_sharing_permitted',
      description: 'Shared support desk',
      postedAt: '2 days ago',
    },
    {
      id: 'v2',
      title: 'Product Support Specialist',
      company: 'NammaCloud',
      city: 'Bengaluru',
      workPreference: 'Hybrid',
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      workingHours: '10 AM–7 PM',
      monthlySalary: 36000,
      requiredSkills: ['Zendesk'],
      splitPolicy: 'open_to_splitting',
      description: 'Open to split',
      postedAt: '3 days ago',
    },
    {
      id: 'v3',
      title: 'Branch Operations Lead',
      company: 'Travancore Logistics',
      city: 'Thiruvananthapuram',
      workPreference: 'On-site',
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      workingHours: '8 AM–5 PM',
      monthlySalary: 90000,
      requiredSkills: ['Compliance'],
      splitPolicy: 'split_not_permitted',
      description: 'Not splittable',
      postedAt: '1 week ago',
    },
  ];

  const benchmark = computeSharedVacancySalaryBenchmark(sampleVacancies);
  assert.equal(benchmark.activeCount, 2);
  assert.equal(benchmark.platformAverage, 30000);
  assert.equal(benchmark.lowestSalary, 24000);
  assert.equal(benchmark.highestSalary, 36000);
  assert.equal(benchmark.items[0].isAboveAverage, false);
  assert.equal(benchmark.items[0].deltaFromAverage, -6000);
  assert.equal(benchmark.items[1].isAboveAverage, true);
  assert.equal(benchmark.items[1].perPartnerEstimate, 18000);

  const emptyBenchmark = computeSharedVacancySalaryBenchmark([sampleVacancies[2]]);
  assert.equal(emptyBenchmark.activeCount, 0);
  assert.equal(emptyBenchmark.platformAverage, 0);
});



