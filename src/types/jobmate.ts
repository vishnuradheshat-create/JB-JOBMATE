export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export const WORK_WEEK_DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type CityName =
  | 'Mumbai'
  | 'Delhi NCR'
  | 'Bengaluru'
  | 'Hyderabad'
  | 'Chennai'
  | 'Pune'
  | 'Kolkata'
  | 'Ahmedabad'
  | 'Jaipur'
  | 'Kochi'
  | 'Chandigarh'
  | 'Lucknow'
  | 'Indore'
  | 'Bhopal'
  | 'Guwahati'
  | 'Thiruvananthapuram'
  | 'Coimbatore';

export const ALL_INDIA_CITIES: CityName[] = [
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Kochi',
  'Chandigarh',
  'Lucknow',
  'Indore',
  'Bhopal',
  'Guwahati',
  'Thiruvananthapuram',
  'Coimbatore',
];

export type WorkPreference = 'On-site' | 'Hybrid' | 'Remote';

export type TrustVerificationLevel =
  | 'Identity & Experience Verified'
  | 'ID Verified'
  | 'Pending Verification';

export interface CandidateProfile {
  id: string;
  name: string;
  headline: string;
  city: CityName;
  workPreference: WorkPreference;
  skills: string[];
  experienceYears: number;
  expectedMonthlySalary: number; // INR
  preferredDays: DayOfWeek[];
  preferredHours: string;
  bio: string;
  avatarUrl?: string;
  trustStatus: TrustVerificationLevel;
  backgroundSummary: string;
}

export interface CompatibilityBreakdown {
  schedule: number; // 0-100
  skills: number;   // 0-100
  location: number; // 0-100
  salary: number;   // 0-100
}

export interface PartnerMatchResult {
  partner: CandidateProfile;
  score: number;
  coveredDays: DayOfWeek[];
  gapDays: DayOfWeek[];
  overlapDays: DayOfWeek[];
  breakdown: CompatibilityBreakdown;
  combinedMonthlySalary: number;
  suggestedSplitA: number;
  suggestedSplitB: number;
}

export type VacancySplitPolicy =
  | 'job_sharing_permitted'
  | 'open_to_splitting'
  | 'split_not_permitted';

export interface Vacancy {
  id: string;
  title: string;
  company: string;
  city: CityName;
  workPreference: WorkPreference;
  workingDays: DayOfWeek[];
  workingHours: string;
  monthlySalary: number; // Full position monthly salary in INR
  requiredSkills: string[];
  splitPolicy: VacancySplitPolicy;
  description: string;
  postedAt: string;
}

export type ApplicationStatus =
  | 'Submitted'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Approved & Hired'
  | 'Declined'
  | 'Cancelled';

export interface JointApplication {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  company: string;
  partnerAId: string;
  partnerAName: string;
  partnerADays: DayOfWeek[];
  partnerAHoursPerWeek?: number;
  partnerAShiftTime?: string;
  partnerASalaryShare: number;
  partnerBId: string;
  partnerBName: string;
  partnerBDays: DayOfWeek[];
  partnerBHoursPerWeek?: number;
  partnerBShiftTime?: string;
  partnerBSalaryShare: number;
  proposedStartDate?: string;
  handoverTime?: string;
  compatibilityScore: number;
  jointPitch: string;
  status: ApplicationStatus;
  submittedAt: string;
}

export interface ChatMessage {
  id: string;
  pairKey: string;
  senderId: string;
  senderName: string;
  text: string;
  sentAt: string;
}

export interface CalendarShift {
  day: DayOfWeek;
  assignedCandidateId: string;
  assignedCandidateName: string;
  hours: string;
  handoverNote: string;
  reminderEnabled?: boolean;
  reminderLeadMinutes?: number;
}

export type WorkspaceTab =
  | 'overview'
  | 'partners'
  | 'vacancies'
  | 'joint-resume'
  | 'calendar-chat'
  | 'employer';

export type ActiveUserMode = 'seeker' | 'employer';
