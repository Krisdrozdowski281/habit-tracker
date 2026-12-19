import { describe, expect, it } from 'vitest';
import { addDays, addMonths, dateKey, daysBetween, daysInMonth, describeDays, isDateKey, startOfWeek, weekKeys, weekdayIndex } from './dates';

describe('date keys', () => {
  it('formats local dates as YYYY-MM-DD', () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dateKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });

  it('accepts real dates only', () => {
    expect(isDateKey('2026-12-19')).toBe(true);
    expect(isDateKey('2026-02-30')).toBe(false);
    expect(isDateKey('2026-1-5')).toBe(false);
    expect(isDateKey(20261219)).toBe(false);
  });

  it('adds days across month, year and leap day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-19', 0)).toBe('2026-12-19');
  });

  it('counts days across a daylight saving change', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(daysBetween('2026-12-19', '2026-12-12')).toBe(-7);
  });
});

describe('weeks', () => {
  it('uses Monday as weekday 0', () => {
    expect(weekdayIndex('2026-12-14')).toBe(0); // Monday
    expect(weekdayIndex('2026-12-19')).toBe(5); // Saturday
    expect(weekdayIndex('2026-12-20')).toBe(6); // Sunday
  });

  it('finds the start of the week for either setting', () => {
    expect(startOfWeek('2026-12-19', 'mon')).toBe('2026-12-14');
    expect(startOfWeek('2026-12-19', 'sun')).toBe('2026-12-13');
    expect(startOfWeek('2026-12-20', 'mon')).toBe('2026-12-14');
    expect(startOfWeek('2026-12-20', 'sun')).toBe('2026-12-20');
    expect(startOfWeek('2026-12-14', 'mon')).toBe('2026-12-14');
  });

  it('lists the seven days of a week', () => {
    expect(weekKeys('2026-12-19', 'mon')).toEqual([
      '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20',
    ]);
  });
});

describe('months', () => {
  it('moves by month and knows month lengths', () => {
    expect(addMonths('2026-12-19', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01-31', -1)).toBe('2025-12-01');
    expect(daysInMonth('2026-02-10')).toBe(28);
    expect(daysInMonth('2028-02-10')).toBe(29);
  });
});

describe('describeDays', () => {
  it('names common schedules', () => {
    expect(describeDays([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
    expect(describeDays([4, 0, 2, 1, 3])).toBe('Weekdays');
    expect(describeDays([5, 6])).toBe('Weekends');
    expect(describeDays([0, 2, 5])).toBe('Mon, Wed, Sat');
    expect(describeDays([])).toBe('No days');
  });
});
