# Product requirements — Worthkind Reader offline

## Product and journeys
Android-first, one existing app. Startup -> offline library -> import or select book -> read or listen -> capture knowledge -> resume later -> back up and restore. No account or Internet needed. Home, Library, All Books, folder detail, reading canvas, voices, local storage and settings are the main destinations. Offline indicator, not a working online toggle in this edition.

| ID | Requirement | Acceptance |
|---|---|---|
| O1 | Offline identity and startup | Fresh install opens library in airplane mode; existing compatible install retains books and settings; app label correct; INTERNET permission absent |
| O2 | File import and organization | PDF/EPUB/TXT real files, search/sort/filter, list/grid, nested folders, chevrons, enter/back/breadcrumb, choose imported books, direct import, safe move/rename/remove; All Books unique; folders can reference one book without duplicating bytes |
| O3 | Reading | PDF original pages/zoom; EPUB/TXT reading and chapters; image-based/manhwa existing mode, auto-scroll, zoom and rotation; position persistence and resume; unsupported formats explicit, no false OCR/CBZ/CBR claim |
| O4 | Knowledge | Create/edit/delete notes and highlights, exact text anchor or unambiguous recovery, bookmarks, revisit without autoplay, export actual selected notes; PDF annotation limitations explicit |
| O5 | Narration | Existing engines preserved; actual local Piper male/female selectable and playable; verify model integrity and availability; pause/resume/seek/speed, background native capability, interruptions, recovery; no runtime network |
| O6 | Backup/privacy | Password encrypted backups, legacy ZIP import, honest size limits, safe restore validation, non-destructive error handling, no secret retention or automatic upload; local storage and file-management UX |
| O7 | Design/accessibility | Current Figma offline flows, reusable existing tokens/components, clear typography, phone/tablet/landscape, keyboard/TalkBack, light/dark and useful empty/loading/error/success states |
| O8 | Release | Regression suite green in Codespaces, real device acceptance, package identity and signature verified, APK SHA-256 and install instructions, explicit test vs production signing |

## Acceptance examples
- A user creates Study > Physics, imports a PDF directly there, adds an existing EPUB without a duplicate file, navigates through chevrons, removes a leaf folder and still sees both books in All Books. Parent removal must not silently discard subfolders.
- The reader restarts without connectivity, returns to the exact saved passage and can play a verified local voice. Missing voice pack is disclosed before playback, not silently downloaded.
- Repeated text within a passage highlights the selected occurrence. Ambiguous legacy annotation is preserved but not assigned to arbitrary text. Notes export reflects current edits and deletions.
- Wrong backup password and modified ciphertext fail before writing any restored content. Restore safety is proven on disposable data before user data is involved.
- Android rejects a mismatched signer; existing install is retained, not uninstalled. Any separate test package strategy requires founder approval and does not prove upgrade compatibility.

## Deferred
Online account, sync, private cloud library, Discord-inspired community channels, text/audio groups, live reading, percentage assignments, host controls, recordings, public catalogue, rights review and commercial payments. Existing connected source work is retained in PR #2, but is not enabled or a requirement for the offline APK. Enhancements such as OCR, CBZ/CBR, cloud TTS, iOS and arbitrary third-party executable plugins require separate scope/review. No unverified capability is advertised.
