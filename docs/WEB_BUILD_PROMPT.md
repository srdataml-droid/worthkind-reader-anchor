Build and deploy usable web versions of my two existing apps, Worthkind Reader and Anchor, from this repository:
https://github.com/srdataml-droid/worthkind-reader-anchor

Work as a product designer, frontend engineer, scheduling engineer, accessibility reviewer and release engineer. Inspect the repository and its source-status documents before coding. Reuse working logic rather than producing a visual demo. The repository is a source handoff; the two hosted apps have not been built or deployed yet.

Repository layout and deployment
- apps/reader contains the current TypeScript/Vite Reader and Android shell. native/anchor-android contains Anchor's Java reference implementation. apps/anchor is reserved for the new web implementation.
- Keep both products in this repository and deploy two linked Vercel projects, with apps/reader and apps/anchor as their respective project roots. Provide a simple product switcher in each. Follow https://vercel.com/docs/monorepos and verify root directories, build commands and production URLs.
- Use responsive TypeScript interfaces, a shared visual language and reusable components where useful. Keep Reader comfortable for long reading sessions; keep Anchor's calendar and daily timeline clear. Use accessible contrast, keyboard controls, visible focus states and mobile layouts.

Privacy and starting state
- My existing phone schedule must stay untouched. Do not import it, connect to my phone, or copy its tasks, routine, bedtime, purchases, memories, messages, books or reading notes into the repository, website, screenshots or demo data.
- New users start with an empty library and an empty calendar. Offer optional generic templates only after an explicit choice.
- Use local IndexedDB storage initially. Persist and restore data across reloads. Provide complete export/import backup and a clearly scoped clear-data control with confirmation. Do not describe browser-local data as synced to the Android apps. Add accounts or cloud sync only as a separate explicit requirement.

Worthkind Reader
- Preserve PDF, non-DRM EPUB and TXT import, multiple-book import feedback, library search/sort, progress and resume, original PDF layout, page controls, themes and typography.
- Include folder creation/rename, book assignment to multiple folders and folder filtering. Manhwa is the correct spelling. Support adjustable visual auto-scroll and PDF page advance independently of narration.
- Include text selection, saved highlights, editable learning notes, per-book note lists, deletion and reliable return to the saved passage. Fix repeated-quote anchoring and include folders and notes in the full backup.
- Image-only pages remain viewable and scrollable; explain when OCR would be required for selectable text. Do not pretend CBZ/CBR or OCR are implemented unless you implement and test them.
- Inspect the existing Piper/Kokoro/Kitten voice integration. Model files are intentionally absent, and the existing build expects prepared voice packs. Make the hosted production build work without committing large weights or requiring files from my computer. Offer explicit, licensed, user-initiated model downloads with progress and storage controls, or a clearly labeled available browser voice mode. Do not silently send book text to an external service. Narration failures must leave reading usable.

Anchor
- Port the behavior of the Android planner into a real web application: tasks and events, today timeline, month calendar, editable duration/time/date, completion, fixed versus flexible items, repeating routines, goals and target dates, progress and completion history.
- Port deterministic scheduling with conflict checks, overnight intervals, weekday repeats, planning windows, capacity limits and protection for fixed, completed or currently running entries. Keep work that cannot fit visibly unscheduled rather than inventing overlapping times.
- Let users review a whole routine/period plan before saving. Support rescheduling, change reports and undo with protection against overwriting later edits. Handle local timezones and daylight-saving changes correctly.
- Offer reminders only where the browser and user permissions support them. Explain that Android AlarmManager, exact background ringing and native offline GGUF inference do not automatically work on the web. Do not promise that alarms ring after the tab/browser is closed. Any future push service needs an explicit design, persistent delivery mechanism and real tests; do not treat a browser timer or a Vercel request as a guaranteed alarm clock.
- AI is optional. Core planning must work without AI. If AI is added, keep credentials on the server, make data sharing explicit, and present proposed calendar changes for review. Do not attempt to run the Android JNI runtime inside a Vercel function.

Delivery and verification
- Build the core apps first; do not substitute marketing pages, fake controls or APK download links for working web versions. Do not claim Reader-to-Anchor activity sharing exists unless it is implemented and verified.
- Add meaningful tests for scheduling conflicts, overnight tasks, repeats, undo, timezone behavior and backup restoration. Exercise Reader import, folder filtering, highlights/notes, auto-scroll and available narration in desktop and mobile browsers.
- Run clean dependency installation, type checks and production builds from the actual Vercel project roots. Test empty-state startup, reload persistence, local export/import, navigation and deployed deep links. Document platform-specific features and any remaining gaps honestly.
- Commit and push the completed work, connect this repository to Vercel, deploy both projects using my connected account, and return the two real production URLs, commit references and a concise account of what passed and what remains limited. If account access is missing, complete the code and give the exact connection step needed; never invent a deployment URL.
