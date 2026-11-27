import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { ALL_INDIA_LAUNCH_HUBS } from '../data/seedData';
import { WorkspaceTab } from '../types/jobmate';
import { formatINR } from '../utils/matching';

interface HeroOverviewProps {
  onNavigate: (tab: WorkspaceTab) => void;
  onSelectEmployerMode: () => void;
  matchedCount: number;
  vacancyCount: number;
  applicationCount: number;
}

export function HeroOverview({
  onNavigate,
  onSelectEmployerMode,
  matchedCount,
  vacancyCount,
  applicationCount,
}: HeroOverviewProps) {
  const [heroSplitRatio, setHeroSplitRatio] = useState<50 | 60>(50);
  const [imgError, setImgError] = useState(false);

  const totalSalary = 24000;
  const shareA = Math.round((totalSalary * heroSplitRatio) / 100);
  const shareB = totalSalary - shareA;

  return (
    <div className="space-y-14 pb-12">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch pt-2">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <p className="text-xs font-semibold text-indigo-700 tracking-wide">
              Two People, One Job · Across India
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
              Find your work partner.{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-teal-600 to-orange-500 bg-clip-text text-transparent">
                Share one full-time job.
              </span>
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              Split one full-time role between two people. Pick the days you can work, team up with a partner who covers the rest, and share the pay fairly.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('partners')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-700 hover:to-rose-700 rounded-lg transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md whitespace-nowrap shrink-0 shadow-xs"
              >
                <span>Start: Find a Partner</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('vacancies')}
                className="inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Browse Shared Jobs
              </button>
              <button
                type="button"
                onClick={onSelectEmployerMode}
                className="inline-flex items-center justify-center px-4 py-3 text-sm font-medium text-slate-700 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
              >
                Post a Job (Employers) &rarr;
              </button>
            </div>

            <div className="pt-3 border-t border-indigo-100 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
              <span className="whitespace-nowrap">
                <strong className="font-mono tabular-nums text-indigo-700">{matchedCount}</strong> matched partners
              </span>
              <span className="whitespace-nowrap">
                <strong className="font-mono tabular-nums text-emerald-700">{vacancyCount}</strong> All-India jobs
              </span>
              <span className="whitespace-nowrap">
                <strong className="font-mono tabular-nums text-orange-600">{applicationCount}</strong> team applications
              </span>
            </div>
          </div>
        </div>

        {/* 16:9 Editorial Image Container */}
        <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-indigo-200/80 bg-indigo-50 min-h-[260px]">
          {!imgError ? (
            <img
              src="/src/assets/images/hero_jobmate_collaboration_1795781437892.jpg"
              alt="Two colleagues collaborating on a shared work schedule in a sunlit Indian office"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-indigo-50 to-emerald-50 text-slate-700">
              <p className="font-display text-lg font-semibold">Two People, One Shared Desk</p>
              <p className="text-sm text-slate-500 mt-1">Monday–Wednesday &amp; Thursday–Saturday handover model</p>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/90 via-indigo-950/50 to-transparent p-5 text-white">
            <p className="text-xs text-amber-300 font-medium">
              All-India Pilot Model · Customer Support Executive · 9 AM–6 PM
            </p>
            <p className="text-sm font-medium mt-0.5">
              One full-time role split seamlessly across Monday–Saturday with structured Wednesday handover.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Split Example Strip */}
      <section className="bg-white border border-indigo-100 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              How one vacancy becomes two careers
            </h2>
            <p className="text-sm text-slate-600">
              Illustrative Customer Support Executive vacancy ({formatINR(totalSalary)}/month · Mon–Sat · 9 AM–6 PM). Actual terms are always agreed with the employer.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-indigo-50 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setHeroSplitRatio(50)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                heroSplitRatio === 50
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-indigo-800 hover:bg-white/70'
              }`}
            >
              50 / 50 Equal Split
            </button>
            <button
              type="button"
              onClick={() => setHeroSplitRatio(60)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                heroSplitRatio === 60
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-indigo-800 hover:bg-white/70'
              }`}
            >
              60 / 40 Custom Split
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-0 md:divide-x md:divide-slate-200">
          <div className="md:pr-8 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Partner A · Rahul Menon
              </h3>
              <span className="font-mono tabular-nums text-base font-bold text-emerald-600">
                {formatINR(shareA)}/mo
              </span>
            </div>
            <p className="text-xs text-slate-600">
              {heroSplitRatio === 50 ? 'Monday – Wednesday (3 days)' : 'Monday – Thursday morning (3.5 days)'} · {heroSplitRatio}% salary share
            </p>
            <div className="grid grid-cols-6 gap-1.5 pt-1 text-center text-xs font-semibold">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, idx) => {
                const active = heroSplitRatio === 50 ? idx < 3 : idx < 4;
                return (
                  <div
                    key={day}
                    className={`py-1.5 rounded border ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 md:pt-0 md:border-t-0 md:pl-8 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Partner B · Arjun Nair
              </h3>
              <span className="font-mono tabular-nums text-base font-bold text-indigo-600">
                {formatINR(shareB)}/mo
              </span>
            </div>
            <p className="text-xs text-slate-600">
              {heroSplitRatio === 50 ? 'Thursday – Saturday (3 days)' : 'Thursday afternoon – Saturday (2.5 days)'} · {100 - heroSplitRatio}% salary share
            </p>
            <div className="grid grid-cols-6 gap-1.5 pt-1 text-center text-xs font-semibold">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, idx) => {
                const active = heroSplitRatio === 50 ? idx >= 3 : idx >= 3;
                return (
                  <div
                    key={day}
                    className={`py-1.5 rounded border ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Employer receives 100% Monday–Saturday desk continuity from two verified candidates.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('joint-resume')}
            className="text-orange-600 hover:text-orange-700 font-semibold whitespace-nowrap self-start sm:self-auto"
          >
            Preview Joint Resume &rarr;
          </button>
        </div>
      </section>

      {/* Launch Corridor & Platform Workflow */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-indigo-100 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              How JOBMATE works in 3 simple steps
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Click any step below to jump straight in.
            </p>
          </div>
          <ol className="divide-y divide-slate-200">
            {[
              {
                num: '01',
                tab: 'partners' as WorkspaceTab,
                color: 'text-indigo-600',
                cta: 'Find Partner',
                title: 'Pick your days & choose a partner',
                detail: 'Select when you want to work (like Mon–Wed) and team up with someone who covers Thu–Sat.',
              },
              {
                num: '02',
                tab: 'vacancies' as WorkspaceTab,
                color: 'text-emerald-600',
                cta: 'See Jobs',
                title: 'Choose an All-India shared job',
                detail: 'Filter by Indian city or region and apply only to roles open to two-person teams.',
              },
              {
                num: '03',
                tab: 'joint-resume' as WorkspaceTab,
                color: 'text-orange-600',
                cta: 'Apply Now',
                title: 'Set your pay split & apply together',
                detail: 'Adjust weekly hours to preview each person’s salary, then submit one joint application.',
              },
            ].map((step) => (
              <li key={step.num} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-4">
                  <span className={`font-mono tabular-nums text-sm font-bold shrink-0 ${step.color}`}>
                    {step.num}.
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{step.detail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(step.tab)}
                  className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg whitespace-nowrap shrink-0 transition-colors"
                >
                  {step.cta} &rarr;
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-5 bg-white border border-indigo-100 rounded-xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              All-India Launch Rollout
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Connecting students, returning parents, and professionals across North, West, South, Central, and East India.
            </p>
          </div>
          <div className="divide-y divide-slate-200">
            {ALL_INDIA_LAUNCH_HUBS.map((hub, idx) => {
              const cityColor = [
                'text-emerald-700',
                'text-indigo-700',
                'text-orange-600',
                'text-teal-700',
                'text-rose-600',
              ][idx % 5];
              return (
                <div key={hub.city} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className={`text-sm font-semibold ${cityColor}`}>
                      {hub.rank}. {hub.city}
                    </p>
                    <p className="text-xs text-slate-600">{hub.focus}</p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-indigo-700 whitespace-nowrap shrink-0">
                    {hub.activePairs} pairs
                  </span>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('vacancies')}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 rounded-lg transition-colors"
          >
            Browse All-India Shared Vacancies
          </button>
        </div>
      </section>
    </div>
  );
}
