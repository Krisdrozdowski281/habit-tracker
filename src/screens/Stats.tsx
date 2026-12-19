import { Heatmap, WeekdayBars } from '../components/Charts';
import { dayOrder } from '../lib/dates';
import { HabitIcon } from '../lib/icons';
import {
  bestOverallStreak,
  completionRate,
  habitBestStreak,
  habitRate,
  habitStreak,
  heatmap,
  overallStreak,
  percent,
  totalCheckIns,
  weekdayRates,
  windowStart,
} from '../lib/stats';
import type { AppData, Habit } from '../lib/types';

interface StatsProps {
  data: AppData;
  today: string;
  onOpenHabit: (habit: Habit) => void;
  onAdd: () => void;
}

const WEEKS = 20;

export function Stats({ data, today, onOpenHabit, onAdd }: StatsProps) {
  const active = data.habits.filter((h) => !h.archivedOn);
  const from30 = windowStart(data, today, 30);
  const from90 = windowStart(data, today, 90);
  const rate30 = completionRate(data, from30, today);

  if (data.habits.length === 0) {
    return (
      <div className="screen">
        <header className="top">
          <h1>Stats</h1>
        </header>
        <section className="empty">
          <h2>Nothing to chart yet</h2>
          <p>Add a habit and check it off for a few days. Streaks, a heatmap and your best weekdays show up here.</p>
          <button type="button" className="btn btn-primary" onClick={onAdd}>
            Add a habit
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="screen">
      <header className="top">
        <h1>Stats</h1>
      </header>

      <section className="tiles" aria-label="Summary">
        <div className="tile is-lime">
          <span className="tile-value">{overallStreak(data, today)}</span>
          <span className="tile-label">Day streak</span>
        </div>
        <div className="tile is-ink">
          <span className="tile-value">{bestOverallStreak(data, today)}</span>
          <span className="tile-label">Best streak</span>
        </div>
        <div className="tile is-violet">
          <span className="tile-value">{percent(rate30.ratio)}</span>
          <span className="tile-label">Last 30 days</span>
        </div>
        <div className="tile">
          <span className="tile-value">{totalCheckIns(data)}</span>
          <span className="tile-label">Check-ins</span>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Last {WEEKS} weeks</h2>
        </div>
        <Heatmap columns={heatmap(data, today, WEEKS, data.settings.weekStart)} />
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Best days</h2>
          <span className="card-note">Last 90 days</span>
        </div>
        <WeekdayBars rates={weekdayRates(data, from90, today)} order={dayOrder(data.settings.weekStart)} />
      </section>

      <section className="card">
        <div className="card-head">
          <h2>By habit</h2>
          <span className="card-note">Last 30 days</span>
        </div>
        {active.length === 0 && <p className="field-hint">All habits are archived.</p>}
        <ul className="habit-rows">
          {active.map((h) => {
            const rate = habitRate(data, h, from30, today);
            return (
              <li key={h.id}>
                <button type="button" className="habit-row" onClick={() => onOpenHabit(h)}>
                  <span className="manage-icon">
                    <HabitIcon name={h.icon} size={20} />
                  </span>
                  <span className="habit-row-text">
                    <span className="habit-row-top">
                      <span className="manage-name">{h.name}</span>
                      <span className="habit-row-rate">{percent(rate.ratio)}</span>
                    </span>
                    <span className="meter" aria-hidden="true">
                      <span style={{ width: `${(rate.ratio ?? 0) * 100}%` }} />
                    </span>
                    <span className="manage-meta">
                      Streak {habitStreak(data, h, today)} · best {habitBestStreak(data, h, today)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
