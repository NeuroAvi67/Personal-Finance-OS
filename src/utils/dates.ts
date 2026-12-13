import {
  addDays,
  addMonths,
  addQuarters,
  addWeeks,
  addYears,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subMonths,
  subWeeks,
  subYears,
} from 'date-fns';
import type { DateRangePreset, RecurringFrequency } from '../types/finance';

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = parseISO(isoDate);
  if (!isValid(parsed)) return isoDate;
  return format(parsed, 'dd/MM/yyyy');
}

export function formatMonthYear(isoDate: string): string {
  const parsed = parseISO(isoDate);
  if (!isValid(parsed)) return isoDate;
  return format(parsed, 'MMM yyyy');
}

export function formatShortDay(isoDate: string): string {
  const parsed = parseISO(isoDate);
  if (!isValid(parsed)) return isoDate;
  return format(parsed, 'dd MMM');
}

export function getDateRangeForPreset(
  preset: DateRangePreset,
  referenceDate: Date = new Date(),
  customStart?: string,
  customEnd?: string
): { startDate: string; endDate: string } {
  const todayStr = format(referenceDate, 'yyyy-MM-dd');

  switch (preset) {
    case 'today':
      return { startDate: todayStr, endDate: todayStr };
    case 'this_week': {
      const start = startOfWeek(referenceDate, { weekStartsOn: 1 });
      const end = endOfWeek(referenceDate, { weekStartsOn: 1 });
      return {
        startDate: format(start, 'yyyy-MM-dd'),
        endDate: format(end, 'yyyy-MM-dd'),
      };
    }
    case 'this_month': {
      return {
        startDate: format(startOfMonth(referenceDate), 'yyyy-MM-dd'),
        endDate: format(endOfMonth(referenceDate), 'yyyy-MM-dd'),
      };
    }
    case 'last_month': {
      const prev = subMonths(referenceDate, 1);
      return {
        startDate: format(startOfMonth(prev), 'yyyy-MM-dd'),
        endDate: format(endOfMonth(prev), 'yyyy-MM-dd'),
      };
    }
    case 'this_year': {
      return {
        startDate: format(startOfYear(referenceDate), 'yyyy-MM-dd'),
        endDate: format(endOfYear(referenceDate), 'yyyy-MM-dd'),
      };
    }
    case 'custom': {
      const s = customStart && isValid(parseISO(customStart)) ? customStart : format(startOfMonth(referenceDate), 'yyyy-MM-dd');
      const e = customEnd && isValid(parseISO(customEnd)) ? customEnd : todayStr;
      return s <= e ? { startDate: s, endDate: e } : { startDate: e, endDate: s };
    }
  }
}

export function isDateInRange(dateISO: string, startISO: string, endISO: string): boolean {
  if (!dateISO) return false;
  return dateISO >= startISO && dateISO <= endISO;
}

export function advanceRecurringDate(dateISO: string, frequency: RecurringFrequency): string {
  const parsed = parseISO(dateISO);
  if (!isValid(parsed)) return dateISO;
  switch (frequency) {
    case 'weekly':
      return format(addWeeks(parsed, 1), 'yyyy-MM-dd');
    case 'monthly':
      return format(addMonths(parsed, 1), 'yyyy-MM-dd');
    case 'quarterly':
      return format(addQuarters(parsed, 1), 'yyyy-MM-dd');
    case 'annually':
      return format(addYears(parsed, 1), 'yyyy-MM-dd');
  }
}

export function getPreviousWeekRange(referenceDate: Date = new Date()): { startDate: string; endDate: string } {
  const prev = subWeeks(referenceDate, 1);
  return {
    startDate: format(startOfWeek(prev, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
    endDate: format(endOfWeek(prev, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
  };
}

export function getPreviousYearMonthRange(referenceDate: Date = new Date()): { startDate: string; endDate: string } {
  const prevYear = subYears(referenceDate, 1);
  return {
    startDate: format(startOfMonth(prevYear), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(prevYear), 'yyyy-MM-dd'),
  };
}

export function getDaysInRange(startISO: string, endISO: string): string[] {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  if (!isValid(start) || !isValid(end) || start > end) return [];
  const days: string[] = [];
  let current = start;
  let guard = 0;
  while (current <= end && guard < 400) {
    days.push(format(current, 'yyyy-MM-dd'));
    current = addDays(current, 1);
    guard += 1;
  }
  return days;
}
