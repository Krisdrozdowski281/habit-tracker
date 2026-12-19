import { describe, expect, it } from 'vitest';
import {
  bestOverallStreak,
  completionRate,
  dayProgress,
  habitBestStreak,
  habitRate,
  habitStreak,
  habitsForDay,
  heatmap,
  overallStreak,
  totalCheckIns,
  weekBars,
  weekdayRates,
  windowStart,
} from './stats';
import type { AppData, Habit } from './types';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

function habit(id: string, patch: Partial<Habit> = {}): Habit {
  return { id, name: id, icon: 'star', days: EVERY_DAY, reminder: null, createdOn: '2026-12-01', archivedOn: null, ...patch };
}

function data(habits: Habit[], checks: Record<string, string[]> = {}): AppData {
  return { version: 1, habits, checks, notes: {}, settings: { weekStart: 'mon', reminders: true } };
}

// 2026-12-14 is a Monday; 2026-12-19 is a Saturday.
const TODAY = '2026-12-19';

describe('dayProgress', () => {
  it('counts only habits scheduled that day', () => {
    const d = data(
      [habit('water'), habit('run', { days: [0, 2, 5] }), habit('old', { archivedOn: '2026-12-10' }), habit('new', { createdOn: '2026-12-19' })],
      { '2026-12-15': ['water', 'run'], '2026-12-19': ['water'] },
    );
    // Tuesday: run is not planned, "new" does not exist yet, "old" is archived.
    expect(dayProgress(d, '2026-12-15')).toMatchObject({ total: 1, done: 1, ratio: 1 });
    // Saturday: water, run and new are scheduled.
    expect(dayProgress(d, TODAY)).toMatchObject({ total: 3, done: 1 });
    // Before anything existed.
    expect(dayProgress(d, '2026-11-01')).toMatchObject({ total: 0, done: 0, ratio: null });
  });

  it('still counts an archived habit on days before it was archived', () => {
    const d = data([habit('old', { archivedOn: '2026-12-10' })], { '2026-12-09': ['old'] });
    expect(dayProgress(d, '2026-12-09')).toMatchObject({ total: 1, done: 1 });
    expect(dayProgress(d, '2026-12-10').total).toBe(0);
  });
});

describe('habitsForDay', () => {
  it('offers habits on earlier days so they can be backfilled', () => {
    const d = data([habit('new', { createdOn: TODAY }), habit('gone', { archivedOn: '2026-12-18' })]);
    expect(habitsForDay(d, '2026-12-17').map((h) => h.id)).toEqual(['new', 'gone']);
    expect(habitsForDay(d, TODAY).map((h) => h.id)).toEqual(['new']);
  });
});

describe('habit streaks', () => {
  it('is zero with no check-offs', () => {
    expect(habitStreak(data([habit('a')]), habit('a'), TODAY)).toBe(0);
  });

  it('counts consecutive done days up to today', () => {
    const h = habit('a');
    const d = data([h], { '2026-12-17': ['a'], '2026-12-18': ['a'], '2026-12-19': ['a'] });
    expect(habitStreak(d, h, TODAY)).toBe(3);
  });

  it('does not break when today is not done yet', () => {
    const h = habit('a');
    const d = data([h], { '2026-12-17': ['a'], '2026-12-18': ['a'] });
    expect(habitStreak(d, h, TODAY)).toBe(2);
  });

  it('breaks on a missed scheduled day', () => {
    const h = habit('a');
    const d = data([h], { '2026-12-15': ['a'], '2026-12-16': ['a'], '2026-12-18': ['a'], '2026-12-19': ['a'] });
    expect(habitStreak(d, h, TODAY)).toBe(2);
    expect(habitBestStreak(d, h, TODAY)).toBe(2);
  });

  it('skips days the habit is not planned for', () => {
    // Mon, Wed, Sat habit done on each planned day across two weeks.
    const h = habit('run', { days: [0, 2, 5] });
    const d = data([h], {
      '2026-12-07': ['run'], '2026-12-09': ['run'], '2026-12-12': ['run'],
      '2026-12-14': ['run'], '2026-12-16': ['run'], '2026-12-19': ['run'],
    });
    expect(habitStreak(d, h, TODAY)).toBe(6);
  });

  it('does not count days before the habit was created', () => {
    const h = habit('a', { createdOn: '2026-12-18' });
    const d = data([h], { '2026-12-16': ['a'], '2026-12-17': ['a'], '2026-12-18': ['a'], '2026-12-19': ['a'] });
    expect(habitStreak(d, h, TODAY)).toBe(2);
  });

  it('remembers the best streak after it is broken', () => {
    const h = habit('a');
    const d = data([h], {
      '2026-12-02': ['a'], '2026-12-03': ['a'], '2026-12-04': ['a'], '2026-12-05': ['a'],
      '2026-12-18': ['a'],
    });
    expect(habitBestStreak(d, h, TODAY)).toBe(4);
    expect(habitStreak(d, h, TODAY)).toBe(1);
  });
});

