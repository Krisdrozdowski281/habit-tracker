import { DAY_LETTERS, DAY_LONG, formatFull, formatMonthShort } from '../lib/dates';
import { percent, type HeatCell, type Rate, type WeekBar } from '../lib/stats';

interface WeekBarsProps {
  bars: WeekBar[];
  selected?: string;
}

/** Seven bars, one per day of a week. The selected day is violet. */
export function WeekBars({ bars, selected }: WeekBarsProps) {
  const summary = bars
    .filter((b) => !b.isFuture && b.total > 0)
    .map((b) => `${DAY_LONG[b.weekday]} ${b.done} of ${b.total}`)
    .join(', ');
  return (
    <div className="bars" role="img" aria-label={summary ? `Habits done per day: ${summary}` : 'No habits tracked this week yet'}>
      {bars.map((b) => {
        const empty = b.ratio === null || b.ratio === 0;
        return (
          <div key={b.key} className="bar-col">
            <div className="bar-track">
              <div
                className={`bar${empty ? ' is-empty' : ''}${b.key === selected ? ' is-selected' : ''}`}
                style={{ height: empty ? undefined : `${Math.max(12, (b.ratio ?? 0) * 100)}%` }}
              />
            </div>
            <div className={`bar-label${b.key === selected ? ' is-selected' : ''}`}>{DAY_LETTERS[b.weekday]}</div>
          </div>
        );
      })}
    </div>
  );
}

function level(ratio: number | null): number {
  if (ratio === null) return 0;
  if (ratio >= 1) return 4;
  if (ratio >= 0.6) return 3;
  if (ratio > 0.25) return 2;
  if (ratio > 0) return 1;
  return 0;
}

/** Calendar heatmap: one column per week, darker means more of the day's habits done. */
export function Heatmap({ columns }: { columns: HeatCell[][] }) {
  let lastMonth = '';
  const months = columns.map((col) => {
    const month = formatMonthShort(col[0].key);
    const label = month !== lastMonth ? month : '';
    lastMonth = month;
    return label;
  });
  // Drop a label that would collide with the next one.
  const labels = months.map((m, i) => (m && months[i + 1] ? '' : m));
  const tracked = columns.flat().filter((c) => c.ratio !== null);
  const perfect = tracked.filter((c) => c.ratio === 1).length;
  return (
    <div className="heat">
      <div className="heat-months" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        {labels.map((m, i) => (
          <span key={i}>{m}</span>
        ))}
      </div>
      <div
        className="heat-grid"
        role="img"
        aria-label={`Last ${columns.length} weeks: ${perfect} days with every habit done out of ${tracked.length} tracked days`}
        style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
      >
        {columns.map((col) => (
          <div key={col[0].key} className="heat-col">
            {col.map((cell) => (
              <span
                key={cell.key}
                className={`heat-cell lv-${level(cell.ratio)}${cell.isFuture ? ' is-future' : ''}`}
                title={cell.isFuture ? undefined : `${formatFull(cell.key)}: ${percent(cell.ratio)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heat-legend" aria-hidden="true">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`heat-cell lv-${l}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}

/** Horizontal bars comparing completion by weekday. */
export function WeekdayBars({ rates, order }: { rates: Rate[]; order: number[] }) {
  const best = Math.max(...rates.map((r) => r.ratio ?? 0));
  return (
    <div className="wd-bars">
      {order.map((day) => {
        const r = rates[day];
        const isBest = r.ratio !== null && r.ratio > 0 && r.ratio === best;
        return (
          <div key={day} className="wd-row">
            <span className="wd-name">{DAY_LONG[day].slice(0, 3)}</span>
            <span className="wd-track" role="img" aria-label={`${DAY_LONG[day]}: ${percent(r.ratio)}`}>
              <span className={`wd-fill${isBest ? ' is-best' : ''}`} style={{ width: `${(r.ratio ?? 0) * 100}%` }} />
            </span>
            <span className="wd-value">{percent(r.ratio)}</span>
          </div>
        );
      })}
    </div>
  );
}
