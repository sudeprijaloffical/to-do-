export const NEPAL_TIMEZONE = 'Asia/Kathmandu';

export interface NepalTimeParts {
  year: number;
  monthIndex: number; // 0-11
  monthName: string;
  shortMonthName: string;
  day: number;
  weekdayName: string;
  shortWeekdayName: string;
  timeLabel: string; // e.g. "9:35 AM"
  seconds: string; // e.g. "07"
  dateInputValue: string; // YYYY-MM-DD in Kathmandu
}

export interface CalendarDayCell {
  key: string;
  year: number;
  monthIndex: number;
  day: number;
  weekdayName: string;
  isCurrentMonth: boolean;
}

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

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

const nepalFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: NEPAL_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'long',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});

export function getNepalNowParts(date: Date = new Date()): NepalTimeParts {
  const parts = nepalFormatter.formatToParts(date);
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }

  const year = Number(lookup.year);
  const monthNum = Number(lookup.month); // 1-12
  const monthIndex = Math.max(0, Math.min(11, monthNum - 1));
  const day = Number(lookup.day);
  const weekdayName = lookup.weekday || WEEKDAY_NAMES[new Date(Date.UTC(year, monthIndex, day)).getUTCDay()];
  const weekdayIdx = WEEKDAY_NAMES.indexOf(weekdayName);
  const shortWeekdayName = weekdayIdx >= 0 ? SHORT_WEEKDAYS[weekdayIdx] : weekdayName.slice(0, 3);
  const dayPeriod = (lookup.dayPeriod || 'AM').toUpperCase();
  const hour = lookup.hour || '12';
  const minute = lookup.minute || '00';
  const seconds = (lookup.second || '00').padStart(2, '0');

  return {
    year,
    monthIndex,
    monthName: MONTH_NAMES[monthIndex],
    shortMonthName: SHORT_MONTHS[monthIndex],
    day,
    weekdayName,
    shortWeekdayName,
    timeLabel: `${hour}:${minute} ${dayPeriod}`,
    seconds,
    dateInputValue: `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  };
}

export function getWeekdayForDate(year: number, monthIndex: number, day: number): string {
  const utcDate = new Date(Date.UTC(year, monthIndex, day));
  return WEEKDAY_NAMES[utcDate.getUTCDay()];
}

export function addDaysToCalendarDate(
  year: number,
  monthIndex: number,
  day: number,
  deltaDays: number,
): { year: number; monthIndex: number; day: number; weekdayName: string } {
  const utc = new Date(Date.UTC(year, monthIndex, day + deltaDays));
  const y = utc.getUTCFullYear();
  const m = utc.getUTCMonth();
  const d = utc.getUTCDate();
  return {
    year: y,
    monthIndex: m,
    day: d,
    weekdayName: WEEKDAY_NAMES[utc.getUTCDay()],
  };
}

/**
 * Builds a Monday-aligned 7-day or 14-day calendar window centered so the anchor date
 * appears in the second week when `twoWeeks` is true (matching the 2-week reference view).
 */
export function buildNepalCalendarCells(options: {
  anchorYear: number;
  anchorMonthIndex: number;
  anchorDay: number;
  weekOffset: number;
  twoWeeks: boolean;
}): { headerLabel: string; cells: CalendarDayCell[] } {
  const { anchorYear, anchorMonthIndex, anchorDay, weekOffset, twoWeeks } = options;
  const anchorUtc = new Date(Date.UTC(anchorYear, anchorMonthIndex, anchorDay));
  // Convert Sun=0..Sat=6 -> Mon=0..Sun=6
  const monOffset = (anchorUtc.getUTCDay() + 6) % 7;
  // Monday of anchor's week
  const anchorMondayUtc = new Date(
    Date.UTC(anchorYear, anchorMonthIndex, anchorDay - monOffset),
  );
  // Show previous week + anchor week for 2-week view by default, shifted by weekOffset
  const startShiftWeeks = (twoWeeks ? -1 : 0) + weekOffset;
  const startUtc = new Date(
    Date.UTC(
      anchorMondayUtc.getUTCFullYear(),
      anchorMondayUtc.getUTCMonth(),
      anchorMondayUtc.getUTCDate() + startShiftWeeks * 7,
    ),
  );

  const count = twoWeeks ? 14 : 7;
  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < count; i += 1) {
    const cellUtc = new Date(
      Date.UTC(startUtc.getUTCFullYear(), startUtc.getUTCMonth(), startUtc.getUTCDate() + i),
    );
    const y = cellUtc.getUTCFullYear();
    const m = cellUtc.getUTCMonth();
    const d = cellUtc.getUTCDate();
    cells.push({
      key: `${y}-${m + 1}-${d}`,
      year: y,
      monthIndex: m,
      day: d,
      weekdayName: WEEKDAY_NAMES[cellUtc.getUTCDay()],
      isCurrentMonth: y === anchorYear && m === anchorMonthIndex,
    });
  }

  return {
    headerLabel: `${MONTH_NAMES[anchorMonthIndex]}, ${anchorYear}`,
    cells,
  };
}
