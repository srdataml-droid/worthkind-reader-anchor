# Offline completion gates — 100% of this edition

The earlier 25/50/75/100 full-product milestones included online work. They no longer measure the requested offline delivery. These proposed weights measure the offline scope independently, by acceptance evidence. A gate earns points only when all its criteria pass. For finer reporting show requirement statuses separately; never infer completion from commit count or Figma frames.

| Gate | Weight | Evidence required | Baseline at handoff |
|---|---:|---|---|
| A: safe source and offline configuration | 10 | Current source inspected, baseline APK signature/package/permissions verified, no automatic Actions, no online entry, data upgrade plan | Prior APK build passed; current development baseline and signing upgrade need audit |
| B: library and folders | 20 | Real import, nested/folder membership, All Books, move/rename/remove, restart and error tests | Implemented source and focused checks; device workflows pending |
| C: reader and knowledge | 20 | Format and position regressions, notes/highlights/bookmarks/export, manhwa existing behavior, ambiguity/rotation/device tests | Core and anchor tests passed; exact PDF annotations and device UX incomplete |
| D: offline voices | 20 | Male/female Piper actual voice and model licence evidence, other installed engines, playback controls, real offline sound/background/interruptions | Existing assets prepared; only native Lessac packaged explicitly checked; actual voices and device acceptance pending |
| E: backup and privacy | 15 | Round-trip, legacy, tampering, limits, restore interruption/quota, no loss, offline policy | Crypto tests passed; real restore and cross-store safety unverified |
| F: Figma and accessibility | 10 | Approved screen mapping, responsive screenshots, keyboard/TalkBack, real interaction states | Design exists; exact implementation parity not verified |
| G: APK acceptance | 5 | Codespaces-built artifact, checksum/signature/permissions/contents, physical install and upgrade result | Previous debug APK successful; new Codespaces and physical acceptance pending |

No exact earned percentage is asserted at handoff because complete gate-by-gate device evidence is missing. Report for each gate: weight, accepted criteria, pending criteria, test links and blocking reason. Total accepted weights = verified completion. This weighting is a proposed reporting choice, not a founder-approved change in feature requirements. Never move an unverified requirement into a completed gate just to reach 100%.
