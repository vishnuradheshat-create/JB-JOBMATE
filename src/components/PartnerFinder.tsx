import { CheckCircle2, MapPin, MessageSquare, Search, ShieldCheck, Users, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  ALL_INDIA_CITIES,
  CandidateProfile,
  DayOfWeek,
  PartnerMatchResult,
  WORK_WEEK_DAYS,
} from '../types/jobmate';
import { formatINR, rankPartnerMatches } from '../utils/matching';
import { Avatar } from './Avatar';

interface PartnerFinderProps {
  currentSeeker: CandidateProfile;
  candidates: CandidateProfile[];
  selectedPartnerId: string | null;
  onToggleSeekerDay: (day: DayOfWeek) => void;
  onSelectPartner: (partnerId: string) => void;
  onClearPartner?: () => void;
  onOpenChatWithPartner: (partnerId: string) => void;
  onOpenJointResume: (partnerId: string) => void;
  triggerCelebration: () => void;
}

export function PartnerFinder({
  currentSeeker,
  candidates,
  selectedPartnerId,
  onToggleSeekerDay,
  onSelectPartner,
  onClearPartner,
  onOpenChatWithPartner,
  onOpenJointResume,
  triggerCelebration,
}: PartnerFinderProps) {
  const [cityFilter, setCityFilter] = useState<string>('All');
  const [skillQuery, setSkillQuery] = useState<string>('');
  const [onlyFullWeek, setOnlyFullWeek] = useState<boolean>(false);
  const [justPairedId, setJustPairedId] = useState<string | null>(null);

  const justPairedPartner = useMemo(
    () => candidates.find((c) => c.id === justPairedId) ?? null,
    [candidates, justPairedId]
  );

  const matches: PartnerMatchResult[] = useMemo(() => {
    const ranked = rankPartnerMatches(currentSeeker, candidates, {
      city: cityFilter,
      skillQuery,
    });
    if (onlyFullWeek) {
      return ranked.filter((m) => m.gapDays.length === 0);
    }
    return ranked;
  }, [currentSeeker, candidates, cityFilter, skillQuery, onlyFullWeek]);

  return (
    <div className="space-y-8">
      {/* Header & Interactive Availability Strip */}
      <section className="bg-white border border-indigo-100 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Step 1: Find Your Work Partner
            </h1>
            <p className="text-sm text-slate-600">
              Tap the days you want to work. We automatically sort people who cover the rest of the week.
            </p>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-600 whitespace-nowrap shrink-0">
            <Avatar name={currentSeeker.name} src={currentSeeker.avatarUrl} size="sm" />
            <div>
              <strong className="text-indigo-900">{currentSeeker.name}</strong> · {currentSeeker.city} ·{' '}
              <span className="font-mono tabular-nums font-semibold text-emerald-700">
                {formatINR(currentSeeker.expectedMonthlySalary)}/mo
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Day Toggle + Simple Filters */}
        <div className="pt-4 border-t border-indigo-100 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5 space-y-2">
            <span className="block text-xs font-semibold text-slate-700">
              Days you want to work ({currentSeeker.preferredDays.length} selected)
            </span>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Your preferred working days">
              {WORK_WEEK_DAYS.map((day) => {
                const active = currentSeeker.preferredDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleSeekerDay(day)}
                    className={`py-2 px-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-emerald-300'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-3 space-y-2">
            <label htmlFor="partner-skill-search" className="block text-xs font-semibold text-slate-700">
              Search by skill or name
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="partner-skill-search"
                type="text"
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && skillQuery) {
                    e.stopPropagation();
                    setSkillQuery('');
                  }
                }}
                placeholder="e.g., Support, Billing..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-indigo-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600"
              />
              {skillQuery && (
                <button
                  type="button"
                  aria-label="Clear skill filter"
                  onClick={() => setSkillQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-2">
            <label htmlFor="partner-city-select" className="block text-xs font-semibold text-slate-700">
              City
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-indigo-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="partner-city-select"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-indigo-200 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-600"
              >
                <option value="All">All India</option>
                {ALL_INDIA_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-2 flex items-center lg:justify-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyFullWeek}
                onChange={(e) => setOnlyFullWeek(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 rounded"
              />
              <span>Full 6-day team only</span>
            </label>
          </div>
        </div>
      </section>

      {/* Newly Paired Scale-Up Confirmation */}
      {justPairedPartner && (
        <motion.div
          key={justPairedPartner.id}
          role="status"
          initial={{ opacity: 0, scale: 0.93, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-950"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Paired with <strong>{justPairedPartner.name}</strong>! Your combined schedule and handover calendar are now synced.
            </span>
          </div>
          <div className="flex items-center gap-3">
            {onClearPartner && (
              <button
                type="button"
                onClick={() => {
                  onClearPartner();
                  setJustPairedId(null);
                }}
                className="text-xs font-medium text-slate-600 hover:text-rose-700 whitespace-nowrap"
              >
                Cancel Pairing
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenJointResume(justPairedPartner.id)}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap"
            >
              Build Joint Resume &rarr;
            </button>
          </div>
        </motion.div>
      )}

      {/* Match Results */}
      {matches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-slate-900">
            No matching partners for the current filters
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try switching to All India, clearing the skill keyword, or unchecking Full 6-day coverage.
          </p>
          <button
            type="button"
            onClick={() => {
              setCityFilter('All');
              setSkillQuery('');
              setOnlyFullWeek(false);
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
          >
            Reset Partner Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {matches.map((match) => {
            const { partner } = match;
            const isPartnered = selectedPartnerId === partner.id;
            const isJustPaired = justPairedId === partner.id;

            return (
              <motion.article
                key={partner.id}
                animate={isJustPaired ? { scale: [0.97, 1.025, 1] } : { scale: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className={`bg-white rounded-xl border p-6 flex flex-col justify-between space-y-5 transition-colors ${
                  isPartnered ? 'border-indigo-600 ring-2 ring-indigo-600/20' : 'border-indigo-100'
                }`}
              >
                <div className="space-y-4">
                  {/* Top Row: Identity & Score */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <Avatar name={partner.name} src={partner.avatarUrl} size="md" />
                      <div>
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          {partner.name}
                        </h2>
                        <p className="text-sm text-slate-700">{partner.headline}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {partner.city} · {partner.workPreference} · {partner.experienceYears} yr exp
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`font-mono tabular-nums text-2xl font-bold block leading-none ${
                          match.score >= 85
                            ? 'text-emerald-600'
                            : match.score >= 70
                              ? 'text-indigo-600'
                              : 'text-orange-600'
                        }`}
                      >
                        {match.score}%
                      </span>
                      <span className="text-xs text-slate-500">Compatibility</span>
                    </div>
                  </div>

                  {/* Bio & Trust */}
                  <p className="text-sm text-slate-600 leading-relaxed">{partner.bio}</p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{partner.trustStatus}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Expected share:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatINR(partner.expectedMonthlySalary)}/mo
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Combined:{' '}
                      <strong className="font-mono tabular-nums text-indigo-700">
                        {formatINR(match.combinedMonthlySalary)}/mo
                      </strong>
                    </span>
                  </div>

                  {/* Combined Mon-Sat Coverage Grid */}
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        Combined Weekly Schedule ({match.coveredDays.length}/6 days covered)
                      </span>
                      <span className="text-slate-500">
                        {match.overlapDays.length > 0
                          ? `${match.overlapDays.length} overlap (${match.overlapDays.join(', ')})`
                          : match.gapDays.length === 0
                            ? 'Zero gaps · Zero overlap'
                            : `Gap: ${match.gapDays.join(', ')}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5 text-center text-xs">
                      {WORK_WEEK_DAYS.map((day) => {
                        const mine = currentSeeker.preferredDays.includes(day);
                        const theirs = partner.preferredDays.includes(day);
                        let cellClass = 'bg-slate-50 border-slate-200 text-slate-400';
                        let roleTag = 'Open';
                        if (mine && theirs) {
                          cellClass = 'bg-amber-100 border-amber-400 text-amber-900';
                          roleTag = 'Both';
                        } else if (mine) {
                          cellClass = 'bg-emerald-600 border-emerald-600 text-white';
                          roleTag = 'You';
                        } else if (theirs) {
                          cellClass = 'bg-indigo-600 border-indigo-600 text-white';
                          roleTag = partner.name.split(' ')[0];
                        }
                        return (
                          <div key={day} className={`py-1.5 px-1 rounded border ${cellClass}`}>
                            <div className="font-semibold">{day}</div>
                            <div className="text-[11px] opacity-90 truncate">{roleTag}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Skills & Plain-English Summary */}
                  <div className="text-xs text-slate-600 space-y-1">
                    <p>
                      <span className="font-medium text-slate-700">Skills:</span>{' '}
                      {partner.skills.join(' · ')}
                    </p>
                    <p className="text-slate-500">
                      {match.gapDays.length === 0 ? 'Covers all 6 days together' : `${match.coveredDays.length} of 6 days covered`}
                      {' · '}
                      {partner.city === currentSeeker.city ? `Same city (${partner.city})` : `${partner.city} (${partner.workPreference})`}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (isPartnered && onClearPartner) {
                        onClearPartner();
                        setJustPairedId(null);
                        return;
                      }
                      onSelectPartner(partner.id);
                      setJustPairedId(partner.id);
                      triggerCelebration();
                    }}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      isPartnered
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300'
                        : 'bg-gradient-to-r from-indigo-600 to-teal-600 text-white hover:from-indigo-700 hover:to-teal-700'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{isPartnered ? 'Selected Partner (Cancel)' : `Choose ${partner.name.split(' ')[0]}`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChatWithPartner(partner.id)}
                    aria-label={`Chat with ${partner.name}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenJointResume(partner.id)}
                    aria-label={`Apply together with ${partner.name}`}
                    className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-orange-700 bg-orange-50 border border-orange-200 hover:bg-orange-100 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Apply Together
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