describe('overall streak', () => {
  it('is zero without habits', () => {
    expect(overallStreak(data([]), TODAY)).toBe(0);
    expect(bestOverallStreak(data([]), TODAY)).toBe(0);
  });

  it('needs every scheduled habit done on a day', () => {
    const d = data([habit('a'), habit('b')], {
      '2026-12-16': ['a', 'b'],
      '2026-12-17': ['a'],
      '2026-12-18': ['a', 'b'],
      '2026-12-19': ['a', 'b'],
    });
    expect(overallStreak(d, TODAY)).toBe(2);
  });

  it('keeps yesterday’s streak while today is unfinished', () => {
    const d = data([habit('a'), habit('b')], { '2026-12-17': ['a', 'b'], '2026-12-18': ['a', 'b'], '2026-12-19': ['a'] });
    expect(overallStreak(d, TODAY)).toBe(2);
  });

  it('skips days with nothing scheduled', () => {
    // Weekday-only habit: the weekend between two full weeks does not break the streak.
    const h = habit('work', { days: [0, 1, 2, 3, 4], createdOn: '2026-12-07' });
    const checks: Record<string, string[]> = {};
    for (const day of ['07', '08', '09', '10', '11', '14', '15', '16', '17', '18']) checks[`2026-12-${day}`] = ['work'];
    const d = data([h], checks);
    expect(overallStreak(d, TODAY)).toBe(10);
    expect(bestOverallStreak(d, TODAY)).toBe(10);
  });
});

describe('rates', () => {
  it('computes completion over a range', () => {
    const d = data([habit('a'), habit('b')], { '2026-12-18': ['a', 'b'], '2026-12-19': ['a'] });
    expect(completionRate(d, '2026-12-18', TODAY)).toEqual({ done: 3, total: 4, ratio: 0.75 });
    expect(habitRate(d, d.habits[1], '2026-12-18', TODAY)).toEqual({ done: 1, total: 2, ratio: 0.5 });
  });

  it('returns a null ratio when nothing was scheduled', () => {
    expect(completionRate(data([]), '2026-12-01', TODAY).ratio).toBeNull();
  });

  it('ignores check-offs of deleted habits', () => {
    const d = data([habit('a')], { '2026-12-19': ['a', 'ghost'] });
    expect(totalCheckIns(d)).toBe(1);
  });

  it('clips the look-back window to the first tracked day', () => {
    const d = data([habit('a', { createdOn: '2026-12-10' })]);
    expect(windowStart(d, TODAY, 30)).toBe('2026-12-10');
    expect(windowStart(d, TODAY, 5)).toBe('2026-12-15');
  });

  it('groups completion by weekday', () => {
    const d = data([habit('a', { createdOn: '2026-12-14' })], { '2026-12-14': ['a'], '2026-12-15': ['a'] });
    const rates = weekdayRates(d, '2026-12-14', TODAY);
    expect(rates[0].ratio).toBe(1); // Monday
    expect(rates[2].ratio).toBe(0); // Wednesday
    expect(rates[6].ratio).toBeNull(); // Sunday is not in the range
  });
});

describe('charts', () => {
  const d = data([habit('a', { createdOn: '2026-12-14' })], { '2026-12-14': ['a'], '2026-12-19': ['a'] });

  it('builds seven bars with today and future days marked', () => {
    const bars = weekBars(d, TODAY, TODAY, 'mon');
    expect(bars).toHaveLength(7);
    expect(bars[0]).toMatchObject({ key: '2026-12-14', ratio: 1, weekday: 0 });
    expect(bars[5]).toMatchObject({ isToday: true, ratio: 1 });
    expect(bars[6]).toMatchObject({ isFuture: true });
  });

  it('builds a heatmap that ends with the current week', () => {
    const columns = heatmap(d, TODAY, 4, 'mon');
    expect(columns).toHaveLength(4);
    expect(columns.every((col) => col.length === 7)).toBe(true);
    const last = columns[3];
    expect(last[0]).toMatchObject({ key: '2026-12-14', ratio: 1 });
    expect(last[1]).toMatchObject({ key: '2026-12-15', ratio: 0 });
    expect(last[6]).toMatchObject({ key: '2026-12-20', isFuture: true, ratio: null });
    expect(columns[0][0].ratio).toBeNull(); // before the habit existed
  });

  it('starts heatmap weeks on Sunday when asked', () => {
    const columns = heatmap(d, TODAY, 2, 'sun');
    expect(columns[1][0].key).toBe('2026-12-13');
  });
});
