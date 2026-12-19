import { useState } from 'react';
import { DAY_LETTERS, DAY_LONG, dayOrder } from '../lib/dates';
import { HabitIcon } from '../lib/icons';
import { ensurePermission } from '../lib/reminders';
import { actions } from '../lib/store';
import { TEMPLATES } from '../lib/templates';
import { showToast } from '../lib/toast';
import { ICON_NAMES, type Habit, type HabitDraft } from '../lib/types';
import { Sheet } from './Sheet';

interface HabitSheetProps {
  /** The habit to edit, or undefined to add a new one. */
  habit?: Habit;
  /** A template to start a new habit from. */
  preset?: HabitDraft;
  weekStart: 'mon' | 'sun';
  onClose: () => void;
}

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

export function HabitSheet({ habit, preset, weekStart, onClose }: HabitSheetProps) {
  const start = habit ?? preset;
  const [name, setName] = useState(start?.name ?? '');
  const [icon, setIcon] = useState(start?.icon ?? 'star');
  const [days, setDays] = useState<number[]>(start?.days ?? EVERY_DAY);
  const [remind, setRemind] = useState(Boolean(start?.reminder));
  const [time, setTime] = useState(start?.reminder ?? '20:00');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [tried, setTried] = useState(false);

  const nameError = !name.trim() ? 'Give the habit a name.' : '';
  const daysError = days.length === 0 ? 'Pick at least one day.' : '';

  const applyTemplate = (t: HabitDraft) => {
    setName(t.name);
    setIcon(t.icon);
    setDays(t.days);
    setRemind(Boolean(t.reminder));
    if (t.reminder) setTime(t.reminder);
  };

  const toggleDay = (day: number) => {
    setDays((current) => (current.includes(day) ? current.filter((d) => d !== day) : [...current, day].sort((a, b) => a - b)));
  };

  const save = () => {
    setTried(true);
    if (nameError || daysError) return;
    const draft: HabitDraft = { name, icon, days, reminder: remind ? time : null };
    if (habit) actions.updateHabit(habit.id, draft);
    else actions.addHabit(draft);
    if (remind) void ensurePermission();
    onClose();
  };

  return (
    <Sheet title={habit ? 'Edit habit' : 'New habit'} onClose={onClose}>
      <form
        className="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        {!habit && (
          <div className="field">
            <span className="field-label" id="templates-label">
              Quick start
            </span>
            <div className="chips" role="group" aria-labelledby="templates-label">
              {TEMPLATES.map((t) => (
                <button key={t.name} type="button" className={`chip${t.name === name ? ' is-on' : ''}`} onClick={() => applyTemplate(t)}>
                  <HabitIcon name={t.icon} size={16} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="habit-name">
            Name
          </label>
          <input
            id="habit-name"
            className="input"
            type="text"
            value={name}
            maxLength={60}
            placeholder="e.g. Stretch for 5 minutes"
            autoComplete="off"
            aria-invalid={tried && Boolean(nameError)}
            aria-describedby={tried && nameError ? 'habit-name-error' : undefined}
            onChange={(event) => setName(event.target.value)}
          />
          {tried && nameError && (
            <p className="field-error" id="habit-name-error">
              {nameError}
            </p>
          )}
        </div>

        <div className="field">
          <span className="field-label" id="icon-label">
            Icon
          </span>
          <div className="icon-grid" role="group" aria-labelledby="icon-label">
            {ICON_NAMES.map((n) => (
              <button
                key={n}
                type="button"
                className={`icon-pick${n === icon ? ' is-on' : ''}`}
                aria-label={n}
                aria-pressed={n === icon}
                onClick={() => setIcon(n)}
              >
                <HabitIcon name={n} />
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label" id="days-label">
            Repeat on
          </span>
          <div className="day-picks" role="group" aria-labelledby="days-label">
            {dayOrder(weekStart).map((day) => (
              <button
                key={day}
                type="button"
                className={`day-pick${days.includes(day) ? ' is-on' : ''}`}
                aria-label={DAY_LONG[day]}
                aria-pressed={days.includes(day)}
                onClick={() => toggleDay(day)}
              >
                {DAY_LETTERS[day]}
              </button>
            ))}
          </div>
          <div className="quick-row">
            <button type="button" className="link-btn" onClick={() => setDays(EVERY_DAY)}>
              Every day
            </button>
            <button type="button" className="link-btn" onClick={() => setDays([0, 1, 2, 3, 4])}>
              Weekdays
            </button>
            <button type="button" className="link-btn" onClick={() => setDays([5, 6])}>
              Weekends
            </button>
          </div>
          {tried && daysError && <p className="field-error">{daysError}</p>}
        </div>

        <div className="field">
          <label className="switch-row">
            <span className="field-label">Reminder</span>
            <input type="checkbox" className="switch" checked={remind} onChange={(event) => setRemind(event.target.checked)} />
          </label>
          {remind && (
            <>
              <label className="visually-hidden" htmlFor="habit-time">
                Reminder time
              </label>
              <input id="habit-time" className="input" type="time" value={time} onChange={(event) => setTime(event.target.value || '20:00')} />
            </>
          )}
        </div>

        <button type="submit" className="btn btn-primary">
          {habit ? 'Save changes' : 'Add habit'}
        </button>

        {habit && (
          <div className="danger-row">
            {habit.archivedOn ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  actions.restoreHabit(habit.id);
                  onClose();
                }}
              >
                Restore habit
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  actions.archiveHabit(habit.id);
                  showToast(`Archived "${habit.name}". Its history is kept.`);
                  onClose();
                }}
              >
                Archive
              </button>
            )}
            {confirmDelete ? (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  actions.deleteHabit(habit.id);
                  onClose();
                }}
              >
                Delete with history
              </button>
            ) : (
              <button type="button" className="btn btn-ghost is-danger" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            )}
          </div>
        )}
        {habit && confirmDelete && <p className="field-hint">Deleting removes this habit and all its check-offs for good. Archive keeps the history.</p>}
      </form>
    </Sheet>
  );
}
