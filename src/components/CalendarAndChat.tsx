import { Bell, BellRing, Calendar, RefreshCw, Send, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarShift,
  CandidateProfile,
  ChatMessage,
  DayOfWeek,
} from '../types/jobmate';
import { findReplacementCandidates, formatINR } from '../utils/matching';
import {
  formatReminderTimingSummary,
  getNextOccurrenceForShift,
} from '../utils/reminders';
import { Avatar } from './Avatar';

interface CalendarAndChatProps {
  currentSeeker: CandidateProfile;
  partner: CandidateProfile | null;
  allCandidates: CandidateProfile[];
  shifts: CalendarShift[];
  messages: ChatMessage[];
  onUpdateShiftNote: (day: DayOfWeek, note: string) => void;
  onSwapShiftDay: (day: DayOfWeek) => void;
  onToggleShiftReminder: (
    day: DayOfWeek,
    enabled: boolean,
    leadMinutes?: number
  ) => void;
  onSendMessage: (text: string) => void;
  onReplacePartner: (newPartnerId: string) => void;
  onFindPartner: () => void;
}

type BrowserNotifState = NotificationPermission | 'unsupported';

interface ActiveAlertToast {
  id: string;
  title: string;
  body: string;
}

const LEAD_OPTIONS = [10, 15, 30, 60] as const;

