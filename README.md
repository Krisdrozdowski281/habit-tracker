# Habit Tracker

A free, offline habit tracker. One codebase runs as an installable web app and as an Android app.
No account, no ads, no server: everything is stored on the device.

<p>
  <img src="docs/today.png" alt="Today screen with a streak, the week, habit cards and a weekly chart" width="260">
  <img src="docs/stats.png" alt="Stats screen with streak tiles, a heatmap and per-habit progress" width="260">
</p>

## What it does

- **Habits** with a name, an icon, the weekdays they repeat on, and ten quick-start templates.
- **Daily check-offs.** Tap a card to tick it. Tap a day in the week row to fix an earlier day.
- **Streaks** per habit and overall. A day counts when every habit planned for it is done.
  Days with nothing planned are skipped, and an unfinished today does not break a streak.
- **Reminders** at a time you set per habit.
- **Stats:** current and best streak, 30-day completion, a 20-week heatmap, best weekdays,
  and a per-habit view with a month calendar.
- **Notes:** one journal note per day, with search.
- **Backup:** download or copy your data as JSON and restore it later.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer.

```bash
npm install
npm run dev        # open the address it prints
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests (dates, streaks, storage, reminders) |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run build` | Builds the web app into `dist/` |
| `npm run preview` | Serves the built app locally |

## Use it as a web app

`npm run build` produces a static site in `dist/`. Put that folder on any static host
(Netlify, Vercel, Cloudflare Pages, GitHub Pages). It uses relative paths, so it also works from a sub-folder.

Open the site on your phone and choose **Add to Home screen** (Android Chrome: menu, then *Install app*).
After the first visit it works without a connection.

## Build the Android app

The Android app is the same web app wrapped with [Capacitor](https://capacitorjs.com). The project lives in `android/`.

**Easiest: let GitHub build it.** Every push and pull request runs the *CI* workflow, which builds a debug APK.
Open the run under the repository's **Actions** tab and download the `habit-tracker-debug-apk` artifact.
Unzip it, copy `app-debug.apk` to your phone and open it. Android asks you to allow installing from that source the first time.

**On your own computer** you need Android Studio (it brings the Android SDK and Java 21):

```bash
npm run android:sync   # build the web app and copy it into android/
npm run android:open   # open the project in Android Studio, then press Run
# or, without Android Studio's UI:
npm run android:apk    # writes android/app/build/outputs/apk/debug/app-debug.apk
```

Run `npm run android:sync` again after every change to the web code.

The debug APK is fine for your own phone. Publishing on Google Play needs a signed release build;
see [Capacitor's Android deployment guide](https://capacitorjs.com/docs/android/deploying-to-google-play).

The app id is `com.drozzbuilds.habittracker`. To change it, edit `capacitor.config.ts`,
`android/app/build.gradle` (`namespace` and `applicationId`), `android/app/src/main/res/values/strings.xml`
and the package folder of `MainActivity.java`. Do this before you install the app, because Android treats a new id as a different app.

## Good to know

- **Data stays on the device.** The web app keeps it in the browser's storage for that site, the Android app in its own app storage.
  Clearing site data or uninstalling the app deletes it, so use *Settings, Download backup* now and then.
  The web app and the Android app do not share data; move it with a backup.
- **Reminders differ by platform.** The Android app schedules real system notifications that fire when the app is closed.
  They are inexact on purpose (Android may deliver them a few minutes late) so the app does not need the special "Alarms & reminders" permission.
  A browser cannot schedule a notification for later without a server, so the web app only reminds you while it is open.
- **Streak rules** live in `src/lib/stats.ts` and are covered by tests in `src/lib/stats.test.ts`.

## Project layout

```
src/
  lib/         data types, date helpers, streak and stats maths, storage, reminders (all unit tested)
  screens/     Today, Stats, Notes, Settings
  components/  bottom sheets, charts, navigation
  styles.css   the whole look: white, black, lime and violet
public/        icons, web app manifest, service worker for offline use
android/       the Capacitor Android project
```

Built with React, TypeScript, Vite and Capacitor. Fonts (Bricolage Grotesque, DM Sans) are bundled, so nothing is fetched at runtime.
