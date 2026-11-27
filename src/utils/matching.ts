import {
  CandidateProfile,
  DayOfWeek,
  PartnerMatchResult,
  WORK_WEEK_DAYS,
  Vacancy,
  VacancySplitPolicy,
} from '../types/jobmate';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function computePartnerCompatibility(
  seekerA: CandidateProfile,
  seekerB: CandidateProfile
): PartnerMatchResult {
  const daysA = new Set<DayOfWeek>(seekerA.preferredDays);
  const daysB = new Set<DayOfWeek>(seekerB.preferredDays);

  const coveredDays: DayOfWeek[] = [];
  const gapDays: DayOfWeek[] = [];
  const overlapDays: DayOfWeek[] = [];

  for (const day of WORK_WEEK_DAYS) {
    const inA = daysA.has(day);
    const inB = daysB.has(day);
    if (inA || inB) {
      coveredDays.push(day);
    } else {
      gapDays.push(day);
    }
    if (inA && inB) {
      overlapDays.push(day);
    }
  }

  // Schedule complementarity (45% weight): full 6-day coverage with 0 overlaps = 100
  const coverageRatio = coveredDays.length / WORK_WEEK_DAYS.length;
  const overlapPenalty = overlapDays.length * 15;
  const scheduleScore = Math.max(
    0,
    Math.min(100, Math.round(coverageRatio * 100 - overlapPenalty))
  );

  // Skill alignment (25% weight): Jaccard + shared count boost
  const skillsA = new Set(seekerA.skills.map(normalizeSkill).filter(Boolean));
  const skillsB = new Set(seekerB.skills.map(normalizeSkill).filter(Boolean));
  let sharedSkillsCount = 0;
  for (const skill of skillsA) {
    if (skillsB.has(skill)) {
      sharedSkillsCount += 1;
    }
  }
  const unionSize = new Set([...skillsA, ...skillsB]).size;
  const skillScore =
    unionSize === 0
      ? 50
      : Math.min(100, Math.round((sharedSkillsCount / Math.min(skillsA.size, skillsB.size || 1)) * 80 + 20 * (sharedSkillsCount > 0 ? 1 : 0)));

  // Location & work preference alignment (15% weight)
  let locationScore = 40;
  if (seekerA.city === seekerB.city) {
    locationScore = 100;
  } else if (
    seekerA.workPreference === 'Remote' &&
    seekerB.workPreference === 'Remote'
  ) {
    locationScore = 95;
  } else if (
    seekerA.workPreference === 'Hybrid' ||
    seekerB.workPreference === 'Hybrid'
  ) {
    locationScore = 65;
  }

  // Salary split balance (15% weight): closer expected salaries / proportional to days
  const totalExpected =
    Math.max(1, seekerA.expectedMonthlySalary + seekerB.expectedMonthlySalary);
  const ratioA = seekerA.expectedMonthlySalary / totalExpected;
  const dayShareA =
    seekerA.preferredDays.length /
    Math.max(1, seekerA.preferredDays.length + seekerB.preferredDays.length);
  const fairnessDelta = Math.abs(ratioA - dayShareA);
  const salaryScore = Math.max(20, Math.round(100 - fairnessDelta * 160));

  const weightedScore = Math.round(
    scheduleScore * 0.45 +
      skillScore * 0.25 +
      locationScore * 0.15 +
      salaryScore * 0.15
  );

  const suggestedSplitA = Math.round(ratioA * 100);
  const suggestedSplitB = 100 - suggestedSplitA;

  return {
    partner: seekerB,
    score: Math.max(0, Math.min(100, weightedScore)),
    coveredDays,
    gapDays,
    overlapDays,
    breakdown: {
      schedule: scheduleScore,
      skills: skillScore,
      location: locationScore,
      salary: salaryScore,
    },
    combinedMonthlySalary:
      seekerA.expectedMonthlySalary + seekerB.expectedMonthlySalary,
    suggestedSplitA,
    suggestedSplitB,
  };
}

export interface PartnerFilterOptions {
  city?: string;
  skillQuery?: string;
  minScore?: number;
}

export function rankPartnerMatches(
  currentSeeker: CandidateProfile,
  candidates: CandidateProfile[],
  filters: PartnerFilterOptions = {}
): PartnerMatchResult[] {
  const { city = 'All', skillQuery = '', minScore = 0 } = filters;
  const normalizedQuery = skillQuery.trim().toLowerCase();

  return candidates
    .filter((candidate) => candidate.id !== currentSeeker.id)
    .filter((candidate) => (city === 'All' ? true : candidate.city === city))
    .filter((candidate) => {
      if (!normalizedQuery) return true;
      return (
        candidate.name.toLowerCase().includes(normalizedQuery) ||
        candidate.headline.toLowerCase().includes(normalizedQuery) ||
        candidate.skills.some((s) => s.toLowerCase().includes(normalizedQuery))
      );
    })
    .map((candidate) => computePartnerCompatibility(currentSeeker, candidate))
    .filter((result) => result.score >= minScore)
    .sort((a, b) => b.score - a.score);
}

