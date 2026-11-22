# Anchor Web

This directory contains the TypeScript/Vite browser implementation of Anchor, using the Android scheduling app in `../../native/anchor-android` as a behavioral reference. The native app is **not** being changed.

## What it does

Calendar, tasks, events, flexible/fixed items, weekly routine repeats, goals, completion, simple conflict checking, rescheduling and undo. Start with a genuinely empty calendar. Data persists in browser IndexedDB and can be exported and imported from the app.

## Relationship to Worthkind Reader

Reader manages books and learning notes; Anchor reserves time to read and helps you track completion. Once the websites are hosted and the Reader's `VITE_ANCHOR_URL` is set to this application's verified URL, its companion shortcut opens `/?template=reading`. This inserts an **unsaved** generic `Reading session` form with a 30-minute duration. The user must choose the time and explicitly save it. No book title, note, highlights or phone calendar data crosses between the apps. Set `VITE_READER_URL` here to link back to the verified Reader app.

## Build and download

From `apps/anchor` run `npm install`, then `npm run dev` or `npm run build`. The build output in `dist` is a **website, not an APK**. The repository's GitHub Actions build workflow uploads downloadable build artifacts after a successful run. No Android APK is included.

The scheduler now checks adjacent days for overnight collisions, including weekly repeat boundaries, and has native Node regression tests (run `npm test`). Long-range repeat rules, timezone/DST behavior across real devices, browser persistence recovery and notification delivery still need further qualification. Browser notifications do not replace Android background alarms. There is no sync with your phone.
