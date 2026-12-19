import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { todayKey } from './dates';
import { isDone, isPlanned } from './stats';
import { getData } from './store';
import { showToast } from './toast';
import type { AppData, Habit } from './types';

/**
 * Reminders work in two ways:
 * - In the Android app, each habit gets a repeating system notification per planned weekday.
 *   They fire even when the app is closed.
 * - In the browser there is no way to schedule a notification for later without a server,
 *   so reminders only fire while the app is open (as a notification if allowed, and as a toast).
 */

export const isNative = Capacitor.isNativePlatform();

export type Permission = 'granted' | 'denied' | 'prompt' | 'unsupported';

const CHANNEL_ID = 'habit-reminders';

export async function getPermission(): Promise<Permission> {
  if (isNative) {
    const { display } = await LocalNotifications.checkPermissions();
    return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission === 'default' ? 'prompt' : Notification.permission;
}

export async function requestPermission(): Promise<Permission> {
  if (isNative) {
    const { display } = await LocalNotifications.requestPermissions();
    return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  const result = await Notification.requestPermission();
  return result === 'default' ? 'prompt' : result;
}

export function remindedHabits(data: AppData): Habit[] {
  return data.habits.filter((h) => h.reminder && !h.archivedOn && h.days.length > 0);
}

/** Stable positive 32 bit id for a habit and weekday (0 = Monday). */
export function notificationId(habitId: string, weekday: number): number {
  let hash = 2166136261;
  for (let i = 0; i < habitId.length; i++) {
    hash ^= habitId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 200_000_000) * 7 + weekday;
}

/** Notifications to schedule for the current data. Exported for tests. */
export function buildNotifications(data: AppData): LocalNotificationSchema[] {
  if (!data.settings.reminders) return [];
  const list: LocalNotificationSchema[] = [];
  for (const habit of remindedHabits(data)) {
    const [hour, minute] = habit.reminder!.split(':').map(Number);
    for (const day of habit.days) {
      list.push({
        id: notificationId(habit.id, day),
        title: habit.name,
        body: 'Time for your habit. Open the app to check it off.',
        channelId: CHANNEL_ID,
        // The plugin counts weekdays from Sunday = 1.
        schedule: { on: { weekday: ((day + 1) % 7) + 1, hour, minute, second: 0 }, allowWhileIdle: true },
        // A few minutes of drift is fine for a habit reminder, and it avoids sending the
        // person to the system "Alarms & reminders" screen.
        isExactNotification: false,
      });
    }
  }
  return list;
}

async function syncNative(data: AppData) {
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  }
  const notifications = buildNotifications(data);
  if (!notifications.length) return;
  if ((await getPermission()) !== 'granted') return;
  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Habit reminders',
    description: 'Reminders for the habits you set a time for',
    importance: 4,
  });
  await LocalNotifications.schedule({ notifications });
}

let webTimers: ReturnType<typeof setTimeout>[] = [];

function fireWeb(habitId: string) {
  const data = getData();
  const habit = data.habits.find((h) => h.id === habitId);
  const today = todayKey();
  if (!habit || !data.settings.reminders || !isPlanned(habit, today) || isDone(data, habit.id, today)) return;
  showToast(`Reminder: ${habit.name}`, 8000);
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const body = 'Time for your habit.';
  const viaWorker = navigator.serviceWorker?.getRegistration().then((reg) => {
    if (!reg) throw new Error('no service worker');
    return reg.showNotification(habit.name, { body, tag: habit.id, icon: './icons/icon-192.png' });
  });
  (viaWorker ?? Promise.reject()).catch(() => {
    try {
      new Notification(habit.name, { body, tag: habit.id });
    } catch {
      // Some mobile browsers only allow notifications through a service worker.
    }
  });
}

function syncWeb(data: AppData) {
  webTimers.forEach(clearTimeout);
  webTimers = [];
  const now = new Date();
  const today = todayKey();
  if (data.settings.reminders) {
    for (const habit of remindedHabits(data)) {
      if (!isPlanned(habit, today)) continue;
      const [hour, minute] = habit.reminder!.split(':').map(Number);
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0);
      const wait = at.getTime() - now.getTime();
      if (wait > 0) webTimers.push(setTimeout(() => fireWeb(habit.id), wait));
    }
  }
  // Plan the next day's reminders just after midnight.
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
  webTimers.push(setTimeout(() => syncWeb(getData()), midnight.getTime() - now.getTime()));
}

/** Bring scheduled reminders in line with the data. Safe to call often. */
export async function syncReminders(data: AppData): Promise<void> {
  try {
    if (isNative) await syncNative(data);
    else syncWeb(data);
  } catch (error) {
    console.warn('Could not update reminders', error);
  }
}

/** After a reminder is set: ask for notification permission if it has not been decided yet. */
export async function ensurePermission(): Promise<void> {
  try {
    if ((await getPermission()) !== 'prompt') return;
    if ((await requestPermission()) === 'granted') await syncReminders(getData());
  } catch (error) {
    console.warn('Could not ask for notification permission', error);
  }
}

/** A key that changes only when something that affects reminders changes. */
export function reminderSignature(data: AppData): string {
  const parts = remindedHabits(data).map((h) => `${h.id}|${h.name}|${h.reminder}|${h.days.join('')}`);
  return `${data.settings.reminders}#${parts.join(';')}`;
}
