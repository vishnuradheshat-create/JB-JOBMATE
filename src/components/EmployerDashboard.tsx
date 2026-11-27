import { Briefcase, CheckCircle2, Plus } from 'lucide-react';
import { useState } from 'react';
import {
  ALL_INDIA_CITIES,
  ApplicationStatus,
  CandidateProfile,
  CityName,
  DayOfWeek,
  JointApplication,
  Vacancy,
  VacancySplitPolicy,
  WORK_WEEK_DAYS,
  WorkPreference,
} from '../types/jobmate';
import {
  ValidationErrors,
  formatINR,
  validateVacancyInput,
} from '../utils/matching';
import { Avatar } from './Avatar';
import { SalaryDistributionChart } from './SalaryDistributionChart';

interface EmployerDashboardProps {
  vacancies: Vacancy[];
  applications: JointApplication[];
  candidates?: CandidateProfile[];
  onPublishVacancy: (vacancy: Vacancy) => void;
  onUpdateApplicationStatus: (appId: string, status: ApplicationStatus) => void;
}

const CITIES = ALL_INDIA_CITIES;

export function EmployerDashboard({
  vacancies,
  applications,
  candidates = [],
  onPublishVacancy,
  onUpdateApplicationStatus,
}: EmployerDashboardProps) {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [city, setCity] = useState<CityName>('Kochi');
  const [workPreference, setWorkPreference] = useState<WorkPreference>('On-site');
  const [workingHours, setWorkingHours] = useState('9 AM–6 PM');
  const [monthlySalary, setMonthlySalary] = useState('24000');
  const [skillsText, setSkillsText] = useState('Customer Support, CRM Ticketing');
  const [splitPolicy, setSplitPolicy] =
    useState<VacancySplitPolicy>('job_sharing_permitted');
  const [workingDays, setWorkingDays] = useState<DayOfWeek[]>([...WORK_WEEK_DAYS]);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [publishedBanner, setPublishedBanner] = useState<string>('');

  const toggleDay = (day: DayOfWeek) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateVacancyInput({
      title,
      company,
      city,
      workingHours,
      monthlySalary,
      skillsText,
      splitPolicy,
      workingDays,
      description,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    const newVacancy: Vacancy = {
      id: `vac-${Date.now()}`,
      title: title.trim(),
      company: company.trim(),
      city,
      workPreference,
      workingDays: [...workingDays],
      workingHours: workingHours.trim(),
      monthlySalary: Number(monthlySalary),
      requiredSkills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      splitPolicy,
      description: description.trim(),
      postedAt: 'Just now',
    };

    onPublishVacancy(newVacancy);
    setPublishedBanner(`${newVacancy.title} at ${newVacancy.company}`);
    setTitle('');
    setCompany('');
    setDescription('');
    setErrors({});
  };

  const handleClearDraft = () => {
    setTitle('');
    setCompany('');
    setCity('Kochi');
    setWorkPreference('On-site');
    setWorkingHours('9 AM–6 PM');
    setMonthlySalary('24000');
    setSkillsText('Customer Support, CRM Ticketing');
    setSplitPolicy('job_sharing_permitted');
    setWorkingDays([...WORK_WEEK_DAYS]);
    setDescription('');
    setErrors({});
    setPublishedBanner('');
  };

  return (
    <div className="space-y-8">
      {/* Header Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Employer Hub
          </h1>
          <p className="text-sm text-slate-600">
            Post a job-sharing role, compare salaries, and review two-person team applications.
          </p>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-600">
          <div>
            <span className="font-mono tabular-nums text-lg font-bold text-indigo-700 block">
              {vacancies.filter((v) => v.splitPolicy !== 'split_not_permitted').length}
            </span>
            <span>Shared Jobs</span>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div>
            <span className="font-mono tabular-nums text-lg font-bold text-orange-600 block">
              {applications.length}
            </span>
            <span>Team Applications</span>
          </div>
        </div>
      </section>

      {/* Active Job-Sharing Salary Distribution Benchmark */}
      <SalaryDistributionChart
        vacancies={vacancies}
        draftSalary={monthlySalary.trim() ? Number(monthlySalary) : null}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Review Joint Applications */}
        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Team Applications
          </h2>

          {applications.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <Briefcase className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                No joint applications received yet
              </p>
              <p className="text-xs text-slate-600">
                When two matched candidates apply together, their combined profile and day split appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map((app) => (
                <article
                  key={app.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {app.company} · Submitted {app.submittedAt}
                        {app.proposedStartDate ? ` · Start ${app.proposedStartDate}` : ''}
                        {app.handoverTime ? ` · Handover ${app.handoverTime}` : ''}
                      </p>
                      <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                        {app.vacancyTitle}
                      </h3>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-xs font-semibold text-teal-700 block">
                        Status: {app.status}
                      </span>
                      <span className="font-mono tabular-nums text-xs text-slate-500">
                        {app.compatibilityScore}% Pair Match
                      </span>
                    </div>
                  </div>

                  {/* Two Candidates Breakdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-3 border-y border-slate-200 text-xs">
                    <div className="flex items-start gap-2.5">
                      <Avatar
                        name={app.partnerAName}
                        src={candidates.find((c) => c.id === app.partnerAId)?.avatarUrl}
                        size="sm"
                      />
                      <div>
                        <p className="font-semibold text-slate-900">{app.partnerAName}</p>
                        <p className="text-slate-600 mt-0.5">
                          Days: {app.partnerADays.join(', ')}
                          {app.partnerAHoursPerWeek ? ` · ${app.partnerAHoursPerWeek} hrs/wk` : ''}
                          {app.partnerAShiftTime ? ` (${app.partnerAShiftTime})` : ''}
                        </p>
                        <p className="font-mono tabular-nums text-teal-700 font-semibold mt-0.5">
                          {formatINR(app.partnerASalaryShare)}/mo
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Avatar
                        name={app.partnerBName}
                        src={candidates.find((c) => c.id === app.partnerBId)?.avatarUrl}
                        size="sm"
                      />
                      <div>
                        <p className="font-semibold text-slate-900">{app.partnerBName}</p>
                        <p className="text-slate-600 mt-0.5">
                          Days: {app.partnerBDays.join(', ')}
                          {app.partnerBHoursPerWeek ? ` · ${app.partnerBHoursPerWeek} hrs/wk` : ''}
                          {app.partnerBShiftTime ? ` (${app.partnerBShiftTime})` : ''}
                        </p>
                        <p className="font-mono tabular-nums text-teal-700 font-semibold mt-0.5">
                          {formatINR(app.partnerBSalaryShare)}/mo
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {app.jointPitch}
                  </p>

                  {/* Employer Decision Actions */}
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateApplicationStatus(app.id, 'Shortlisted')}
                      className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg"
                    >
                      Shortlist Pair
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateApplicationStatus(app.id, 'Interview Scheduled')}
                      className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg"
                    >
                      Schedule Joint Interview
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateApplicationStatus(app.id, 'Approved & Hired')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                    >
                      Approve &amp; Hire Pair
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateApplicationStatus(app.id, 'Declined')}
                      className="px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg ml-auto"
                    >
                      Decline
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right: Post a Job-Sharing Vacancy */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5 self-start">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-teal-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Post a Shared Vacancy
            </h2>
          </div>

          {publishedBanner && (
            <div
              role="status"
              className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
              <span>Published &ldquo;{publishedBanner}&rdquo; to Vacancies.</span>
            </div>
          )}

          <form onSubmit={handlePublish} className="space-y-4" noValidate>
            <div className="space-y-1">
              <label htmlFor="emp-title" className="block text-xs font-semibold text-slate-700">
                Position Title
              </label>
              <input
                id="emp-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Front Desk Coordinator"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
              {errors.title && <p className="text-xs text-rose-700">{errors.title}</p>}
            </div>

            <div className="space-y-1">
              <label htmlFor="emp-company" className="block text-xs font-semibold text-slate-700">
                Company Name
              </label>
              <input
                id="emp-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., Cochin Spice Exports"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
              {errors.company && <p className="text-xs text-rose-700">{errors.company}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="emp-city" className="block text-xs font-semibold text-slate-700">
                  City
                </label>
                <select
                  id="emp-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value as CityName)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="emp-mode" className="block text-xs font-semibold text-slate-700">
                  Work Mode
                </label>
                <select
                  id="emp-mode"
                  value={workPreference}
                  onChange={(e) => setWorkPreference(e.target.value as WorkPreference)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="emp-salary" className="block text-xs font-semibold text-slate-700">
                  Full Role Salary (₹/mo)
                </label>
                <input
                  id="emp-salary"
                  type="number"
                  value={monthlySalary}
                  onChange={(e) => setMonthlySalary(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
                {errors.monthlySalary && (
                  <p className="text-xs text-rose-700">{errors.monthlySalary}</p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="emp-hours" className="block text-xs font-semibold text-slate-700">
                  Working Hours
                </label>
                <input
                  id="emp-hours"
                  type="text"
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
                {errors.workingHours && (
                  <p className="text-xs text-rose-700">{errors.workingHours}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-700">
                Required Working Days
              </span>
              <div className="grid grid-cols-6 gap-1">
                {WORK_WEEK_DAYS.map((day) => {
                  const active = workingDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDay(day)}
                      className={`py-1.5 text-xs font-semibold rounded border ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              {errors.workingDays && (
                <p className="text-xs text-rose-700">{errors.workingDays}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="emp-policy" className="block text-xs font-semibold text-slate-700">
                Job-Sharing Policy
              </label>
              <select
                id="emp-policy"
                value={splitPolicy}
                onChange={(e) => setSplitPolicy(e.target.value as VacancySplitPolicy)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
              >
                <option value="job_sharing_permitted">Job Sharing Permitted (Seek a Pair)</option>
                <option value="open_to_splitting">Open to Considering Two Candidates</option>
                <option value="split_not_permitted">Standard Full-Time (Split Not Permitted)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="emp-skills" className="block text-xs font-semibold text-slate-700">
                Required Skills (comma-separated)
              </label>
              <input
                id="emp-skills"
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
              {errors.skillsText && (
                <p className="text-xs text-rose-700">{errors.skillsText}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="emp-desc" className="block text-xs font-semibold text-slate-700">
                Responsibilities &amp; Handover Expectations
              </label>
              <textarea
                id="emp-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe role scope and how two partners will split duties..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
              {errors.description && (
                <p className="text-xs text-rose-700">{errors.description}</p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleClearDraft}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 rounded-lg transition-colors"
              >
                Publish Vacancy
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
