# Web release status
Source handoff reviewed on 13 November 2026. Do not import phone data into either browser application.

## Separate Vercel projects
- Reader: root directory `apps/reader`; Vite output `dist`.
- Anchor: root directory `apps/anchor`; Vite output `dist`.
- Each project needs its own Vercel Git link to this repository. Use `VITE_ANCHOR_URL` and `VITE_READER_URL` for reciprocal navigation after real URLs exist.

## Caveats
- Reader's hosted build skips absent large model weights and creates a manifest. Bundled neural voices cannot run until properly licensed assets are provisioned. This is **not** a completed neural narration solution.
- Reader backup now includes organizer folders and learning notes, but full restore and repeated-quote highlight passage-disambiguation still need browser verification.
- Anchor's browser app is a starter port and is **not** yet parity with all Android scheduling edge cases. Browser reminders are not guaranteed after a page closes.
- Do not call either application production-verified until tests/builds and deployed functional browser checks succeed.

## Companion experience, downloads and postponed deployment
- Both browser interfaces now include clear in-app explanations, source/release links, and no claims of automatic sync. Reader's optional `VITE_ANCHOR_URL` links to Anchor's generic `/?template=reading` and Anchor's `VITE_READER_URL` links back. No book data is sent; Anchor requires explicit Save.
- PWA web manifests, icons and service workers have been added to the two web builds for future HTTPS browser installation. The offline shell is a best-effort cache, **not** verified offline parity or a native APK.
- GitHub Actions workflow `.github/workflows/build-web-apps.yml` now attempts separate web builds and uploads output ZIP artifacts **only after successful build jobs**. Those artifacts are website files and are not Android installers.
- No verified Android APK release exists in the handoff. No Vercel project creation or deployment was attempted for this follow-up; the prior Vercel 403 permissions blocker remains outstanding.
- GitHub Actions build outcome, Android installability, runtime navigation, model provisioning, Reader import, backup restore and Anchor edge-case scheduling still need independent verification.

## Build and site integration update
The original Worthkind movement site `NIDHOGGR-shadow/worthkind` now has a dedicated Apps page in its source, with links to Reader, Anchor and verified preview-build information. Its website CI passed on 13 November 2026. The old domain's deployment is still unverified because its Vercel project is not connected. Android preview APKs now exist (see both SOURCE-STATUS documents and the successful [build run](https://github.com/srdataml-droid/worthkind-reader-anchor/actions/runs/43475473538)). Public production APK downloads remain pending signing, device testing, and publicly accessible binary hosting.
