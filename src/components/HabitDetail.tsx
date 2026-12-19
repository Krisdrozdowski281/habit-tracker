import { useState } from 'react';
import { DAY_LETTERS, addDays, addMonths, dayOrder, daysInMonth, describeDays, formatFull, formatMonth, startOfMonth, weekdayIndex } from '../lib/dates';
import { HabitIcon, Icon } from '../lib/icons';
import { habitBestStreak, habitRate, habitStreak, isDone, isPlanned, percent, windowStart } from '../lib/stats';
import { actions } from '../lib/store';
import type { AppData, Habit } from '../lib/types';
import { Sheet } from './Sheet';

interface HabitDetailProps {
  data: AppData;
  habit: Habit;
  today: string;
  onEdit: () => void;
  onClose: () => void;
}

/** One habit's streaks and a month calendar where past days can be ticked. */
export function HabitDetail({ data, habit, today, onEdit, onClose }: HabitDetailProps) {
  const [month, setMonth] = useState(startOfMonth(today));
  const order = dayOrder(data.settings.weekStart);
  const lead = order.indexOf(weekdayIndex(month));
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => addDays(month, i));
  const rate = habitRate(data, habit, windowStart(data, today, 30), today);
  const total = Object.values(data.checks).filter((list) => list.includes(habit.id)).length;

  return (
    <Sheet title={habit.name} onClose={onClose}>
      <div className="detail-meta">
        <span className="manage-icon">
          <HabitIcon name={habit.icon} size={20} />
        </span>
        <span>
          {describeDays(habit.days)}
          {habit.reminder ? ` · reminder ${habit.reminder}` : ''}
        </span>
      </div>

      <div className="tiles is-three">
        <div className="tile is-lime">
          <span className="tile-value">{habitStreak(data, habit, today)}</span>
          <span className="tile-label">Current streak</span>
        </div>
        <div className="tile">
          <span className="tile-value">{habitBestStreak(data, habit, today)}</span>
          <span className="tile-label">Best streak</span>
        </div>
        <div className="tile">
          <span className="tile-value">{percent(rate.ratio)}</span>
          <span className="tile-label">Last 30 days</span>
        </div>
      </div>

      <div className="cal">
        <div className="cal-head">
          <button type="button" className="icon-btn is-small" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>
            <Icon name="left" size={18} />
          </button>
          <span className="cal-title" aria-live="polite">
            {formatMonth(month)}
          </span>
          <button
            type="button"
            className="icon-btn is-small"
            aria-label="Next month"
            disabled={addMonths(month, 1) > today}
            onClick={() => setMonth(addMonths(month, 1))}
          >
            <Icon name="right" size={18} />
          </button>
        </div>
        <div className="cal-grid" aria-hidden="true">
          {order.map((d) => (
            <span key={d} className="cal-dow">
              {DAY_LETTERS[d]}
            </span>
          ))}
        </div>
        <div className="cal-grid">
          {Array.from({ length: lead }, (_, i) => (
            <span key={`lead-${i}`} />
          ))}
          {days.map((key) => {
            const done = isDone(data, habit.id, key);
            const planned = isPlanned(habit, key);
            const future = key > today;
            return (
              <button
                key={key}
                type="button"
                className={`cal-day${done ? ' is-done' : ''}${planned ? '' : ' is-off'}${key === today ? ' is-today' : ''}`}
                aria-label={`${formatFull(key)}${done ? ', done' : planned ? ', not done' : ', not planned'}`}
                aria-pressed={done}
                disabled={future || (!planned && !done)}
                onClick={() => actions.toggleCheck(habit.id, key)}
              >
                {Number(key.slice(8))}
              </button>
            );
          })}
        </div>
      </div>
      <p className="field-hint">
        {total} check-in{total === 1 ? '' : 's'} in total. Tap a past day to fix a missed tick.
      </p>

      <button type="button" className="btn btn-ghost" onClick={onEdit}>
        Edit habit
      </button>
    </Sheet>
  );
}