export function findReplacementCandidates(
  exitingPartnerId: string,
  remainingPartner: CandidateProfile,
  daysToCover: DayOfWeek[],
  allCandidates: CandidateProfile[]
): PartnerMatchResult[] {
  const targetDays = new Set(daysToCover);

  return allCandidates
    .filter(
      (candidate) =>
        candidate.id !== exitingPartnerId && candidate.id !== remainingPartner.id
    )
    .map((candidate) => {
      const match = computePartnerCompatibility(remainingPartner, candidate);
      const coveredTargetCount = candidate.preferredDays.filter((day) =>
        targetDays.has(day)
      ).length;
      return {
        match,
        coveredTargetCount,
      };
    })
    .filter((item) => item.coveredTargetCount > 0)
    .sort((a, b) => {
      if (b.coveredTargetCount !== a.coveredTargetCount) {
        return b.coveredTargetCount - a.coveredTargetCount;
      }
      return b.match.score - a.match.score;
    })
    .map((item) => item.match);
}

export interface VacancyFormInput {
  title: string;
  company: string;
  city: string;
  workingHours: string;
  monthlySalary: string;
  skillsText: string;
  splitPolicy: VacancySplitPolicy;
  workingDays: DayOfWeek[];
  description: string;
}

export interface ValidationErrors {
  [field: string]: string;
}

export function validateVacancyInput(input: VacancyFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.title.trim()) {
    errors.title = 'Enter a job title (e.g., Customer Support Executive).';
  }
  if (!input.company.trim()) {
    errors.company = 'Enter the company or organization name.';
  }
  if (!input.workingHours.trim()) {
    errors.workingHours = 'Specify daily working hours (e.g., 9 AM–6 PM).';
  }
  const salaryNum = Number(input.monthlySalary);
  if (!input.monthlySalary.trim() || Number.isNaN(salaryNum) || salaryNum < 5000) {
    errors.monthlySalary = 'Enter a valid monthly salary (minimum ₹5,000).';
  }
  if (input.workingDays.length < 2) {
    errors.workingDays = 'Select at least 2 working days for the position.';
  }
  const skills = input.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (skills.length === 0) {
    errors.skillsText = 'List at least one required skill separated by commas.';
  }
  if (!input.description.trim() || input.description.trim().length < 12) {
    errors.description = 'Add a short role summary (at least 12 characters).';
  }
  return errors;
}

export interface ProfileFormInput {
  name: string;
  headline: string;
  expectedMonthlySalary: string;
  skillsText: string;
  preferredDays: DayOfWeek[];
  bio: string;
}

export function validateProfileInput(input: ProfileFormInput): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.name.trim()) {
    errors.name = 'Please enter your full name.';
  }
  if (!input.headline.trim()) {
    errors.headline = 'Enter your target role or professional headline.';
  }
  const salaryNum = Number(input.expectedMonthlySalary);
  if (!input.expectedMonthlySalary.trim() || Number.isNaN(salaryNum) || salaryNum < 3000) {
    errors.expectedMonthlySalary = 'Enter your expected monthly share (at least ₹3,000).';
  }
  if (input.preferredDays.length === 0) {
    errors.preferredDays = 'Select at least 1 preferred working day.';
  }
  const skills = input.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (skills.length === 0) {
    errors.skillsText = 'Add at least one skill (comma-separated).';
  }
  return errors;
}

export interface ProportionalSalarySplit {
  totalMonthlySalary: number;
  hoursA: number;
  hoursB: number;
  totalHours: number;
  percentA: number;
  percentB: number;
  shareA: number;
  shareB: number;
  effectiveHourlyRate: number;
}

/**
 * Estimates standard weekly hours for a role from its working days (8 net hours/day).
 */
export function computeRoleWeeklyHours(workingDaysCount: number): number {
  const safeDays = Math.max(1, Math.round(workingDaysCount));
  return safeDays * 8;
}

/**
 * Calculates the exact proportional monthly salary split between two partners
 * based on their agreed weekly working hours, preserving the exact rupee total.
 */
export function calculateProportionalSalarySplit(
  totalMonthlySalary: number,
  hoursA: number,
  hoursB: number
): ProportionalSalarySplit {
  const safeTotalSalary = Math.max(0, Math.round(totalMonthlySalary));
  const safeHoursA = Number.isFinite(hoursA) ? Math.max(0, hoursA) : 0;
  const safeHoursB = Number.isFinite(hoursB) ? Math.max(0, hoursB) : 0;
  const totalHours = safeHoursA + safeHoursB;

  if (totalHours <= 0) {
    const half = Math.round(safeTotalSalary / 2);
    return {
      totalMonthlySalary: safeTotalSalary,
      hoursA: 0,
      hoursB: 0,
      totalHours: 0,
      percentA: 50,
      percentB: 50,
      shareA: half,
      shareB: safeTotalSalary - half,
      effectiveHourlyRate: 0,
    };
  }

  const ratioA = safeHoursA / totalHours;
  const shareA = Math.round(safeTotalSalary * ratioA);
  const shareB = safeTotalSalary - shareA;

  const percentA = Math.round(ratioA * 1000) / 10;
  const percentB = Math.round((100 - percentA) * 10) / 10;

  // Approximate 4-week monthly hours to surface an indicative hourly equivalent
  const effectiveHourlyRate = Math.round(safeTotalSalary / (totalHours * 4));

  return {
    totalMonthlySalary: safeTotalSalary,
    hoursA: safeHoursA,
    hoursB: safeHoursB,
    totalHours,
    percentA,
    percentB,
    shareA,
    shareB,
    effectiveHourlyRate,
  };
}

