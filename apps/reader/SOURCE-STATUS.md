# Reader source status — 13 November 2026

Complete current TypeScript/Vite Reader source, Android shell, folders, Manhwa collection, learning notes/highlights and narration-follow edits are included. Android manifest build settings target version 1.8 (code 13). TypeScript validation passes.

No private library, reading progress, notes, personal schedule, models, signing keys or APKs are included. Generated PDF assets and model packs are intentionally ignored. The current build script requires model packs: run the documented preparation step locally. A hosted web build needs an explicit user-controlled model provisioning strategy; an unprepared Vercel build will not work by simply importing this repository.

Known remaining work: folder/note data is separate from the full library backup; repeated quotes may highlight the first match; image-only Manhwa needs OCR for textual highlights; CBZ/CBR import is not implemented. Reader-to-Anchor activity sharing remains unimplemented. Browser functionality of the new organizer has not been fully tested. The earlier 1.8 APK was installed and launched on the phone; the source snapshot is not a claim of full feature validation.

## Android preview build — 13 November 2026
A new Reader 1.8 (`versionCode=13`) **debug-signed** Android APK was compiled successfully using GitHub Actions, including native Piper preparation and Android Gradle unit tests. CI run: https://github.com/srdataml-droid/worthkind-reader-anchor/actions/runs/43475473538 . APK SHA-256: `8d1aa41dab2f88362ac3bf3473e0634ef4ae136210ac4a76a7a06c69b8b90b5b`. Other neural voices are not bundled in the hosted-format build. The artifact is private, not a tested public production release. Do not uninstall an earlier differently-signed phone app to install this build; private library data can be lost. Device install and complete EPUB/PDF/TXT/narration tests remain.