function readNotificationPermission(): BrowserNotifState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function CalendarAndChat({
  currentSeeker,
  partner,
  allCandidates,
  shifts,
  messages,
  onUpdateShiftNote,
  onSwapShiftDay,
  onToggleShiftReminder,
  onSendMessage,
  onReplacePartner,
  onFindPartner,
}: CalendarAndChatProps) {
  const prefersReducedMotion = useReducedMotion();
  const [draftMessage, setDraftMessage] = useState('');
  const [editingDay, setEditingDay] = useState<DayOfWeek | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [showReplacementPanel, setShowReplacementPanel] = useState(false);

  const [leadMinutes, setLeadMinutes] = useState<number>(() => {
    const saved = shifts.find((s) => s.reminderLeadMinutes !== undefined)?.reminderLeadMinutes;
    return saved ?? 15;
  });
  const [notifPermission, setNotifPermission] = useState<BrowserNotifState>(() =>
    readNotificationPermission()
  );
  const [activeAlertToast, setActiveAlertToast] =
    useState<ActiveAlertToast | null>(null);
  const [recentArmedDay, setRecentArmedDay] = useState<DayOfWeek | null>(null);
  const timersRef = useRef<number[]>([]);

  const pairKey = partner
    ? [currentSeeker.id, partner.id].sort().join('::')
    : 'none';

  const threadMessages = useMemo(
    () => messages.filter((m) => m.pairKey === pairKey),
    [messages, pairKey]
  );

  const replacementMatches = useMemo(() => {
    if (!partner) return [];
    const exitingDays = partner.preferredDays;
    return findReplacementCandidates(
      partner.id,
      currentSeeker,
      exitingDays,
      allCandidates
    );
  }, [partner, currentSeeker, allCandidates]);

  const activeRemindersCount = useMemo(
    () => shifts.filter((s) => Boolean(s.reminderEnabled)).length,
    [shifts]
  );

  // Schedule local browser notifications for all armed shift reminders
  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    if (typeof window === 'undefined') return;
    const now = new Date();

    shifts.forEach((shift) => {
      if (!shift.reminderEnabled) return;
      const effectiveLead = shift.reminderLeadMinutes ?? leadMinutes;
      const occurrence = getNextOccurrenceForShift(
        shift.day,
        shift.hours,
        effectiveLead,
        now
      );
      if (!occurrence) return;

      // Cap setTimeout to 32-bit signed max (~24.8 days)
      const safeDelay = Math.min(occurrence.delayMs, 2147483647);
      const timerId = window.setTimeout(() => {
        const title = `JOBMATE Shift Starting Soon (${shift.day})`;
        const body = `${shift.assignedCandidateName} · ${shift.hours} · Note: ${shift.handoverNote}`;
        if ('Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(title, {
              body,
              icon: '/favicon.svg',
              tag: `jobmate-shift-${shift.day}`,
            });
          } catch {
            // Fall back to in-app alert toast below
          }
        }
        setActiveAlertToast({
          id: `alert-${shift.day}-${Date.now()}`,
          title,
          body,
        });
      }, safeDelay);

      timersRef.current.push(timerId);
    });

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [shifts, leadMinutes]);

  const requestPermissionIfNeeded = async (): Promise<BrowserNotifState> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      return 'unsupported';
    }
    if (Notification.permission === 'default') {
      try {
        const res = await Notification.requestPermission();
        setNotifPermission(res);
        return res;
      } catch {
        const latest = readNotificationPermission();
        setNotifPermission(latest);
        return latest;
      }
    }
    setNotifPermission(Notification.permission);
    return Notification.permission;
  };

  const dispatchLocalPreviewAlert = (title: string, body: string) => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(title, {
          body,
          icon: '/favicon.svg',
        });
      } catch {
        // Ignore browser-specific Notification constructor errors in restricted contexts
      }
    }
    setActiveAlertToast({
      id: `preview-${Date.now()}`,
      title,
      body,
    });
  };

  const handleToggleDayReminder = async (shift: CalendarShift) => {
    const nextEnabled = !shift.reminderEnabled;
    onToggleShiftReminder(shift.day, nextEnabled, leadMinutes);

    if (nextEnabled) {
      setRecentArmedDay(shift.day);
      await requestPermissionIfNeeded();
      const occ = getNextOccurrenceForShift(shift.day, shift.hours, leadMinutes);
      const summary = occ
        ? formatReminderTimingSummary(shift.day, occ.notifyAt, leadMinutes)
        : `${shift.day} (${leadMinutes}m before start)`;
      dispatchLocalPreviewAlert(
        `${shift.day} Shift Reminder Armed`,
        `Scheduled for ${summary} · ${shift.assignedCandidateName} (${shift.hours})`
      );
    } else if (recentArmedDay === shift.day) {
      setRecentArmedDay(null);
    }
  };

  const handleTestAlert = async () => {
    await requestPermissionIfNeeded();
    const targetShift =
      shifts.find((s) => s.reminderEnabled) ?? shifts[0];
    if (!targetShift) return;
    dispatchLocalPreviewAlert(
      `Upcoming ${targetShift.day} Shift Reminder`,
      `${targetShift.assignedCandidateName} starts at ${targetShift.hours} (${leadMinutes}m lead alert). Handover: ${targetShift.handoverNote}`
    );
  };

  if (!partner) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Shared Calendar &amp; Team Chat
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Partner with a candidate first to coordinate shifts, leave handover notes, and message directly before applying.
        </p>
        <button
          type="button"
          onClick={onFindPartner}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
        >
          Browse Compatible Partners
        </button>
      </div>
    );
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftMessage.trim()) return;
    onSendMessage(draftMessage.trim());
    setDraftMessage('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left: Shared Shift Calendar & Partner Replacement */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-teal-700 shrink-0" />
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Step 4: Shifts &amp; Reminders
              </h1>
              <p className="text-xs text-slate-600">
                See who works each day with {partner.name}, set reminders, or swap shifts.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowReplacementPanel((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap self-start"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{showReplacementPanel ? 'Hide Partner List' : 'Switch Partner'}</span>
          </button>
        </div>

        {/* Local Shift Reminders Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <BellRing className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              <strong className="text-slate-900">Shift Reminders</strong>
              {' · '}
              <span className="font-mono tabular-nums text-indigo-700 font-semibold">
                {activeRemindersCount}/6
              </span>{' '}
              days active
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="reminder-lead-select" className="text-slate-600">
              Notify:
            </label>
            <select
              id="reminder-lead-select"
              value={leadMinutes}
              onChange={(e) => {
                const nextLead = Number(e.target.value);
                setLeadMinutes(nextLead);
                shifts.forEach((s) => {
                  if (s.reminderEnabled) {
                    onToggleShiftReminder(s.day, true, nextLead);
                  }
                });
              }}
              className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-indigo-600"
            >
              {LEAD_OPTIONS.map((mins) => (
                <option key={mins} value={mins}>
                  {mins} min before shift
                </option>
              ))}
            </select>

            {notifPermission === 'default' && (
              <button
                type="button"
                onClick={requestPermissionIfNeeded}
                className="px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-md whitespace-nowrap"
              >
                Enable Browser Alerts
              </button>
            )}
            <button
              type="button"
              onClick={handleTestAlert}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap"
            >
              Test Alert
            </button>
          </div>
        </div>

        {/* Animated Local Notification Confirmation Banner */}
        <AnimatePresence>
          {activeAlertToast && (
            <motion.div
              key={activeAlertToast.id}
              role="status"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              className="p-3.5 rounded-lg bg-indigo-50 border border-indigo-200 flex items-start justify-between gap-3 text-xs text-indigo-950"
            >
              <div className="flex items-start gap-2.5">
                <BellRing className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-indigo-950">{activeAlertToast.title}</p>
                  <p className="text-indigo-800 mt-0.5">{activeAlertToast.body}</p>
                  {notifPermission === 'denied' || notifPermission === 'unsupported' ? (
                    <p className="text-[11px] text-slate-600 mt-1">
                      Browser notification permission is disabled — local in-app shift reminder alerts remain active while this tab is open.
                    </p>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss reminder notice"
                onClick={() => setActiveAlertToast(null)}
                className="p-1 text-indigo-500 hover:text-indigo-900 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Partner Replacement Drawer */}
        {showReplacementPanel && (
          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-slate-900">
                  Instant Partner Replacement ({partner.preferredDays.join(', ')})
                </h2>
                <p className="text-xs text-slate-700">
                  If {partner.name} steps away from the shared role, JOBMATE surfaces verified candidates available on their exact shift days so the employer never loses coverage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReplacementPanel(false)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-amber-300 hover:bg-amber-100 rounded-md whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>

            {replacementMatches.length === 0 ? (
              <p className="text-xs text-slate-600">
                No alternate candidates currently match those days.
              </p>
            ) : (
              <div className="divide-y divide-amber-200 bg-white border border-amber-200 rounded-lg">
                {replacementMatches.slice(0, 3).map((rep) => (
                  <div key={rep.partner.id} className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={rep.partner.name} src={rep.partner.avatarUrl} size="sm" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {rep.partner.name}
                        </p>
                        <p className="text-xs text-slate-600">
                          {rep.partner.city} · {rep.partner.preferredDays.join(', ')} ·{' '}
                          <span className="font-mono tabular-nums">{formatINR(rep.partner.expectedMonthlySalary)}/mo</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onReplacePartner(rep.partner.id);
                        setShowReplacementPanel(false);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap shrink-0"
                    >
                      Switch to {rep.partner.name.split(' ')[0]} ({rep.score}%)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Shift Schedule Rows */}
        <div className="divide-y divide-slate-200">
          {shifts.map((shift) => {
            const isMine = shift.assignedCandidateId === currentSeeker.id;
            const isEditing = editingDay === shift.day;
            const reminderOn = Boolean(shift.reminderEnabled);
            const effectiveLead = shift.reminderLeadMinutes ?? leadMinutes;
            const nextOccurrence = reminderOn
              ? getNextOccurrenceForShift(shift.day, shift.hours, effectiveLead)
              : null;

            return (
              <div key={shift.day} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-11 py-1 text-center text-xs font-bold rounded border ${
                        isMine
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-indigo-600 border-indigo-600 text-white'
                      }`}
                    >
                      {shift.day}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {shift.assignedCandidateName}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        {shift.hours}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Animated Reminders Toggle */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={reminderOn}
                      aria-label={`Reminders toggle for ${shift.day} shift`}
                      onClick={() => handleToggleDayReminder(shift)}
                      className={`inline-flex items-center gap-2 px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                        reminderOn
                          ? isMine
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-indigo-50 border-indigo-300 text-indigo-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <motion.span
                        animate={
                          reminderOn && !prefersReducedMotion
                            ? {
                                rotate: [0, -16, 14, -10, 6, 0],
                                scale: [0.92, 1.18, 1],
                              }
                            : { rotate: 0, scale: 1 }
                        }
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        className="inline-flex items-center"
                      >
                        {reminderOn ? (
                          <BellRing
                            className={`w-3.5 h-3.5 ${
                              isMine ? 'text-emerald-600' : 'text-indigo-600'
                            }`}
                          />
                        ) : (
                          <Bell className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </motion.span>
                      <span>Reminders</span>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex items-center w-8 h-4 rounded-full transition-colors ${
                          reminderOn
                            ? isMine
                              ? 'bg-emerald-600'
                              : 'bg-indigo-600'
                            : 'bg-slate-300'
                        }`}
                      >
                        <motion.span
                          animate={{ x: reminderOn ? 17 : 2 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.01 }
                              : { type: 'spring', stiffness: 520, damping: 30 }
                          }
                          className="w-3 h-3 rounded-full bg-white shadow-xs inline-block"
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingDay(shift.day);
                        setDraftNote(shift.handoverNote);
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                    >
                      Edit Note
                    </button>
                    <button
                      type="button"
                      onClick={() => onSwapShiftDay(shift.day)}
                      className="px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded"
                    >
                      Swap Shift
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="flex items-center gap-2 pl-14">
                    <label htmlFor={`note-${shift.day}`} className="sr-only">
                      Handover note for {shift.day}
                    </label>
                    <input
                      id={`note-${shift.day}`}
                      type="text"
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          setEditingDay(null);
                          setDraftNote('');
                        }
                      }}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateShiftNote(shift.day, draftNote);
                        setEditingDay(null);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDay(null);
                        setDraftNote('');
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 pl-14">
                    Handover note: {shift.handoverNote}
                  </p>
                )}

                <AnimatePresence initial={false}>
                  {reminderOn && nextOccurrence && (
                    <motion.p
                      key={`rem-${shift.day}`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -4, scale: 0.98 }
                      }
                      animate={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 1, y: 0, scale: 1 }
                      }
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: -4, scale: 0.98 }
                      }
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className={`text-xs font-mono tabular-nums pl-14 ${
                        isMine ? 'text-emerald-700' : 'text-indigo-700'
                      }`}
                    >
                      Local alert set ·{' '}
                      {formatReminderTimingSummary(
                        shift.day,
                        nextOccurrence.notifyAt,
                        effectiveLead
                      )}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Right: Team Chat */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between min-h-[520px]">
        <div className="space-y-4">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <Avatar name={partner.name} src={partner.avatarUrl} size="sm" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Team Chat with {partner.name}
              </h2>
              <p className="text-xs text-slate-500">
                Align on shifts, handover checklist, and expected split before applying.
              </p>
            </div>
          </div>

          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {threadMessages.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No messages yet with {partner.name}. Start a quick alignment note below.
              </p>
            ) : (
              threadMessages.map((msg) => {
                const isSelf = msg.senderId === currentSeeker.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm ${
                        isSelf
                          ? 'bg-gradient-to-r from-indigo-600 to-teal-600 text-white'
                          : 'bg-sky-50 border border-sky-200 text-slate-900'
                      }`}
                    >
                      <p className="leading-relaxed">{msg.text}</p>
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1">
                      {msg.senderName} · {msg.sentAt}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <form onSubmit={handleSend} className="pt-4 border-t border-slate-200 flex items-center gap-2">
          <label htmlFor="team-chat-input" className="sr-only">
            Message {partner.name}
          </label>
          <div className="relative flex-1">
            <input
              id="team-chat-input"
              type="text"
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && draftMessage) {
                  e.stopPropagation();
                  setDraftMessage('');
                }
              }}
              placeholder={`Message ${partner.name.split(' ')[0]}...`}
              className="w-full pl-3.5 pr-8 py-2.5 text-sm bg-white border border-indigo-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600"
            />
            {draftMessage && (
              <button
                type="button"
                aria-label="Clear chat draft"
                onClick={() => setDraftMessage('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            aria-label="Send chat message"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-700 hover:to-rose-700 rounded-lg transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </section>
    </div>
  );
}
