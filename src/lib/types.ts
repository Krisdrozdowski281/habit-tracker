export const ICON_NAMES = [
  'drop', 'book', 'pulse', 'moon', 'sun', 'leaf', 'dumbbell', 'pen',
  'heart', 'cup', 'walk', 'music', 'star', 'code', 'brush', 'ban',
] as const;

export type IconName = (typeof ICON_NAMES)[number];

/** Weekday index used across the app: 0 = Monday ... 6 = Sunday. */
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Habit {
  id: string;
  name: string;
  icon: IconName;
  /** Weekdays the habit is planned for. 0 = Monday ... 6 = Sunday. */
  days: number[];
  /** Reminder time as "HH:MM" (24 hour), or null for no reminder. */
  reminder: string | null;
  /** Date key (YYYY-MM-DD) from which the habit counts in stats. */
  createdOn: string;
  /** Date key from which the habit is archived, or null while active. */
  archivedOn: string | null;
}

export interface Settings {
  weekStart: 'mon' | 'sun';
  reminders: boolean;
}

export interface AppData {
  version: 1;
  habits: Habit[];
  /** Date key -> ids of the habits checked off that day. */
  checks: Record<string, string[]>;
  /** Date key -> journal note for that day. */
  notes: Record<string, string>;
  settings: Settings;
}

export type HabitDraft = Pick<Habit, 'name' | 'icon' | 'days' | 'reminder'>;
