# Prompt anatomy and specialized assignments

## Anatomy
Every implementation prompt should contain: **role**, exact product and objective, repository/branch/SHA and authoritative design, existing evidence, binding scope/exclusions, ownership and permitted paths, execution rules, acceptance criteria, commands/testing environment, deliverables and blocker handling. Provide exact links and current state once. Ask agents to inspect real files before changing them, not reconstruct from summaries. Keep one integration owner. No overlapping writers, force pushes, unauthorized cost, fake features or claims. Progress is earned by gates in 03, not time spent.

## ChatGPT Work — master
Use `00-WORK-MASTER-PROMPT.md` in full with this ZIP. Work is lead executor/integrator if actually connected to Codespaces. Audit current HEAD, inspect Figma and source, implement offline scope, run tests, fix and retest, deliver APK and evidence. Do not call Actions or touch remote databases. If shell/access unavailable, complete feasible work and state exactly what remains blocked.

## Codex — integration and Android release
```
Act as Worthkind Reader's Android and integration engineer. Read current handoff package and master prompt. Repo srdataml-droid/worthkind-reader-anchor; base chatgpt/reader-offline-android at 6388a3022baed62c24ccd18e0e0bf941f39c6c27 (refresh actual HEAD). Master Figma https://www.figma.com/design/RHYnRkEyN5vUp0OE21zpcA/Untitled. Work owns integration unless explicitly reassigned. Use exclusive worktree/path ownership; inspect repository instructions. Offline only: no auth, cloud, community, audio rooms or other backend. Preserve package com.novaxis.localreader, storage, compatible upgrades and Anchor. Review local data/backup safety, parser/annotation integrity and native Piper voice lifecycle. Implement missing real male/female Piper choices with verified licences/hashes, preserve actual existing engines and validate audible offline playback. Test existing and new code in Codespaces, not Actions; inspect workflows and don't push/PR if it triggers Actions. Fix and retest. Build actual APK only after checks; verify signer, package, permissions, assets, checksum and report physical-device blockers. Do not merge main or make paid changes without approval. Return exact diff, SHA, commands/output and artifact. No fake success.
```

## OpenCode — Figma frontend and local UX
```
Act as Worthkind Reader client engineer. Use the attached current offline PRD, TDD and UI spec, exact existing Capacitor TypeScript source and master Figma. Work in a dedicated worktree with paths assigned by the integration owner. Implement the actual offline library, nested folder tree, All Books, import/select, reader, manhwa, note/highlight, audio and storage/privacy screens; reuse existing working domain services and visual components. Keep offline indicator, no online controls or requests. Do not rename the app package or replace native implementation. Build responsive layouts, empty/loading/error states and accessibility. Use real local data fixtures and Playwright/browser screenshots to compare against Figma; no mock backend. Test on browser/emulator/physical device only where actually available. Do not change shared storage schema, model contracts, native code or lockfile unless assigned; no conflicting writes. Codespaces only for builds; no Actions-triggering remote writes. Return verified changes and screenshots, requirement/test evidence and blockers. Integrator reviews before merging.
```

## Independent QA — test only
```
Act as independent offline Reader QA. Inspect exact commit and actual APK/browser build; compare to current Figma and requirements O1–O8/FR-01–18. Use isolated test data and profile; never access personal books or delete user's install. Verify folders/All Books, document formats, annotations, actual voice availability, offline mode, backup/restore, accessibility, rotation and storage. Record reproducible failures, severity, screenshots, expected/actual and device/OS. Browser tests cannot prove actual Android sound or signed upgrades. Do not change source, deploy, spend, run Actions or claim unsupported functionality. Return findings to integrator.
```

## Continuation prompt
```
Continue the unfinished offline gates from the last evidence report. Read current branch and uncommitted work first. Do not repeat already verified work without a regression reason. Implement, test, fix and retest the highest priority remaining local functionality. No online scope or GitHub Actions. Keep exact acceptance evidence and deliver actual APK when gates and environment allow. Report only verified completion and blockers.
```

## Handoff template
```
Owner / assigned paths:
Branch / base SHA / final SHA:
Changes made and files:
Current gate and accepted requirements:
Exact verification commands/results:
Physical device and actual audio status:
Figma screen IDs / screenshots:
APK location / package / version / signer / SHA256:
Data migration, rollback and compatibility:
Unverified or blocked items:
Remote writes/CI usage (must be none without authorization):
Next owner and exclusive paths:
```