export function validateSplitHours(hoursA: number, hoursB: number): string {
  if (!Number.isFinite(hoursA) || !Number.isFinite(hoursB)) {
    return 'Enter valid numeric weekly hours for both partners.';
  }
  if (hoursA < 1 || hoursB < 1) {
    return 'Each partner must work at least 1 hour per week.';
  }
  if (hoursA > 60 || hoursB > 60) {
    return 'Weekly hours per partner cannot exceed 60 hours.';
  }
  return '';
}

export function computeShiftDurationHours(startTime: string, endTime: string): number {
  const startMatch = /^(\d{2}):(\d{2})$/.exec(startTime.trim());
  const endMatch = /^(\d{2}):(\d{2})$/.exec(endTime.trim());
  if (!startMatch || !endMatch) return 0;

  const startMins = Number(startMatch[1]) * 60 + Number(startMatch[2]);
  const endMins = Number(endMatch[1]) * 60 + Number(endMatch[2]);
  if (endMins <= startMins) return 0;

  return Math.round(((endMins - startMins) / 60) * 10) / 10;
}

export function formatTime12h(time24: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time24.trim());
  if (!match) return time24;
  const hour24 = Number(match[1]);
  const mins = match[2];
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${mins} ${period}`;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateShort(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return isoDate;
  return `${day} ${SHORT_MONTHS[monthIndex]} ${year}`;
}

export function formatApplicationTimestamp(date: Date = new Date()): string {
  const day = date.getDate();
  const month = SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  const hour24 = date.getHours();
  const mins = String(date.getMinutes()).padStart(2, '0');
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${day} ${month} ${year} · ${hour12}:${mins} ${period}`;
}

export function getDefaultStartDate(referenceDate: Date = new Date()): string {
  const next = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const dayOfWeek = next.getDay(); // 0 Sun .. 6 Sat
  const daysUntilMonday = dayOfWeek === 1 ? 7 : (8 - dayOfWeek) % 7 || 7;
  next.setDate(next.getDate() + daysUntilMonday);
  const yyyy = next.getFullYear();
  const mm = String(next.getMonth() + 1).padStart(2, '0');
  const dd = String(next.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export interface VacancySalaryBenchmarkItem {
  id: string;
  shortLabel: string;
  fullTitle: string;
  company: string;
  city: string;
  monthlySalary: number;
  perPartnerEstimate: number;
  deltaFromAverage: number;
  isAboveAverage: boolean;
  splitPolicyLabel: string;
}

export interface SharedVacancySalaryBenchmark {
  items: VacancySalaryBenchmarkItem[];
  platformAverage: number;
  highestSalary: number;
  lowestSalary: number;
  activeCount: number;
}

function abbreviateRoleTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length <= 22) return trimmed;
  const words = trimmed.split(/\s+/);
  if (words.length >= 3 && words[1] === '&') {
    const combined = `${words[0]} & ${words[2]}`;
    if (combined.length <= 22) return combined;
  }
  if (words.length >= 2) {
    const twoWords = `${words[0]} ${words[1]}`;
    if (twoWords.length <= 22 && !twoWords.endsWith('&')) return twoWords;
  }
  return `${trimmed.slice(0, 19)}…`;
}

export function computeSharedVacancySalaryBenchmark(
  vacancies: Vacancy[]
): SharedVacancySalaryBenchmark {
  const activeShared = vacancies.filter(
    (v) => v.splitPolicy !== 'split_not_permitted'
  );
  if (activeShared.length === 0) {
    return {
      items: [],
      platformAverage: 0,
      highestSalary: 0,
      lowestSalary: 0,
      activeCount: 0,
    };
  }

  const total = activeShared.reduce((sum, v) => sum + v.monthlySalary, 0);
  const platformAverage = Math.round(total / activeShared.length);
  const highestSalary = Math.max(...activeShared.map((v) => v.monthlySalary));
  const lowestSalary = Math.min(...activeShared.map((v) => v.monthlySalary));

  const items: VacancySalaryBenchmarkItem[] = activeShared.map((v) => ({
    id: v.id,
    shortLabel: abbreviateRoleTitle(v.title),
    fullTitle: v.title,
    company: v.company,
    city: v.city,
    monthlySalary: v.monthlySalary,
    perPartnerEstimate: Math.round(v.monthlySalary / 2),
    deltaFromAverage: v.monthlySalary - platformAverage,
    isAboveAverage: v.monthlySalary >= platformAverage,
    splitPolicyLabel:
      v.splitPolicy === 'job_sharing_permitted' ? 'Job Sharing' : 'Open to Split',
  }));

  return {
    items,
    platformAverage,
    highestSalary,
    lowestSalary,
    activeCount: activeShared.length,
  };
}



