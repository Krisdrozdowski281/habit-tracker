import { beforeEach, describe, expect, it, vi } from 'vitest';

// The store reads localStorage when it loads, so give it one before importing.
const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => void memory.set(key, value),
  removeItem: (key: string) => void memory.delete(key),
});

const { actions, emptyData, getData, normalize, subscribe } = await import('./store');
const { addDays, todayKey } = await import('./dates');

const draft = { name: 'Read', icon: 'book' as const, days: [0, 1, 2, 3, 4, 5, 6], reminder: null };

beforeEach(() => {
  actions.resetAll();
  memory.clear();
});

describe('normalize', () => {
  it('returns empty data for junk', () => {
    expect(normalize(null)).toEqual(emptyData());
    expect(normalize('nope')).toEqual(emptyData());
    expect(normalize([1, 2])).toEqual(emptyData());
  });

  it('keeps valid parts and drops broken ones', () => {
    const result = normalize({
      habits: [
        { id: 'a', name: '  Water  ', icon: 'drop', days: [6, 0, 0, 9, 'x'], reminder: '07:30', createdOn: '2026-12-01', archivedOn: null },
        { id: 'a', name: 'Duplicate id' },
        { id: 'b', name: '' },
        { id: 'c', name: 'Odd', icon: 'rocket', reminder: '25:00', createdOn: 'yesterday' },
        'not a habit',
      ],
      checks: { '2026-12-19': ['a', 'a', 'ghost', 5], 'bad-key': ['a'], '2026-12-18': 'a' },
      notes: { '2026-12-19': 'Good day', '2026-12-18': '   ', nope: 'x' },
      settings: { weekStart: 'sun', reminders: false },
    });
    expect(result.habits.map((h) => h.id)).toEqual(['a', 'c']);
    expect(result.habits[0]).toMatchObject({ name: 'Water', days: [0, 6], reminder: '07:30', createdOn: '2026-12-01' });
    expect(result.habits[1]).toMatchObject({ icon: 'star', reminder: null, createdOn: todayKey(), days: [0, 1, 2, 3, 4, 5, 6] });
    expect(result.checks).toEqual({ '2026-12-19': ['a'] });
    expect(result.notes).toEqual({ '2026-12-19': 'Good day' });
    expect(result.settings).toEqual({ weekStart: 'sun', reminders: false });
  });
});

describe('actions', () => {
  it('adds a habit, saves it and tells listeners', () => {
    const listener = vi.fn();
    const stop = subscribe(listener);
    const habit = actions.addHabit({ ...draft, name: '  Read  ' });
    stop();
    expect(habit.name).toBe('Read');
    expect(habit.createdOn).toBe(todayKey());
    expect(getData().habits).toHaveLength(1);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(JSON.parse(memory.get('habit-tracker:v1')!).habits[0].name).toBe('Read');
  });

  it('toggles a check-off on and off', () => {
    const { id } = actions.addHabit(draft);
    const today = todayKey();
    actions.toggleCheck(id, today);
    expect(getData().checks[today]).toEqual([id]);
    actions.toggleCheck(id, today);
    expect(getData().checks[today]).toBeUndefined();
  });

  it('refuses to check off a future day', () => {
    const { id } = actions.addHabit(draft);
    actions.toggleCheck(id, addDays(todayKey(), 1));
    expect(getData().checks).toEqual({});
  });

  it('pulls the start date back when an earlier day is checked off', () => {
    const { id } = actions.addHabit(draft);
    const earlier = addDays(todayKey(), -3);
    actions.toggleCheck(id, earlier);
    expect(getData().habits[0].createdOn).toBe(earlier);
  });

  it('archives without losing history, and deletes with it', () => {
    const { id } = actions.addHabit(draft);
    const today = todayKey();
    actions.toggleCheck(id, today);
    actions.archiveHabit(id);
    expect(getData().habits[0].archivedOn).toBe(today);
    expect(getData().checks[today]).toEqual([id]);
    actions.restoreHabit(id);
    expect(getData().habits[0].archivedOn).toBeNull();
    actions.deleteHabit(id);
    expect(getData().habits).toEqual([]);
    expect(getData().checks).toEqual({});
  });

  it('reorders active habits and keeps archived ones last', () => {
    const a = actions.addHabit({ ...draft, name: 'A' });
    const b = actions.addHabit({ ...draft, name: 'B' });
    const c = actions.addHabit({ ...draft, name: 'C' });
    actions.archiveHabit(b.id);
    actions.moveHabit(c.id, -1);
    expect(getData().habits.map((h) => h.name)).toEqual(['C', 'A', 'B']);
    actions.moveHabit(c.id, -1); // already first: nothing changes
    expect(getData().habits.map((h) => h.name)).toEqual(['C', 'A', 'B']);
    expect(a.id).not.toBe(c.id);
  });

  it('saves and clears notes', () => {
    actions.setNote('2026-12-19', 'Legs felt fresh');
    expect(getData().notes['2026-12-19']).toBe('Legs felt fresh');
    actions.setNote('2026-12-19', '   ');
    expect(getData().notes).toEqual({});
  });

  it('restores a backup through the same checks as saved data', () => {
    actions.addHabit(draft);
    actions.importData({ habits: [{ id: 'x', name: 'Imported', icon: 'sun' }], checks: { '2026-12-19': ['x', 'ghost'] } });
    expect(getData().habits.map((h) => h.name)).toEqual(['Imported']);
    expect(getData().checks).toEqual({ '2026-12-19': ['x'] });
  });
});
