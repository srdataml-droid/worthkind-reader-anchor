# Software requirements specification

| ID | Requirement | Verification |
|---|---|---|
| FR-01 | Launch offline without auth; no Android Internet permission | Fresh install + manifest/package inspection |
| FR-02 | Preserve application ID, origin and existing local data | Upgrade test with compatible signer and backup |
| FR-03 | Import supported real files; reject unsupported/corrupt safely | File fixtures, picker and low-space tests |
| FR-04 | Unique All Books; search/filter/sort and accessible navigation | UI and storage tests |
| FR-05 | Nested folder create/rename/move, branch expand, enter/breadcrumb | Unit + UI + restart |
| FR-06 | Add existing books/direct import; no physical duplicate by folder | Inspect stored IDs/bytes |
| FR-07 | Safe folder removal; separate book deletion | Deletion/confirmation/integrity tests |
| FR-08 | Render PDF/EPUB/TXT, preserve image/manhwa behavior | Actual fixtures and orientation |
| FR-09 | Resume progress and chapters; reading preferences and controls | Restart/seek/rotation tests |
| FR-10 | Notes/highlights/bookmarks, accurate anchors, edit/delete/export | Repeated-text, legacy and export tests |
| FR-11 | Real male/female Piper model selection with verified licences and offline sound | Model manifest + actual device inference |
| FR-12 | Keep existing engines working where available; display model state | Actual engine test matrix |
| FR-13 | Audio controls, background supported behavior and recovery | Screen-off, pause, seek, interruption, process kill |
| FR-14 | Encrypted export/restore; wrong password/tamper rejected | Crypto + actual file round-trip |
| FR-15 | Legacy ZIP compatible; bounded, loss-aware import/restore | Archive/duplicate/quota/interruption tests |
| FR-16 | Responsive Figma flows and accessible states | Actual screenshots, keyboard/TalkBack |
| FR-17 | Offline configuration and truthful privacy | Static/manifest/network audit |
| FR-18 | Verified APK delivery | Package, signature, SHA256, contents, physical install |

Nonfunctional: deterministic safe state transitions; no destructive default; explicit unsupported/error states; no secret logging; no external calls in Offline; no UI blocking on long inference or file operations beyond necessary feedback; measure memory, load time and APK footprint on representative devices rather than inventing thresholds. Support current Android min/target SDK verified from Gradle; do not promise other platforms. All FRs trace to PRD O1–O8 and weighted gates. Existing tests are baseline evidence, not acceptance of new changes.
