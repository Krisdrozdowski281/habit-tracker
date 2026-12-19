import { useState } from 'react';
import { addDays, formatFull, formatLong, isDateKey } from '../lib/dates';
import { Icon } from '../lib/icons';
import { dayProgress } from '../lib/stats';
import { actions } from '../lib/store';
import type { AppData } from '../lib/types';

interface NotesProps {
  data: AppData;
  today: string;
}

/** A day-by-day journal next to the habits. */
export function Notes({ data, today }: NotesProps) {
  const [day, setDay] = useState(today);
  const [query, setQuery] = useState('');
  const progress = dayProgress(data, day);
  const entries = Object.entries(data.notes).sort(([a], [b]) => (a < b ? 1 : -1));
  const needle = query.trim().toLowerCase();
  const shown = needle ? entries.filter(([, text]) => text.toLowerCase().includes(needle)) : entries;

  return (
    <div className="screen">
      <header className="top">
        <h1>Notes</h1>
      </header>

      <section className="card">
        <div className="note-nav">
          <button type="button" className="icon-btn is-small" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}>
            <Icon name="left" size={18} />
          </button>
          <label className="note-date">
            <span className="visually-hidden">Day</span>
            <span aria-hidden="true">{day === today ? `Today, ${formatLong(day)}` : formatLong(day)}</span>
            <input
              type="date"
              value={day}
              max={today}
              onChange={(event) => {
                const value = event.target.value;
                if (isDateKey(value) && value <= today) setDay(value);
              }}
            />
          </label>
          <button type="button" className="icon-btn is-small" aria-label="Next day" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}>
            <Icon name="right" size={18} />
          </button>
        </div>
        <label className="visually-hidden" htmlFor="note-editor">
          Note for {formatFull(day)}
        </label>
        <textarea
          id="note-editor"
          key={day}
          className="note-input is-tall"
          rows={6}
          defaultValue={data.notes[day] ?? ''}
          placeholder="What went well? What got in the way?"
          onChange={(event) => actions.setNote(day, event.target.value)}
        />
        <p className="field-hint">
          {progress.total > 0 ? `${progress.done} of ${progress.total} habits done ${day === today ? 'today' : 'that day'}. ` : ''}Saved as you type.
        </p>
      </section>

      {entries.length > 3 && (
        <label className="search">
          <Icon name="search" size={18} />
          <span className="visually-hidden">Search notes</span>
          <input type="search" value={query} placeholder="Search notes" onChange={(event) => setQuery(event.target.value)} />
        </label>
      )}

      {entries.length === 0 ? (
        <section className="empty">
          <h2>No notes yet</h2>
          <p>Write a line about your day above. Notes help you see why a streak held or broke.</p>
        </section>
      ) : (
        <ul className="note-list" aria-label="Earlier notes">
          {shown.map(([key, text]) => {
            const p = dayProgress(data, key);
            return (
              <li key={key}>
                <button type="button" className={`note-item${key === day ? ' is-on' : ''}`} onClick={() => setDay(key)}>
                  <span className="note-item-top">
                    <span className="note-item-date">{key === today ? 'Today' : formatLong(key)}</span>
                    {p.total > 0 && (
                      <span className="note-item-progress">
                        {p.done}/{p.total}
                      </span>
                    )}
                  </span>
                  <span className="note-item-text">{text}</span>
                </button>
              </li>
            );
          })}
          {shown.length === 0 && <li className="field-hint">No notes match "{query}".</li>}
        </ul>
      )}
    </div>
  );
}
