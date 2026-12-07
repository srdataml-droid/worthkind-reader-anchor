# Test and release plan

## Test suites
Use the existing locked Node environment. Run targeted checks before expensive builds. Run full existing regression scripts and new test coverage on the actual changed commit. Save logs without user content.

| Test area | Required cases |
|---|---|
| Folder domain | Legacy roots, nested depths, cycle prevention, duplicate siblings, moves, removal, multiple memberships, direct import and retries |
| UI library | Real import selection, All Books, search, filters, empty folders, orientation, process restart, file failure, no duplicating bytes |
| Documents | Representative valid/malformed PDF/EPUB/TXT, long books, image-only pages, current manhwa behavior, chapter order, zoom/auto-scroll, saved positions |
| Notes | Repeated quotations, exact offsets, ambiguous legacy notes, stale selection across books, edits/deletes, export current content, PDF fallback honesty |
| Voices | Actual known model hashes/licences, male/female Piper, existing supported Kokoro/Kitten, missing/invalid packs, preview, sound, seek, speed, interruption, screen-off, restart, memory/storage |
| Backup | AES-GCM exact round-trip, bad passwords, tamper/header/bounds, legacy restore, corrupt organizer, duplicate IDs, oversized/decompression risks, partial failure/recovery, preserve unrelated data |
| Offline | Airplane mode, no network at startup/import/reading/narration/backup; no Internet permission and local-only CSP; no auth or hidden cloud paths |
| UI acceptance | Mobile, tablet, landscape, themes, large text, TalkBack, keyboard and error/empty/loading states against Figma |
| Release | Actual APK install, package ID, version, signature compatibility, SHA256, included assets, existing data upgrade with backup |

## Device acceptance
Browser tests do not validate native file picking, audio output, background service, Android signing, storage permission or real device performance. Run on real Android devices when authorized; record exact device/OS, commit, app version, fixture, action, expected/actual, pass/fail and evidence. Emulator can verify many native flows but does not replace final physical testing. No using user's only library as destructive fixture. Use test copies, preserve backups and original install.

## Acceptance report template
```
Branch / SHA:
Device / OS / signer:
Requirement ID:
Test command or steps:
Expected / actual:
Evidence:
Status (implemented / tested / unverified / blocked):
Defect / rollback:
```

## APK release checklist
Build in Codespaces (not GitHub Actions), confirm Gradle success, inspect APK with apksigner and aapt, validate package com.novaxis.localreader, version and absence of INTERNET, list/verify bundled model assets, record size and SHA256. Deliver actual downloadable APK/ZIP from authorized storage or workspace, not a made-up URL. Preserve prior artifact as rollback reference. Debug signed personal test only; release signer, model licence review, support details and store policies still require approval. Do not uninstall older signed app to force upgrade. Mark unknowns explicitly.
