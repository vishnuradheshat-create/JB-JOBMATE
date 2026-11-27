import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatReminderTimingSummary,
  getNextOccurrenceForShift,
  parseShiftStartTime,
} from './reminders';

test('parseShiftStartTime handles 12-hour and 24-hour shift labels', () => {
  assert.deepEqual(parseShiftStartTime('9:00 AM – 6:00 PM'), { hour24: 9, minute: 0 });
  assert.deepEqual(parseShiftStartTime('10 AM–7 PM'), { hour24: 10, minute: 0 });
  assert.deepEqual(parseShiftStartTime('1:30 PM - 9:30 PM'), { hour24: 13, minute: 30 });
  assert.deepEqual(parseShiftStartTime('08:45–16:45'), { hour24: 8, minute: 45 });
  assert.equal(parseShiftStartTime('Flexible'), null);
});

test('getNextOccurrenceForShift computes upcoming shift and rolls past today to next week', () => {
  // Friday Nov 27, 2026 at 05:00 AM
  const nowMorning = new Date(2026, 10, 27, 5, 0, 0);
  const fridayMorning = getNextOccurrenceForShift('Fri', '9:00 AM – 6:00 PM', 15, nowMorning);
  assert.ok(fridayMorning);
  assert.equal(fridayMorning.shiftStart.getDate(), 27);
  assert.equal(fridayMorning.notifyAt.getHours(), 8);
  assert.equal(fridayMorning.notifyAt.getMinutes(), 45);
  assert.equal(fridayMorning.delayMs, (3 * 60 + 45) * 60 * 1000);

  // Friday Nov 27, 2026 at 09:30 AM -> same-day 8:45 AM already passed, moves to next Friday Dec 4
  const nowLater = new Date(2026, 10, 27, 9, 30, 0);
  const nextFriday = getNextOccurrenceForShift('Fri', '9:00 AM – 6:00 PM', 15, nowLater);
  assert.ok(nextFriday);
  assert.equal(nextFriday.shiftStart.getDate(), 4);
  assert.equal(nextFriday.shiftStart.getMonth(), 11); // December
});

test('formatReminderTimingSummary formats readable date and lead-time string', () => {
  const notifyAt = new Date(2026, 10, 30, 8, 45, 0);
  assert.equal(
    formatReminderTimingSummary('Mon', notifyAt, 15),
    'Mon, 30 Nov · 8:45 AM (15m before)'
  );
});
