import { useSyncExternalStore } from 'react';
import { isDateKey, todayKey } from './dates';
import { ICON_NAMES, type AppData, type Habit, type HabitDraft, type IconName, type Settings } from './types';

const STORAGE_KEY = 'habit-tracker:v1';

export function emptyData(): AppData {
  return { version: 1, habits: [], checks: {}, notes: {}, settings: { weekStart: 'mon', reminders: true } };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function isReminderTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function cleanDays(value: unknown): number[] {
  if (!Array.isArray(value)) return [0, 1, 2, 3, 4, 5, 6];
  const days = value.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6);
  return [...new Set(days)].sort((a, b) => a - b);
}

/**
 * Turn anything (saved data, an imported backup) into valid app data.
 * Unknown or broken parts are dropped instead of trusted.
 */
export function normalize(raw: unknown): AppData {
  const data = emptyData();
  if (!isRecord(raw)) return data;

  const seen = new Set<string>();
  if (Array.isArray(raw.habits)) {
    for (const h of raw.habits) {
      if (!isRecord(h) || typeof h.id !== 'string' || !h.id || seen.has(h.id)) continue;
      const name = typeof h.name === 'string' ? h.name.trim().slice(0, 60) : '';
      if (!name) continue;
      seen.add(h.id);
      data.habits.push({
        id: h.id,
        name,
        icon: ICON_NAMES.includes(h.icon as IconName) ? (h.icon as IconName) : 'star',
        days: cleanDays(h.days),
        reminder: isReminderTime(h.reminder) ? h.reminder : null,
        createdOn: isDateKey(h.createdOn) ? h.createdOn : todayKey(),
        archivedOn: isDateKey(h.archivedOn) ? h.archivedOn : null,
      });
    }
  }

  if (isRecord(raw.checks)) {
    for (const [key, list] of Object.entries(raw.checks)) {
      if (!isDateKey(key) || !Array.isArray(list)) continue;
      const ids = [...new Set(list.filter((id): id is string => typeof id === 'string' && seen.has(id)))];
      if (ids.length) data.checks[key] = ids;
    }
  }

  if (isRecord(raw.notes)) {
    for (const [key, text] of Object.entries(raw.notes)) {
      if (isDateKey(key) && typeof text === 'string' && text.trim()) data.notes[key] = text.slice(0, 5000);
    }
  }

  if (isRecord(raw.settings)) {
    if (raw.settings.weekStart === 'sun') data.settings.weekStart = 'sun';
    if (raw.settings.reminders === false) data.settings.reminders = false;
  }
  return data;
}

function load(): AppData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? normalize(JSON.parse(saved)) : emptyData();
  } catch {
    return emptyData();
  }
}

let data: AppData = load();
const listeners = new Set<() => void>();

function commit(next: AppData) {
  data = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or blocked (private mode). The app keeps working in memory.
  }
  listeners.forEach((l) => l());
}

export function getData(): AppData {
  return data;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useData(): AppData {
  return useSyncExternalStore(subscribe, getData);
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cleanDraft(draft: HabitDraft): HabitDraft {
  return {
    name: draft.name.trim().slice(0, 60),
    icon: draft.icon,
    days: cleanDays(draft.days),
    reminder: isReminderTime(draft.reminder) ? draft.reminder : null,
  };
}

export const actions = {
  addHabit(draft: HabitDraft): Habit {
    const habit: Habit = { id: newId(), ...cleanDraft(draft), createdOn: todayKey(), archivedOn: null };
    commit({ ...data, habits: [...data.habits, habit] });
    return habit;
  },

  updateHabit(id: string, draft: HabitDraft) {
    commit({ ...data, habits: data.habits.map((h) => (h.id === id ? { ...h, ...cleanDraft(draft) } : h)) });
  },

  /** Archiving keeps the history; the habit stops appearing from today on. */
  archiveHabit(id: string) {
    commit({ ...data, habits: data.habits.map((h) => (h.id === id ? { ...h, archivedOn: todayKey() } : h)) });
  },

  restoreHabit(id: string) {
    commit({ ...data, habits: data.habits.map((h) => (h.id === id ? { ...h, archivedOn: null } : h)) });
  },

  deleteHabit(id: string) {
    const checks: AppData['checks'] = {};
    for (const [key, list] of Object.entries(data.checks)) {
      const rest = list.filter((x) => x !== id);
      if (rest.length) checks[key] = rest;
    }
    commit({ ...data, habits: data.habits.filter((h) => h.id !== id), checks });
  },

  moveHabit(id: string, direction: -1 | 1) {
    const active = data.habits.filter((h) => !h.archivedOn);
    const from = active.findIndex((h) => h.id === id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= active.length) return;
    [active[from], active[to]] = [active[to], active[from]];
    commit({ ...data, habits: [...active, ...data.habits.filter((h) => h.archivedOn)] });
  },

  toggleCheck(id: string, key: string) {
    if (key > todayKey()) return;
    const list = data.checks[key] ?? [];
    const checked = list.includes(id);
    const next = checked ? list.filter((x) => x !== id) : [...list, id];
    const checks = { ...data.checks };
    if (next.length) checks[key] = next;
    else delete checks[key];
    // Checking off a day before the habit existed pulls its start date back, so the day counts.
    const habits = checked ? data.habits : data.habits.map((h) => (h.id === id && key < h.createdOn ? { ...h, createdOn: key } : h));
    commit({ ...data, habits, checks });
  },

  setNote(key: string, text: string) {
    const notes = { ...data.notes };
    if (text.trim()) notes[key] = text.slice(0, 5000);
    else delete notes[key];
    commit({ ...data, notes });
  },

  updateSettings(patch: Partial<Settings>) {
    commit({ ...data, settings: { ...data.settings, ...patch } });
  },

  importData(raw: unknown) {
    commit(normalize(raw));
  },

  resetAll() {
    commit(emptyData());
  },
};

/** Test helper: replace the in-memory data without touching the listeners. */
export function __setDataForTests(next: AppData) {
  data = next;
}
