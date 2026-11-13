# Web release status
Source handoff reviewed on 13 November 2026. Do not import phone data into either browser application.

## Separate Vercel projects
- Reader: root directory `apps/reader`; Vite output `dist`.
- Anchor: root directory `apps/anchor`; Vite output `dist`.
- Each project needs its own Vercel Git link to this repository. Use `VITE_ANCHOR_URL` and `VITE_READER_URL` for reciprocal navigation after real URLs exist.

## Caveats
- Reader's hosted build skips absent large model weights and creates a manifest. Bundled neural voices cannot run until properly licensed assets are provisioned. This is **not** a completed neural narration solution.
- Reader backup still needs organizer folder/notes integration and highlight passage-disambiguation.
- Anchor's browser app is a starter port and is **not** yet parity with all Android scheduling edge cases. Browser reminders are not guaranteed after a page closes.
- Do not call either application production-verified until tests/builds and deployed functional browser checks succeed.
