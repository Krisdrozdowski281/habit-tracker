import { describeDays } from '../lib/dates';
import { HabitIcon, Icon } from '../lib/icons';
import { actions } from '../lib/store';
import type { AppData, Habit } from '../lib/types';
import { Sheet } from './Sheet';

interface ManageSheetProps {
  data: AppData;
  onEdit: (habit: Habit) => void;
  onAdd: () => void;
  onClose: () => void;
}

/** Reorder, edit, archive and restore habits. */
export function ManageSheet({ data, onEdit, onAdd, onClose }: ManageSheetProps) {
  const active = data.habits.filter((h) => !h.archivedOn);
  const archived = data.habits.filter((h) => h.archivedOn);
  return (
    <Sheet title="Your habits" onClose={onClose}>
      {active.length === 0 && <p className="field-hint">No habits yet. Add your first one below.</p>}
      <ul className="manage-list">
        {active.map((h, i) => (
          <li key={h.id} className="manage-row">
            <span className="manage-icon">
              <HabitIcon name={h.icon} size={20} />
            </span>
            <span className="manage-text">
              <span className="manage-name">{h.name}</span>
              <span className="manage-meta">
                {describeDays(h.days)}
                {h.reminder ? ` · ${h.reminder}` : ''}
              </span>
            </span>
            <button type="button" className="icon-btn is-small" aria-label={`Move ${h.name} up`} disabled={i === 0} onClick={() => actions.moveHabit(h.id, -1)}>
              <Icon name="up" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn is-small"
              aria-label={`Move ${h.name} down`}
              disabled={i === active.length - 1}
              onClick={() => actions.moveHabit(h.id, 1)}
            >
              <Icon name="down" size={18} />
            </button>
            <button type="button" className="icon-btn is-small" aria-label={`Edit ${h.name}`} onClick={() => onEdit(h)}>
              <Icon name="edit" size={18} />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-primary" onClick={onAdd}>
        Add habit
      </button>
      {archived.length > 0 && (
        <>
          <h3 className="sheet-sub">Archived</h3>
          <ul className="manage-list">
            {archived.map((h) => (
              <li key={h.id} className="manage-row">
                <span className="manage-icon">
                  <HabitIcon name={h.icon} size={20} />
                </span>
                <span className="manage-text">
                  <span className="manage-name">{h.name}</span>
                  <span className="manage-meta">Archived, history kept</span>
                </span>
                <button type="button" className="btn btn-small" onClick={() => actions.restoreHabit(h.id)}>
                  Restore
                </button>
                <button type="button" className="icon-btn is-small" aria-label={`Edit ${h.name}`} onClick={() => onEdit(h)}>
                  <Icon name="edit" size={18} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
