import { useEffect, useState } from 'react';
import { App as NativeApp } from '@capacitor/app';
import { HabitDetail } from './components/HabitDetail';
import { HabitSheet } from './components/HabitSheet';
import { ManageSheet } from './components/ManageSheet';
import { NavBar, type Tab } from './components/NavBar';
import { RemindersSheet } from './components/RemindersSheet';
import { Toasts } from './components/Toasts';
import { todayKey } from './lib/dates';
import { isNative, reminderSignature, syncReminders } from './lib/reminders';
import { getData, useData } from './lib/store';
import type { HabitDraft } from './lib/types';
import { Notes } from './screens/Notes';
import { Settings } from './screens/Settings';
import { Stats } from './screens/Stats';
import { Today } from './screens/Today';

type SheetState =
  | { kind: 'habit'; habitId?: string; preset?: HabitDraft }
  | { kind: 'manage' }
  | { kind: 'detail'; habitId: string }
  | { kind: 'reminders' }
  | null;

/** The current date key, refreshed when the app comes back to the front or the day rolls over. */
function useToday(): string {
  const [today, setToday] = useState(todayKey);
  useEffect(() => {
    const refresh = () => setToday(todayKey());
    const timer = setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return today;
}

export function App() {
  const data = useData();
  const today = useToday();
  const [tab, setTab] = useState<Tab>('today');
  const [sheet, setSheet] = useState<SheetState>(null);

  // Keep scheduled reminders in line with the habits.
  const signature = reminderSignature(data);
  useEffect(() => {
    void syncReminders(getData());
  }, [signature, today]);

  // Android back button: close a sheet, then go back to Today, then leave the app.
  useEffect(() => {
    if (!isNative) return;
    const handle = NativeApp.addListener('backButton', () => {
      const open = document.querySelector<HTMLDialogElement>('dialog[open]');
      if (open) open.close();
      else if (tab !== 'today') setTab('today');
      else void NativeApp.minimizeApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, [tab]);

  const close = () => setSheet(null);
  const sheetHabit = sheet && 'habitId' in sheet ? data.habits.find((h) => h.id === sheet.habitId) : undefined;

  return (
    <div className="app">
      <main className="main" key={tab}>
        {tab === 'today' && (
          <Today
            data={data}
            today={today}
            onAdd={(preset) => setSheet({ kind: 'habit', preset })}
            onManage={() => setSheet({ kind: 'manage' })}
            onReminders={() => setSheet({ kind: 'reminders' })}
          />
        )}
        {tab === 'stats' && (
          <Stats data={data} today={today} onOpenHabit={(h) => setSheet({ kind: 'detail', habitId: h.id })} onAdd={() => setSheet({ kind: 'habit' })} />
        )}
        {tab === 'notes' && <Notes data={data} today={today} />}
        {tab === 'settings' && <Settings data={data} today={today} />}
      </main>

      <NavBar
        tab={tab}
        onTab={(next) => {
          setTab(next);
          window.scrollTo(0, 0);
        }}
        onAdd={() => setSheet({ kind: 'habit' })}
      />

      {sheet?.kind === 'habit' && (
        <HabitSheet key={sheet.habitId ?? 'new'} habit={sheetHabit} preset={sheet.preset} weekStart={data.settings.weekStart} onClose={close} />
      )}
      {sheet?.kind === 'manage' && (
        <ManageSheet data={data} onEdit={(h) => setSheet({ kind: 'habit', habitId: h.id })} onAdd={() => setSheet({ kind: 'habit' })} onClose={close} />
      )}
      {sheet?.kind === 'detail' && sheetHabit && (
        <HabitDetail data={data} habit={sheetHabit} today={today} onEdit={() => setSheet({ kind: 'habit', habitId: sheetHabit.id })} onClose={close} />
      )}
      {sheet?.kind === 'reminders' && <RemindersSheet data={data} onEdit={(h) => setSheet({ kind: 'habit', habitId: h.id })} onClose={close} />}

      <Toasts />
    </div>
  );
}
