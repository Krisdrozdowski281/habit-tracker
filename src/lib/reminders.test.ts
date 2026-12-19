import { describe, expect, it, vi } from 'vitest';

vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });

const { buildNotifications, notificationId, reminderSignature } = await import('./reminders');
import type { AppData, Habit } from './types';

function habit(id: string, patch: Partial<Habit> = {}): Habit {
  return { id, name: id, icon: 'star', days: [0, 1, 2, 3, 4, 5, 6], reminder: '21:00', createdOn: '2026-12-01', archivedOn: null, ...patch };
}

function data(habits: Habit[], reminders = true): AppData {
  return { version: 1, habits, checks: {}, notes: {}, settings: { weekStart: 'mon', reminders } };
}

describe('buildNotifications', () => {
  it('schedules one repeating notification per planned weekday', () => {
    const list = buildNotifications(data([habit('read', { days: [0, 6], reminder: '07:05' })]));
    expect(list).toHaveLength(2);
    // Monday is 2 and Sunday is 1 in the notification plugin.
    expect(list.map((n) => n.schedule?.on)).toEqual([
      { weekday: 2, hour: 7, minute: 5, second: 0 },
      { weekday: 1, hour: 7, minute: 5, second: 0 },
    ]);
    expect(list[0].title).toBe('read');
  });

  it('skips habits without a reminder, archived habits and the global off switch', () => {
    const habits = [habit('a', { reminder: null }), habit('b', { archivedOn: '2026-12-10' }), habit('c', { days: [] })];
    expect(buildNotifications(data(habits))).toEqual([]);
    expect(buildNotifications(data([habit('d')], false))).toEqual([]);
  });

  it('gives every habit and weekday its own valid id', () => {
    const list = buildNotifications(data([habit('one'), habit('two'), habit('0f8fad5b-d9cb-469f-a165-70867728950e')]));
    const ids = list.map((n) => n.id);
    expect(new Set(ids).size).toBe(21);
    expect(ids.every((id) => Number.isInteger(id) && id >= 0 && id <= 2147483647)).toBe(true);
    expect(notificationId('one', 3)).toBe(notificationId('one', 3));
  });
});

describe('reminderSignature', () => {
  it('changes only when reminders would change', () => {
    const base = data([habit('a')]);
    const sameReminders = { ...base, checks: { '2026-12-19': ['a'] }, notes: { '2026-12-19': 'hi' } };
    expect(reminderSignature(sameReminders)).toBe(reminderSignature(base));
    expect(reminderSignature(data([habit('a', { reminder: '08:00' })]))).not.toBe(reminderSignature(base));
    expect(reminderSignature(data([habit('a')], false))).not.toBe(reminderSignature(base));
  });
});
