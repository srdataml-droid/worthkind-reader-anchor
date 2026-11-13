# Worthkind Reader + Anchor

Two local-first applications in one repository. **The Worthkind Apps portal is deployed on Vercel**. Both Reader and Anchor have working web entry URLs. Android APK developer previews were built successfully; public production APK releases remain pending.

| Product | Source | Purpose |
|---|---|---|
| **Worthkind Reader / Novaxis** | `apps/reader` | Read PDF/EPUB/TXT books, Manhwa auto-scroll, folders, highlights, editable notes, progress, and narration where available |
| **Anchor Web** | `apps/anchor` | Plan a calendar, tasks, events, repeating routines, goals and progress |
| **Anchor Android source** | `native/anchor-android` | Original Java scheduling reference; kept separate from the browser app |

## How they work together

**Reader is for learning; Anchor is for scheduling time to learn and take action.** Each app now has an in-app explanation of both products and their relationship.

1. Import a book yourself in Reader, read, highlight and take learning notes.
2. When the websites are hosted and linked, select **Plan a reading session in Anchor** in Reader. Anchor opens with a **generic 30-minute reading session** ready for review. You choose its date and time, then explicitly save it.
3. Return to Reader to continue reading, and mark the related session complete in Anchor.

The handoff is a link to `/?template=reading`, not account syncing. **No book title, notes, progress, personal schedule or phone data is transferred between applications.** Each has its own local browser storage and independent backup/export.

Once hosted, configure `VITE_ANCHOR_URL` in Reader and `VITE_READER_URL` in Anchor with verified HTTPS production URLs and rebuild. Until then the companion links lead to source information, not fictional live applications.

## Can I download the applications?

**Yes, with important distinctions:**

- **[Download the GitHub source ZIP](https://github.com/srdataml-droid/worthkind-reader-anchor/archive/refs/heads/main.zip):** all source code, not a directly installable mobile app.
- **[Download built web files from GitHub Actions](https://github.com/srdataml-droid/worthkind-reader-anchor/actions/workflows/build-web-apps.yml):** open a **successful** build run and use the `worthkind-reader-web-files` and `worthkind-anchor-web-files` artifacts. These ZIPs contain separate compiled websites, **not Android APKs**, and may require GitHub sign-in. They work from a static web server; opening an HTML file directly is not guaranteed to work.
- **[Android developer preview APK artifacts](https://github.com/srdataml-droid/worthkind-reader-anchor/actions/runs/43475473538):** Reader and Anchor APKs, checksums and installation warnings, built 13 November 2026. These are **debug-signed**, not device-tested production releases. The repository is private, so GitHub access is required. Do not uninstall your existing phone app to install them.
- **[Check GitHub Releases for future production APKs](https://github.com/srdataml-droid/worthkind-reader-anchor/releases):** official APKs are not yet signed and published.
- **Browser installation:** supported browsers may offer **Add to Home screen** or **Install app** on the HTTPS-hosted web versions. That is a web app, not the Android APK. PWA offline functionality has not passed comprehensive device testing.

## Run locally

Use Node.js 22 or newer. In each of `apps/reader` and `apps/anchor`, install dependencies, then run `npm run dev`. Production builds run via `npm run build` from the respective app directories. Reader's build may omit unprovisioned local neural voice models using `WORTHKIND_WEB_BUILD=1 npm run build`; this **does not** make neural narration functional without supported models.

## Privacy and limitations

Fresh browser libraries and calendars start empty. The existing phone plan and its tasks, books, notes, payments, purchases, messages and memories remain untouched. No private phone data is imported into either web app. Browser local storage is not cloud sync; export backups regularly.

Reader needs additional testing for hosted narration, highlight anchoring and restored organizer data. Anchor Web remains a work-in-progress port that still needs complete scheduling conflict, repeat, overnight, rescheduling, undo and timezone validation. Browser alarms cannot guarantee delivery after the tab closes.

Read [the full web build brief](docs/WEB_BUILD_PROMPT.md), [release caveats](docs/WEB_RELEASE_STATUS.md) and both `SOURCE-STATUS.md` files before asserting production readiness. Future deployments should follow [Vercel monorepo instructions](https://vercel.com/docs/monorepos), with separate projects rooted at `apps/reader` and `apps/anchor`.

## Hosting and original Worthkind website (13 November 2026)
- Working Apps portal: https://worthkind-navy.vercel.app/ ; Reader: https://worthkind-navy.vercel.app/reader/ ; Anchor: https://worthkind-navy.vercel.app/anchor/ . HTTP entry pages and bundles were verified.
- This portal is not the original Worthkind movement website. The original source is `NIDHOGGR-shadow/worthkind`, which now contains `public/apps.html` as a dedicated Apps page. Its homepage, Hackathon, applications and admin features remain intact.
- The original movement website's Vercel project is not available through the currently connected accounts; publishing `/apps` on the historical live domain still needs that project's connected Vercel team.
- [Successful Android preview build](https://github.com/srdataml-droid/worthkind-reader-anchor/actions/runs/43475473538): Reader 1.8 APK SHA-256 `8d1aa41dab2f88362ac3bf3473e0634ef4ae136210ac4a76a7a06c69b8b90b5b`; Anchor 0.5.0 APK SHA-256 `be20121a5bea1c63b21b5dd10c84fcd15e28ca3a4e6019af8760b28a37bd8085`. These are not production signed and have not been physically installed during this release.
