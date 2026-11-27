import { CheckCircle2, Printer, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  CandidateProfile,
  JointApplication,
  Vacancy,
  WORK_WEEK_DAYS,
} from '../types/jobmate';
import {
  calculateProportionalSalarySplit,
  computePartnerCompatibility,
  computeRoleWeeklyHours,
  computeShiftDurationHours,
  formatApplicationTimestamp,
  formatDateShort,
  formatINR,
  formatTime12h,
  getDefaultStartDate,
  validateSplitHours,
} from '../utils/matching';
import { Avatar } from './Avatar';
import { JobmateLogo } from './JobmateLogo';
import { SalarySplitCalculator } from './SalarySplitCalculator';

interface JointApplicationBuilderProps {
  currentSeeker: CandidateProfile;
  partner: CandidateProfile | null;
  vacancies: Vacancy[];
  selectedVacancyId: string | null;
  applications: JointApplication[];
  onSelectVacancyId: (id: string) => void;
  onChoosePartner: () => void;
  onSubmitApplication: (app: JointApplication) => void;
  onCancelApplication?: (appId: string) => void;
  onCancel?: () => void;
  triggerCelebration: () => void;
}

export function JointApplicationBuilder({
  currentSeeker,
  partner,
  vacancies,
  selectedVacancyId,
  applications,
  onSelectVacancyId,
  onChoosePartner,
  onSubmitApplication,
  onCancelApplication,
  onCancel,
  triggerCelebration,
}: JointApplicationBuilderProps) {
  const splittableVacancies = vacancies.filter(
    (v) => v.splitPolicy !== 'split_not_permitted'
  );

  const activeVacancy =
    splittableVacancies.find((v) => v.id === selectedVacancyId) ??
    splittableVacancies[0] ??
    null;

  const [hoursA, setHoursA] = useState<number>(
    Math.max(4, currentSeeker.preferredDays.length * 8)
  );
  const [hoursB, setHoursB] = useState<number>(
    Math.max(4, (partner?.preferredDays.length ?? 3) * 8)
  );
  const [shiftStartA, setShiftStartA] = useState<string>('09:00');
  const [shiftEndA, setShiftEndA] = useState<string>('17:00');
  const [shiftStartB, setShiftStartB] = useState<string>('09:00');
  const [shiftEndB, setShiftEndB] = useState<string>('17:00');
  const [proposedStartDate, setProposedStartDate] = useState<string>(() =>
    getDefaultStartDate()
  );
  const [handoverTime, setHandoverTime] = useState<string>('17:45');
  const [currentDateTime, setCurrentDateTime] = useState<string>(() =>
    formatApplicationTimestamp(new Date())
  );

  const [hoursError, setHoursError] = useState<string>('');
  const [scheduleError, setScheduleError] = useState<string>('');
  const [jointPitch, setJointPitch] = useState<string>('');
  const [pitchError, setPitchError] = useState<string>('');
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentDateTime(formatApplicationTimestamp(new Date()));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (partner) {
      setHoursA(Math.max(4, currentSeeker.preferredDays.length * 8));
      setHoursB(Math.max(4, partner.preferredDays.length * 8));
      setShiftStartA('09:00');
      setShiftEndA('17:00');
      setShiftStartB('09:00');
      setShiftEndB('17:00');
      setHoursError('');
      setScheduleError('');
    }
  }, [partner?.id]);

  useEffect(() => {
    if (partner && activeVacancy) {
      const match = computePartnerCompatibility(currentSeeker, partner);
      setJointPitch(
        `We are applying as a verified job-sharing pair for ${activeVacancy.title} at ${activeVacancy.company}. ${currentSeeker.name} (${currentSeeker.preferredDays.join(', ')}) and ${partner.name} (${partner.preferredDays.join(', ')}) provide full ${match.coveredDays.length}-day coverage with a structured mid-week handover protocol.`
      );
    }
  }, [partner?.id, activeVacancy?.id]);

  if (!partner) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Joint Resume &amp; Application Builder
        </h1>
        <p className="text-sm text-slate-600 max-w-lg mx-auto">
          Select a compatible job partner first so JOBMATE can combine both profiles, verify 6-day coverage, and build your joint application packet.
        </p>
        <button
          type="button"
          onClick={onChoosePartner}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
        >
          Find a Job Partner
        </button>
      </div>
    );
  }

  const match = computePartnerCompatibility(currentSeeker, partner);
  const totalSalary = activeVacancy?.monthlySalary ?? match.combinedMonthlySalary;
  const roleStandardWeeklyHours = activeVacancy
    ? computeRoleWeeklyHours(activeVacancy.workingDays.length)
    : 48;
  const split = calculateProportionalSalarySplit(totalSalary, hoursA, hoursB);

  const handleUpdateHoursA = (next: number) => {
    setHoursA(next);
    setHoursError(validateSplitHours(next, hoursB));
  };

  const handleUpdateHoursB = (next: number) => {
    setHoursB(next);
    setHoursError(validateSplitHours(hoursA, next));
  };

  const handleChangeShiftA = (start: string, end: string) => {
    setShiftStartA(start);
    setShiftEndA(end);
    const dailyHrs = computeShiftDurationHours(start, end);
    if (dailyHrs <= 0) {
      setScheduleError(`${currentSeeker.name.split(' ')[0]}'s shift end time must be after start time.`);
      return;
    }
    setScheduleError('');
    const nextHours = Math.max(1, Math.min(60, Math.round(dailyHrs * currentSeeker.preferredDays.length)));
    setHoursA(nextHours);
    setHoursError(validateSplitHours(nextHours, hoursB));
  };

  const handleChangeShiftB = (start: string, end: string) => {
    setShiftStartB(start);
    setShiftEndB(end);
    const dailyHrs = computeShiftDurationHours(start, end);
    if (dailyHrs <= 0) {
      setScheduleError(`${partner.name.split(' ')[0]}'s shift end time must be after start time.`);
      return;
    }
    setScheduleError('');
    const nextHours = Math.max(1, Math.min(60, Math.round(dailyHrs * partner.preferredDays.length)));
    setHoursB(nextHours);
    setHoursError(validateSplitHours(hoursA, nextHours));
  };

  const handleApplyPreset = (nextA: number, nextB: number) => {
    setHoursA(nextA);
    setHoursB(nextB);
    setScheduleError('');
    setHoursError(validateSplitHours(nextA, nextB));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVacancy) return;
    if (!proposedStartDate.trim() || !handoverTime.trim()) {
      setScheduleError('Choose a proposed start date and handover sync time.');
      return;
    }
    if (
      computeShiftDurationHours(shiftStartA, shiftEndA) <= 0 ||
      computeShiftDurationHours(shiftStartB, shiftEndB) <= 0
    ) {
      setScheduleError('Ensure both partner shift end times are later than their start times.');
      return;
    }
    setScheduleError('');

    const hErr = validateSplitHours(hoursA, hoursB);
    if (hErr) {
      setHoursError(hErr);
      return;
    }
    setHoursError('');

    if (jointPitch.trim().length < 20) {
      setPitchError('Please include a handover & joint pitch note of at least 20 characters.');
      return;
    }
    setPitchError('');

    const shiftWindowA = `${formatTime12h(shiftStartA)}–${formatTime12h(shiftEndA)}`;
    const shiftWindowB = `${formatTime12h(shiftStartB)}–${formatTime12h(shiftEndB)}`;

    const newApp: JointApplication = {
      id: `app-${Date.now()}`,
      vacancyId: activeVacancy.id,
      vacancyTitle: activeVacancy.title,
      company: activeVacancy.company,
      partnerAId: currentSeeker.id,
      partnerAName: currentSeeker.name,
      partnerADays: [...currentSeeker.preferredDays],
      partnerAHoursPerWeek: hoursA,
      partnerAShiftTime: shiftWindowA,
      partnerASalaryShare: split.shareA,
      partnerBId: partner.id,
      partnerBName: partner.name,
      partnerBDays: [...partner.preferredDays],
      partnerBHoursPerWeek: hoursB,
      partnerBShiftTime: shiftWindowB,
      partnerBSalaryShare: split.shareB,
      proposedStartDate,
      handoverTime,
      compatibilityScore: match.score,
      jointPitch: jointPitch.trim(),
      status: 'Submitted',
      submittedAt: formatApplicationTimestamp(new Date()),
    };
    onSubmitApplication(newApp);
    setJustSubmittedId(newApp.id);
    triggerCelebration();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Step 3: Apply Together
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review both profiles, set your hours and pay split, and submit one team application.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span
            data-testid="dossier-datetime"
            className="text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap"
          >
            Prepared {currentDateTime}
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Summary</span>
          </button>
        </div>
      </section>

      {justSubmittedId && (
        <motion.div
          key={justSubmittedId}
          role="status"
          initial={{ opacity: 0, scale: 0.92, y: -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 text-sm text-emerald-950"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Joint application submitted to <strong>{activeVacancy?.company}</strong>! Employers can now review your agreed hours, start date, and salary split in the Employer Dashboard.
          </span>
        </motion.div>
      )}

      {/* Dual Candidate Combined Dossier */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white border border-indigo-100 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
              <JobmateLogo size={24} />
              <span>Your Joint Team Profile</span>
            </div>
            <span className="font-mono tabular-nums text-xs font-bold text-emerald-600">
              {match.score}% Match · {match.coveredDays.length}/6 Days Covered
            </span>
          </div>

          {/* Side-by-side Partner Profiles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-0 md:divide-x md:divide-slate-200">
            {[
              {
                label: 'You (Partner 1)',
                profile: currentSeeker,
                share: split.shareA,
                pct: split.percentA,
                hrs: hoursA,
                shiftLabel: `${formatTime12h(shiftStartA)}–${formatTime12h(shiftEndA)}`,
                padClass: 'md:pr-6',
                accentText: 'text-emerald-600',
              },
              {
                label: 'Your Partner (Partner 2)',
                profile: partner,
                share: split.shareB,
                pct: split.percentB,
                hrs: hoursB,
                shiftLabel: `${formatTime12h(shiftStartB)}–${formatTime12h(shiftEndB)}`,
                padClass: 'pt-6 border-t border-slate-200 md:pt-0 md:border-t-0 md:pl-6',
                accentText: 'text-indigo-600',
              },
            ].map((item) => (
              <div
                key={item.profile.id}
                className={`${item.padClass} space-y-3`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={item.profile.name} src={item.profile.avatarUrl} size="sm" />
                    <div>
                      <p className="text-xs text-slate-500">{item.label}</p>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        {item.profile.name}
                      </h2>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`font-mono tabular-nums text-sm font-bold block ${item.accentText}`}>
                      {formatINR(item.share)}/mo
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {item.pct}% · {item.hrs} hrs/wk
                    </span>
                  </div>
                </div>

                <p className="text-xs font-medium text-slate-800">{item.profile.headline}</p>
                <p className="text-xs text-slate-600">{item.profile.backgroundSummary}</p>

                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-200">
                  <p>
                    <strong className="text-slate-800">Days &amp; Time:</strong>{' '}
                    {item.profile.preferredDays.join(', ')} ({item.shiftLabel})
                  </p>
                  <p>
                    <strong className="text-slate-800">Skills:</strong>{' '}
                    {item.profile.skills.join(' · ')}
                  </p>
                  <p className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{item.profile.trustStatus}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Schedule Continuity Matrix */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-700">
              Combined Weekly Desk Coverage
            </h3>
            <div className="grid grid-cols-6 gap-1.5 text-center text-xs">
              {WORK_WEEK_DAYS.map((day) => {
                const aCovers = currentSeeker.preferredDays.includes(day);
                const bCovers = partner.preferredDays.includes(day);
                const owner =
                  aCovers && bCovers
                    ? 'Shared'
                    : aCovers
                      ? currentSeeker.name.split(' ')[0]
                      : bCovers
                        ? partner.name.split(' ')[0]
                        : 'Uncovered';
                const cls =
                  aCovers || bCovers
                    ? aCovers
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-rose-50 text-rose-800 border-rose-200';
                return (
                  <div key={day} className={`py-2 px-1 rounded border ${cls}`}>
                    <div className="font-semibold">{day}</div>
                    <div className="text-[11px] truncate">{owner}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Hours, Date/Time & Proportional Salary Split Calculator */}
          <SalarySplitCalculator
            partnerAName={currentSeeker.name}
            partnerADaysCount={currentSeeker.preferredDays.length}
            partnerBName={partner.name}
            partnerBDaysCount={partner.preferredDays.length}
            roleTitle={activeVacancy?.title ?? 'Shared Position'}
            roleTotalMonthlySalary={totalSalary}
            roleStandardWeeklyHours={roleStandardWeeklyHours}
            hoursA={hoursA}
            hoursB={hoursB}
            shiftStartA={shiftStartA}
            shiftEndA={shiftEndA}
            shiftStartB={shiftStartB}
            shiftEndB={shiftEndB}
            proposedStartDate={proposedStartDate}
            handoverTime={handoverTime}
            split={split}
            hoursError={hoursError}
            scheduleError={scheduleError}
            onChangeHoursA={handleUpdateHoursA}
            onChangeHoursB={handleUpdateHoursB}
            onChangeShiftA={handleChangeShiftA}
            onChangeShiftB={handleChangeShiftB}
            onChangeStartDate={(val) => {
              setProposedStartDate(val);
              setScheduleError(val ? '' : 'Choose a proposed start date.');
            }}
            onChangeHandoverTime={(val) => {
              setHandoverTime(val);
              setScheduleError(val ? '' : 'Choose a handover sync time.');
            }}
            onApplyPreset={handleApplyPreset}
          />

          {/* Joint Handover Pitch */}
          <div className="pt-6 border-t border-slate-200 space-y-2">
            <label htmlFor="joint-pitch" className="block text-xs font-semibold text-slate-700">
              Short Note to Employer (How you will split the work)
            </label>
            <textarea
              id="joint-pitch"
              rows={4}
              value={jointPitch}
              onChange={(e) => setJointPitch(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
            />
            {pitchError && (
              <p className="text-xs text-rose-700 font-medium">{pitchError}</p>
            )}
          </div>
        </div>

        {/* Submission Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Choose Job &amp; Check Pay
            </h2>

            <div className="space-y-2">
              <label htmlFor="target-vacancy" className="block text-xs font-semibold text-slate-700">
                Select Shared Job
              </label>
              <select
                id="target-vacancy"
                value={activeVacancy?.id ?? ''}
                onChange={(e) => onSelectVacancyId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
              >
                {splittableVacancies.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title} — {v.company} ({formatINR(v.monthlySalary)})
                  </option>
                ))}
              </select>
            </div>

            {/* Interactive Recharts Salary Split PieChart */}
            <div
              data-testid="salary-split-pie"
              className="pt-4 border-t border-slate-200 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Hours-Based Pay Split</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {split.totalHours} hrs/wk
                </span>
              </div>

              <div className="relative w-full h-[188px] min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        {
                          name: currentSeeker.name,
                          shortName: currentSeeker.name.split(' ')[0],
                          value: split.percentA,
                          amount: split.shareA,
                          hours: hoursA,
                          color: '#10b981',
                        },
                        {
                          name: partner.name,
                          shortName: partner.name.split(' ')[0],
                          value: split.percentB,
                          amount: split.shareB,
                          hours: hoursB,
                          color: '#4f46e5',
                        },
                      ]}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      startAngle={90}
                      endAngle={-270}
                      paddingAngle={3}
                      stroke="#ffffff"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#4f46e5" />
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload[0]?.payload) return null;
                        const entry = payload[0].payload as {
                          name: string;
                          value: number;
                          amount: number;
                          hours: number;
                        };
                        return (
                          <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-0.5">
                            <p className="font-semibold text-slate-900">{entry.name}</p>
                            <p className="font-mono tabular-nums text-slate-700">
                              {entry.hours} hrs/wk · {entry.value}%
                            </p>
                            <p className="font-mono tabular-nums font-bold text-indigo-700">
                              {formatINR(entry.amount)}/mo
                            </p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-medium text-slate-500">Total Pay</span>
                  <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                    {formatINR(split.totalMonthlySalary)}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-indigo-700">
                    {split.percentA}% / {split.percentB}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-5 text-xs text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" aria-hidden="true" />
                  <span>{currentSeeker.name.split(' ')[0]} ({split.percentA}%)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" aria-hidden="true" />
                  <span>{partner.name.split(' ')[0]} ({split.percentB}%)</span>
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Role Monthly Pay</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {formatINR(split.totalMonthlySalary)}/mo
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  {currentSeeker.name.split(' ')[0]} ({hoursA} hrs · {split.percentA}%)
                </span>
                <span
                  data-testid="sidebar-payout-a"
                  className="font-mono tabular-nums font-bold text-emerald-700"
                >
                  {formatINR(split.shareA)}/mo
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  {partner.name.split(' ')[0]} ({hoursB} hrs · {split.percentB}%)
                </span>
                <span
                  data-testid="sidebar-payout-b"
                  className="font-mono tabular-nums font-bold text-indigo-700"
                >
                  {formatINR(split.shareB)}/mo
                </span>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-slate-600">Start Date &amp; Handover</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {proposedStartDate ? formatDateShort(proposedStartDate) : 'TBD'} · {handoverTime ? formatTime12h(handoverTime) : 'TBD'}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Submitting sends both profiles, your start date, shift times, and agreed salary split together. The employer reviews and approves final terms.
            </p>

            <div className="flex items-center gap-3">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={!activeVacancy || Boolean(hoursError) || Boolean(scheduleError)}
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-700 hover:to-emerald-700 disabled:opacity-50 rounded-lg transition-colors"
              >
                Submit Joint Application
              </button>
            </div>
          </div>

          {/* Recent Joint Applications Status */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Your Joint Applications ({applications.length})
            </h3>
            {applications.length === 0 ? (
              <p className="text-xs text-slate-500">
                No joint applications submitted yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {applications.map((app) => {
                  const canCancelApp =
                    onCancelApplication &&
                    app.status !== 'Cancelled' &&
                    app.status !== 'Approved & Hired' &&
                    app.status !== 'Declined';
                  return (
                    <motion.li
                      key={app.id}
                      initial={app.id === justSubmittedId ? { opacity: 0, scale: 0.93 } : false}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                      className="py-3 first:pt-0 last:pb-0 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {app.vacancyTitle}
                        </span>
                        <span
                          className={`text-xs font-semibold shrink-0 ${
                            app.status === 'Cancelled' || app.status === 'Declined'
                              ? 'text-rose-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {app.company} · {app.partnerAName.split(' ')[0]} &amp; {app.partnerBName.split(' ')[0]}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-mono tabular-nums text-slate-500">
                          {formatINR(app.partnerASalaryShare)} / {formatINR(app.partnerBSalaryShare)} per mo · {app.submittedAt}
                        </p>
                        {canCancelApp && (
                          <button
                            type="button"
                            onClick={() => onCancelApplication(app.id)}
                            aria-label={`Cancel application for ${app.vacancyTitle}`}
                            className="text-xs font-medium text-rose-700 hover:text-rose-800 hover:underline whitespace-nowrap shrink-0"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
