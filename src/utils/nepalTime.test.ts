import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDaysToCalendarDate,
  buildNepalCalendarCells,
  getNepalNowParts,
} from './nepalTime.ts';

test('getNepalNowParts converts UTC timestamp accurately to Asia/Kathmandu (+05:45)', () => {
  // 2026-12-13T03:46:52.000Z + 5h45m = 2026-12-13 09:31:52 AM (Sunday)
  const sample = new Date('2026-12-13T03:46:52.000Z');
  const parts = getNepalNowParts(sample);

  assert.equal(parts.year, 2026);
  assert.equal(parts.monthIndex, 11);
  assert.equal(parts.monthName, 'December');
  assert.equal(parts.day, 13);
  assert.equal(parts.weekdayName, 'Sunday');
  assert.equal(parts.timeLabel, '9:31 AM');
  assert.equal(parts.seconds, '52');
  assert.equal(parts.dateInputValue, '2026-12-13');
});

test('buildNepalCalendarCells aligns days accurately on Mon-Sun grid', () => {
  const { headerLabel, cells } = buildNepalCalendarCells({
    anchorYear: 2026,
    anchorMonthIndex: 11,
    anchorDay: 13,
    weekOffset: 0,
    twoWeeks: true,
  });

  assert.equal(headerLabel, 'December, 2026');
  assert.equal(cells.length, 14);
  // First cell should be Monday Nov 30, 2026; last cell Sunday Dec 13, 2026
  assert.equal(cells[0].weekdayName, 'Monday');
  assert.equal(cells[13].day, 13);
  assert.equal(cells[13].weekdayName, 'Sunday');
});

test('addDaysToCalendarDate rolls across month boundaries cleanly', () => {
  const next = addDaysToCalendarDate(2026, 11, 31, 1);
  assert.equal(next.year, 2027);
  assert.equal(next.monthIndex, 0);
  assert.equal(next.day, 1);
  assert.equal(next.weekdayName, 'Friday');
});
