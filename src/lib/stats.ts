import { addDays, daysBetween, startOfWeek, weekKeys, weekdayIndex } from './dates';
import type { AppData, Habit } from './types';

/** A habit is offered on a day when it is planned for that weekday and not archived yet. */
export function isPlanned(habit: Habit, key: string): boolean {
  if (habit.archivedOn && key >= habit.archivedOn) return false;
  return habit.days.includes(weekdayIndex(key));
}

/** A habit counts in stats from the day it was created (or first checked off). */
export function isScheduled(habit: Habit, key: string): boolean {
  return key >= habit.createdOn && isPlanned(habit, key);
}

export function isDone(data: AppData, habitId: string, key: string): boolean {
  return data.checks[key]?.includes(habitId) ?? false;
}

export interface DayProgress {
  key: string;
  total: number;
  done: number;
  /** done / total, or null when nothing was scheduled. */
  ratio: number | null;
}

export function dayProgress(data: AppData, key: string): DayProgress {
  let total = 0;
  let done = 0;
  for (const habit of data.habits) {
    if (!isScheduled(habit, key)) continue;
    total++;
    if (isDone(data, habit.id, key)) done++;
  }
  return { key, total, done, ratio: total ? done / total : null };
}

/** Habits to show on the Today screen for a given day, including ones that can be backfilled. */
export function habitsForDay(data: AppData, key: string): Habit[] {
  return data.habits.filter((h) => isPlanned(h, key));
}

export function firstDay(data: AppData): string | null {
  let first: string | null = null;
  for (const h of data.habits) if (!first || h.createdOn < first) first = h.createdOn;
  return first;
}

/** Current streak for one habit: scheduled days done in a row. An unfinished today does not break it. */
export function habitStreak(data: AppData, habit: Habit, today: string): number {
  let streak = 0;
  for (let key = today; key >= habit.createdOn; key = addDays(key, -1)) {
    if (!isScheduled(habit, key)) continue;
    if (isDone(data, habit.id, key)) streak++;
    else if (key !== today) break;
  }
  return streak;
}

export function habitBestStreak(data: AppData, habit: Habit, today: string): number {
  let best = 0;
  let run = 0;
  for (let key = habit.createdOn; key <= today; key = addDays(key, 1)) {
    if (!isScheduled(habit, key)) continue;
    if (isDone(data, habit.id, key)) {
      run++;
      if (run > best) best = run;
    } else if (key !== today) {
      run = 0;
    }
  }
  return best;
}

/**
 * Overall streak: days in a row on which every scheduled habit was done.
 * Days with nothing scheduled are skipped, and an unfinished today does not break it.
 */
export function overallStreak(data: AppData, today: string): number {
  const first = firstDay(data);
  if (!first) return 0;
  let streak = 0;
  for (let key = today; key >= first; key = addDays(key, -1)) {
    const p = dayProgress(data, key);
    if (p.total === 0) continue;
    if (p.done === p.total) streak++;
    else if (key !== today) break;
  }
  return streak;
}

export function bestOverallStreak(data: AppData, today: string): number {
  const first = firstDay(data);
  if (!first) return 0;
  let best = 0;
  let run = 0;
  for (let key = first; key <= today; key = addDays(key, 1)) {
    const p = dayProgress(data, key);
    if (p.total === 0) continue;
    if (p.done === p.total) {
      run++;
      if (run > best) best = run;
    } else if (key !== today) {
      run = 0;
    }
  }
  return best;
}

export interface Rate {
  done: number;
  total: number;
  /** done / total, or null when nothing was scheduled in the range. */
  ratio: number | null;
}

function toRate(done: number, total: number): Rate {
  return { done, total, ratio: total ? done / total : null };
}

/** Completion over an inclusive date range. */
export function completionRate(data: AppData, from: string, to: string): Rate {
  let done = 0;
  let total = 0;
  for (let key = from; key <= to; key = addDays(key, 1)) {
    const p = dayProgress(data, key);
    done += p.done;
    total += p.total;
  }
  return toRate(done, total);
}

export function habitRate(data: AppData, habit: Habit, from: string, to: string): Rate {
  let done = 0;
  let total = 0;
  for (let key = from; key <= to; key = addDays(key, 1)) {
    if (!isScheduled(habit, key)) continue;
    total++;
    if (isDone(data, habit.id, key)) done++;
  }
  return toRate(done, total);
}

export function totalCheckIns(data: AppData): number {
  const ids = new Set(data.habits.map((h) => h.id));
  let n = 0;
  for (const list of Object.values(data.checks)) for (const id of list) if (ids.has(id)) n++;
  return n;
}

export interface WeekBar extends DayProgress {
  weekday: number;
  isToday: boolean;
  isFuture: boolean;
}

export function weekBars(data: AppData, key: string, today: string, weekStart: 'mon' | 'sun'): WeekBar[] {
  return weekKeys(key, weekStart).map((k) => ({
    ...dayProgress(data, k),
    weekday: weekdayIndex(k),
    isToday: k === today,
    isFuture: k > today,
  }));
}

export interface HeatCell {
  key: string;
  /** null for days in the future or with nothing scheduled. */
  ratio: number | null;
  isFuture: boolean;
}

/** Columns of 7 days ending with the week that contains `today`. */
export function heatmap(data: AppData, today: string, weeks: number, weekStart: 'mon' | 'sun'): HeatCell[][] {
  const start = addDays(startOfWeek(today, weekStart), -7 * (weeks - 1));
  const columns: HeatCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const key = addDays(start, w * 7 + d);
      const isFuture = key > today;
      col.push({ key, ratio: isFuture ? null : dayProgress(data, key).ratio, isFuture });
    }
    columns.push(col);
  }
  return columns;
}

/** Completion per weekday (index 0 = Monday) over an inclusive range. */
export function weekdayRates(data: AppData, from: string, to: string): Rate[] {
  const done = Array<number>(7).fill(0);
  const total = Array<number>(7).fill(0);
  for (let key = from; key <= to; key = addDays(key, 1)) {
    const p = dayProgress(data, key);
    const i = weekdayIndex(key);
    done[i] += p.done;
    total[i] += p.total;
  }
  return done.map((d, i) => toRate(d, total[i]));
}

/** Start of a look-back window of `days` days ending today, clipped to the first tracked day. */
export function windowStart(data: AppData, today: string, days: number): string {
  const from = addDays(today, -(days - 1));
  const first = firstDay(data);
  return first && first > from ? first : from;
}

export function daysTracked(data: AppData, today: string): number {
  const first = firstDay(data);
  return first ? Math.max(1, daysBetween(first, today) + 1) : 0;
}

export function percent(ratio: number | null): string {
  return ratio === null ? '–' : `${Math.round(ratio * 100)}%`;
}
