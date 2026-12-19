import { useEffect, useRef, useState } from 'react';
import { getPermission, isNative, requestPermission, type Permission } from '../lib/reminders';
import { actions } from '../lib/store';
import { showToast } from '../lib/toast';
import type { AppData } from '../lib/types';

interface SettingsProps {
  data: AppData;
  today: string;
}

export function ReminderStatus({ data }: { data: AppData }) {
  const [permission, setPermission] = useState<Permission | null>(null);
  useEffect(() => {
    getPermission().then(setPermission);
  }, []);

  const enable = async () => {
    const result = await requestPermission();
    setPermission(result);
    if (result === 'granted') actions.updateSettings({ reminders: true });
  };

  return (
    <>
      <label className="switch-row">
        <span>
          <span className="row-title">Reminders</span>
          <span className="row-sub">Nudge me at the time set on each habit</span>
        </span>
        <input
          type="checkbox"
          className="switch"
          checked={data.settings.reminders}
          onChange={(event) => actions.updateSettings({ reminders: event.target.checked })}
        />
      </label>
      {data.settings.reminders && permission === 'prompt' && (
        <button type="button" className="btn btn-primary" onClick={enable}>
          Allow notifications
        </button>
      )}
      {data.settings.reminders && permission === 'denied' && (
        <p className="field-hint">Notifications are blocked for this app. Turn them on in your {isNative ? 'phone' : 'browser'} settings to get reminders.</p>
      )}
      {permission === 'unsupported' && <p className="field-hint">This browser cannot show notifications. Reminders appear inside the app while it is open.</p>}
      {!isNative && permission !== 'unsupported' && (
        <p className="field-hint">In the browser, reminders only fire while the app is open. The Android app reminds you even when it is closed.</p>
      )}
    </>
  );
}

export function Settings({ data, today }: SettingsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<string | null>(null);
  const [paste, setPaste] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const json = () => JSON.stringify(data, null, 2);

  const exportFile = () => {
    if (isNative) {
      // Android web views cannot save a generated file, so show the backup to copy instead.
      setBackup(json());
      return;
    }
    const url = URL.createObjectURL(new Blob([json()], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `habit-tracker-backup-${today}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const restore = (text: string) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      showToast('That is not a valid backup. Nothing was changed.');
      return;
    }
    const looksRight = typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { habits?: unknown }).habits);
    if (!looksRight) {
      showToast('That is not a habit tracker backup. Nothing was changed.');
      return;
    }
    actions.importData(parsed);
    setPaste(null);
    showToast('Backup restored.');
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(backup ?? '');
      showToast('Backup copied.');
    } catch {
      showToast('Could not copy. Select the text and copy it by hand.');
    }
  };

  return (
    <div className="screen">
      <header className="top">
        <h1>Settings</h1>
      </header>

      <section className="card">
        <ReminderStatus data={data} />
      </section>

      <section className="card">
        <div className="switch-row" role="group" aria-labelledby="week-start-label">
          <span className="row-title" id="week-start-label">
            Week starts on
          </span>
          <span className="segmented">
            {(['mon', 'sun'] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={data.settings.weekStart === value ? 'is-on' : ''}
                aria-pressed={data.settings.weekStart === value}
                onClick={() => actions.updateSettings({ weekStart: value })}
              >
                {value === 'mon' ? 'Monday' : 'Sunday'}
              </button>
            ))}
          </span>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Your data</h2>
        </div>
        <p className="field-hint">
          Everything is stored on this device only. There is no account and no sync, so keep a backup if you would hate to lose your streaks.
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn-ghost" onClick={exportFile}>
            {isNative ? 'Show backup' : 'Download backup'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => fileInput.current?.click()}>
            Restore from file
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setPaste(paste === null ? '' : null)}>
            Paste a backup
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) restore(await file.text());
          }}
        />
        {backup !== null && (
          <>
            <label className="visually-hidden" htmlFor="backup-text">
              Backup
            </label>
            <textarea id="backup-text" className="note-input is-code" rows={6} readOnly value={backup} onFocus={(event) => event.target.select()} />
            <button type="button" className="btn btn-primary" onClick={copyBackup}>
              Copy backup
            </button>
          </>
        )}
        {paste !== null && (
          <>
            <label className="visually-hidden" htmlFor="paste-text">
              Paste a backup here
            </label>
            <textarea
              id="paste-text"
              className="note-input is-code"
              rows={6}
              value={paste}
              placeholder="Paste the backup text here"
              onChange={(event) => setPaste(event.target.value)}
            />
            <button type="button" className="btn btn-primary" disabled={!paste.trim()} onClick={() => restore(paste)}>
              Restore this backup
            </button>
            <p className="field-hint">Restoring replaces the habits, check-offs and notes on this device.</p>
          </>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Start over</h2>
        </div>
        {confirmReset ? (
          <>
            <p className="field-hint">This deletes every habit, check-off and note on this device. It cannot be undone.</p>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  actions.resetAll();
                  setConfirmReset(false);
                  showToast('All data deleted.');
                }}
              >
                Yes, delete everything
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
                Keep my data
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="btn btn-ghost is-danger" onClick={() => setConfirmReset(true)}>
            Delete all data
          </button>
        )}
      </section>

      <p className="about">Habit Tracker {__APP_VERSION__}. Free, offline, no ads, no account.</p>
    </div>
  );
}
