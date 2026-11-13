# Worthkind Reader and Anchor

Source handoff for two usable web apps to be built and deployed on Vercel. This repository does not yet contain two deployable web apps and has not been connected to Vercel.

| Product | Current source | Status |
| --- | --- | --- |
| Worthkind Reader | `apps/reader` | Complete TypeScript/Vite source and Android shell; hosted build/model provisioning work remains. |
| Anchor | `native/anchor-android` | Android reference source with scheduler, routines and goals. A web port is required. |
| Anchor web | `apps/anchor` | Requirements placeholder; no implemented web app yet. |

Read [the complete build and deployment prompt](docs/WEB_BUILD_PROMPT.md) to continue in ChatGPT or a coding agent. Proposed deployment: two Vercel projects from the same repository, rooted at `apps/reader` and `apps/anchor`, with links between them.

## Personal data

This is a new repository with a clean history. It contains no phone database, personal daily tasks/routines, bedtime, purchases, books, reading notes, chat history or model/signing credentials. The phone plan remains on the phone. The earlier hardcoded personal preset and automatic study rotation were removed; generic optional routine builders remain. Fresh calendars/libraries must remain empty.

## Verification at handoff

- Reader TypeScript check passed on the copied source.
- Anchor's 18 existing routine, period planning and goals tests passed.
- Changed Android planner/period UI compiled against the Android API and existing app dependencies.
- The earlier Reader 1.8 and Anchor 0.5.0 test APKs were installed and opened on a phone; they are not included here. A new sanitized Android APK has not been generated.
- No new web deployment or complete browser feature validation is claimed. See each product's `SOURCE-STATUS.md` for known gaps and native build requirements.

Source snapshots were recovered from the existing Reader/Anchor work on 13 November 2026. Large speech/model packs, generated files, APKs, native runtime binaries, device backups and signing keys are excluded. Rebuild/provision dependencies according to the product documentation and applicable licenses.
