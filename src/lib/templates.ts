import type { HabitDraft } from './types';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

/** Quick starts offered when adding a habit. */
export const TEMPLATES: HabitDraft[] = [
  { name: 'Drink 2 L of water', icon: 'drop', days: EVERY_DAY, reminder: null },
  { name: 'Read 20 pages', icon: 'book', days: EVERY_DAY, reminder: '21:00' },
  { name: 'Run or walk', icon: 'pulse', days: [0, 2, 5], reminder: null },
  { name: 'Bed by 23:00', icon: 'moon', days: EVERY_DAY, reminder: '22:30' },
  { name: 'Meditate 10 min', icon: 'leaf', days: EVERY_DAY, reminder: '07:30' },
  { name: 'Workout', icon: 'dumbbell', days: [0, 2, 4], reminder: null },
  { name: 'Write a journal entry', icon: 'pen', days: EVERY_DAY, reminder: '21:30' },
  { name: '10,000 steps', icon: 'walk', days: EVERY_DAY, reminder: null },
  { name: 'No sugar', icon: 'ban', days: EVERY_DAY, reminder: null },
  { name: 'Practice an instrument', icon: 'music', days: [1, 3, 5], reminder: null },
];
