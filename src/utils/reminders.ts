import { DayOfWeek } from '../types/jobmate';

const DAY_TO_JS_WEEKDAY: Record<DayOfWeek, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export interface ParsedShiftTime {
  hour24: number;
  minute: number;
}

/**
 * Extracts the start time from a shift hours range such as
 * "9:00 AM – 6:00 PM", "9 AM–6 PM", "10:30 AM - 7:00 PM", or "09:00–17:00".
 */
export function parseShiftStartTime(hoursLabel: string): ParsedShiftTime | null {
  const firstPart = hoursLabel.split(/[–—-]/)[0]?.trim() ?? '';
  if (!firstPart) return null;

  const amPmMatch = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(firstPart);
  if (amPmMatch) {
    const rawHour = Number(amPmMatch[1]);
    const minute = amPmMatch[2] ? Number(amPmMatch[2]) : 0;
    const period = amPmMatch[3].toUpperCase();
    if (rawHour < 1 || rawHour > 12 || minute < 0 || minute > 59) return null;
    let hour24 = rawHour % 12;
    if (period === 'PM') hour24 += 12;
    return { hour24, minute };
  }

  const h24Match = /^(\d{1,2}):(\d{2})$/.exec(firstPart);
  if (h24Match) {
    const hour24 = Number(h24Match[1]);
    const minute = Number(h24Match[2]);
    if (hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) return null;
    return { hour24, minute };
  }

  return null;
}

export interface NextShiftOccurrence {
  shiftStart: Date;
  notifyAt: Date;
  delayMs: number;
}

/**
 * Computes the next calendar shift start and local reminder notification timestamp
 * for a given weekday and shift hours label.
 */
export function getNextOccurrenceForShift(
  day: DayOfWeek,
  hoursLabel: string,
  leadMinutes = 15,
  now: Date = new Date()
): NextShiftOccurrence | null {
  const parsed = parseShiftStartTime(hoursLabel);
  if (!parsed) return null;

  const targetWeekday = DAY_TO_JS_WEEKDAY[day];
  const currentWeekday = now.getDay(); // 0 = Sun .. 6 = Sat
  let dayDelta = (targetWeekday - currentWeekday + 7) % 7;

  const safeLead = Math.max(0, Math.round(leadMinutes));
  const candidateStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + dayDelta,
    parsed.hour24,
    parsed.minute,
    0,
    0
  );
  let notifyAt = new Date(candidateStart.getTime() - safeLead * 60 * 1000);

  if (notifyAt.getTime() <= now.getTime()) {
    dayDelta += 7;
    const nextWeekStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + dayDelta,
      parsed.hour24,
      parsed.minute,
      0,
      0
    );
    notifyAt = new Date(nextWeekStart.getTime() - safeLead * 60 * 1000);
    return {
      shiftStart: nextWeekStart,
      notifyAt,
      delayMs: Math.max(0, notifyAt.getTime() - now.getTime()),
    };
  }

  return {
    shiftStart: candidateStart,
    notifyAt,
    delayMs: Math.max(0, notifyAt.getTime() - now.getTime()),
  };
}

export function formatReminderTimingSummary(
  day: DayOfWeek,
  notifyAt: Date,
  leadMinutes: number
): string {
  const dateNum = notifyAt.getDate();
  const month = SHORT_MONTHS[notifyAt.getMonth()];
  const hour24 = notifyAt.getHours();
  const mins = String(notifyAt.getMinutes()).padStart(2, '0');
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const leadLabel = leadMinutes === 0 ? 'at start' : `${leadMinutes}m before`;
  return `${day}, ${dateNum} ${month} · ${hour12}:${mins} ${period} (${leadLabel})`;
}
