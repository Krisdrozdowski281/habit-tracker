import { describeDays } from '../lib/dates';
import { HabitIcon } from '../lib/icons';
import { remindedHabits } from '../lib/reminders';
import type { AppData, Habit } from '../lib/types';
import { ReminderStatus } from '../screens/Settings';
import { Sheet } from './Sheet';

interface RemindersSheetProps {
  data: AppData;
  onEdit: (habit: Habit) => void;
  onClose: () => void;
}

export function RemindersSheet({ data, onEdit, onClose }: RemindersSheetProps) {
  const reminded = remindedHabits(data).sort((a, b) => (a.reminder! < b.reminder! ? -1 : 1));
  return (
    <Sheet title="Reminders" onClose={onClose}>
      <ReminderStatus data={data} />
      {reminded.length === 0 ? (
        <p className="field-hint">No habit has a reminder yet. Edit a habit and switch on its reminder to set a time.</p>
      ) : (
        <ul className="manage-list">
          {reminded.map((h) => (
            <li key={h.id}>
              <button type="button" className="habit-row" onClick={() => onEdit(h)}>
                <span className="manage-icon">
                  <HabitIcon name={h.icon} size={20} />
                </span>
                <span className="manage-text">
                  <span className="manage-name">{h.name}</span>
                  <span className="manage-meta">{describeDays(h.days)}</span>
                </span>
                <span className="reminder-time">{h.reminder}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
