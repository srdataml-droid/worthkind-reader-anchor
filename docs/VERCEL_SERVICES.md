# Worthkind single-domain Vercel Services configuration

The root `vercel.json` proposes three **public browser-facing** services (the site plus Reader and Anchor) in one Vercel project named `worthkind`.

| Service | Root | Public path |
| --- | --- | --- |
| `site` | `apps/portal` | `/` (fallback) |
| `reader` | `apps/reader` | `/reader/` |
| `anchor` | `apps/anchor` | `/anchor/` |

The Vite bases differ in this single-project build: `/reader/` and `/anchor/`. The service routing strips the public path prefix for each underlying Vite static app. Reader also has aliases for legacy absolute asset URLs (`/pdf-assets`, `/voice-packs`, `/design`, `/notices`). These paths are public, but the app data remains in the local browser.

**Service bindings: none.** No Reader or Anchor service invokes the other over an internal server-to-server HTTP connection: navigation uses ordinary browser links. Vercel bindings are runtime-only and would not be available to these Vite build-time browser modules. Do not manufacture an internal API.

The Reader-to-Anchor handoff is a simple link to `/anchor/?template=reading`; it creates an **unsaved generic** reading session, never sends books or reading notes, and requires explicit Save.

The root project must have **Root Directory set to the repository root**, not `apps/reader` or `apps/anchor`. Existing separately linked Vercel projects can remain; they are not modified by this root config.

Test the actual hosted paths, CSS/JS assets, PDF worker/font assets, PWA installation and service-worker scopes before asserting full operation. The `site` is a useful doorway, not a guarantee of all Reader/Anchor feature parity.

Source downloads are source code; GitHub Actions artifacts are compiled website files after successful builds; no verified Android APK is published. Browser data does not sync with Android or other devices.

Based on https://vercel.com/docs/services and https://vercel.com/docs/services/routing.
