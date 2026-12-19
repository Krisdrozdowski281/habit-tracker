import { useEffect, useState } from 'react';
import { WeekBars } from '../components/Charts';
import { DAY_LETTERS, DAY_LONG, describeDays, formatLong, weekKeys, weekdayIndex } from '../lib/dates';
import { Flame, HabitIcon, Icon } from '../lib/icons';
import { completionRate, dayProgress, habitStreak, habitsForDay, isDone, overallStreak, percent, weekBars } from '../lib/stats';
import { actions } from '../lib/store';
import { TEMPLATES } from '../lib/templates';
import type { AppData, Habit, HabitDraft } from '../lib/types';

interface TodayProps {
  data: AppData;
  today: string;
  onAdd: (preset?: HabitDraft) => void;
  onManage: () => void;
  onReminders: () => void;
}

function headline(hasHabits: boolean, isToday: boolean, done: number, total: number): string {
  if (!hasHabits) return 'Start a streak';
  if (!isToday) return 'Looking back';
  if (total === 0) return 'Nothing planned';
  if (done === total) return 'All done today';
  if (done === 0) return "Let's get started";
  return 'Keep it going';
}

function cardMeta(data: AppData, habit: Habit, today: string): string {
  const streak = habitStreak(data, habit, today);
  const days = describeDays(habit.days).replace('Every day', 'Daily');
  if (streak >= 2) return `${days} · ${streak} days`;
  if (habit.reminder) return `${days} · ${habit.reminder}`;
  return days;
}

export function Today({ data, today, onAdd, onManage, onReminders }: TodayProps) {
  const [selected, setSelected] = useState(today);
  // When the date rolls over while the app is open, follow it.
  useEffect(() => setSelected(today), [today]);

  const day = selected > today ? today : selected;
  const isToday = day === today;
  const { weekStart } = data.settings;
  const habits = habitsForDay(data, day);
  const done = habits.filter((h) => isDone(data, h.id, day)).length;
  const total = habits.length;
  const streak = overallStreak(data, today);
  const week = weekKeys(day, weekStart);
  const bars = weekBars(data, day, today, weekStart);
  const weekEnd = week[6] < today ? week[6] : today;
  const weekRate = completionRate(data, week[0], weekEnd);
  const hasHabits = data.habits.some((h) => !h.archivedOn);

  return (
    <div className="screen">
      <header className="top">
        <div>
          <p className="eyebrow">{formatLong(day)}</p>
          <h1>{headline(hasHabits, isToday, done, total)}</h1>
        </div>
        <button type="button" className="icon-btn" aria-label="Reminders" onClick={onReminders}>
          <Icon name="bell" size={20} />
        </button>
      </header>

      <section className="hero" aria-label="Streak and week">
        <div className="hero-top">
          <div className="hero-streak">
            <span className="hero-number">{streak}</span>
            <span className="hero-unit">
              day
              <br />
              streak
            </span>
          </div>
          <span className="hero-flame">
            <Flame />
          </span>
        </div>

        <div className="week" role="group" aria-label="Pick a day">
          {week.map((key) => {
            const p = dayProgress(data, key);
            const future = key > today;
            const state = future ? 'future' : p.total > 0 && p.done === p.total ? 'full' : p.done > 0 ? 'part' : 'none';
            const index = weekdayIndex(key);
            return (
              <button
                key={key}
                type="button"
                className={`week-day is-${state}${key === day ? ' is-selected' : ''}${key === today ? ' is-today' : ''}`}
                aria-label={`${DAY_LONG[index]}${key === today ? ', today' : ''}${future ? '' : `, ${p.done} of ${p.total} done`}`}
                aria-pressed={key === day}
                disabled={future}
                onClick={() => setSelected(key)}
              >
                <span className="week-dot">{DAY_LETTERS[index]}</span>
              </button>
            );
          })}
        </div>

        {hasHabits && (
          <div className="hero-progress">
            <span className="hero-count">
              {done} of {total} done{isToday ? ' today' : ''}
            </span>
            <span className="segments" role="img" aria-label={`${done} of ${total} habits done`}>
              {total > 0 && total <= 8 ? (
                habits.map((h, i) => <span key={h.id} className={`segment${i < done ? ' is-on' : ''}`} />)
              ) : (
                <span className="segment is-bar">
                  <span style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
                </span>
              )}
            </span>
          </div>
        )}
      </section>

      {total > 0 && (
        <section className="habit-grid" aria-label="Habits">
          {habits.map((h) => {
            const checked = isDone(data, h.id, day);
            return (
              <button
                key={h.id}
                type="button"
                className={`habit-card${checked ? ' is-done' : ''}`}
                aria-pressed={checked}
                onClick={() => actions.toggleCheck(h.id, day)}
              >
                <span className="habit-card-top">
                  <HabitIcon name={h.icon} size={26} />
                  <span className="habit-check">
                    <Icon name="check" size={16} stroke={3.2} />
                  </span>
                </span>
                <span className="habit-card-text">
                  <span className="habit-name">{h.name}</span>
                  <span className="habit-meta">{cardMeta(data, h, today)}</span>
                </span>
              </button>
            );
          })}
        </section>
      )}

      {!hasHabits && (
        <section className="empty">
          <h2>Start with one habit</h2>
          <p>Pick a quick start or add your own. Everything is saved on this device only.</p>
          <div className="chips">
            {TEMPLATES.slice(0, 5).map((t) => (
              <button key={t.name} type="button" className="chip" onClick={() => onAdd(t)}>
                <HabitIcon name={t.icon} size={16} />
                {t.name}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={() => onAdd()}>
            Add your own
          </button>
        </section>
      )}

      {hasHabits && total === 0 && (
        <section className="empty">
          <h2>A free day</h2>
          <p>No habits are planned for this day.</p>
        </section>
      )}

      {hasHabits && (
        <section className="card is-violet">
          <div className="card-head">
            <h2>{week.includes(today) ? 'This week' : 'That week'}</h2>
            <span className="card-stat">{percent(weekRate.ratio)} complete</span>
          </div>
          <WeekBars bars={bars} selected={day} />
        </section>
      )}

      {hasHabits && <DayNote key={day} day={day} isToday={isToday} text={data.notes[day] ?? ''} />}

      {hasHabits && (
        <button type="button" className="btn btn-ghost" onClick={onManage}>
          Edit habits
        </button>
      )}
    </div>
  );
}

function DayNote({ day, isToday, text }: { day: string; isToday: boolean; text: string }) {
  const [value, setValue] = useState(text);
  return (
    <section className="card">
      <label className="card-head" htmlFor="day-note">
        <h2>{isToday ? 'Note for today' : 'Note for this day'}</h2>
      </label>
      <textarea
        id="day-note"
        className="note-input"
        rows={2}
        value={value}
        placeholder="How did it go?"
        onChange={(event) => {
          setValue(event.target.value);
          actions.setNote(day, event.target.value);
        }}
      />
    </section>
  );
}
