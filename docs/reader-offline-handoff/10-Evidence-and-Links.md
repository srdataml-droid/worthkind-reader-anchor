# Evidence ledger and required links

Verified on 2 December 2026: offline branch head and PR head unchanged, artifact still available, job logs show native Piper and full local speech preparation succeeded and Android Gradle build succeeded. No new execution was started during this handoff.

| Resource | Link / exact reference |
|---|---|
| Source | https://github.com/srdataml-droid/worthkind-reader-anchor |
| Offline branch | https://github.com/srdataml-droid/worthkind-reader-anchor/tree/chatgpt/reader-offline-android |
| Offline starting commit | https://github.com/srdataml-droid/worthkind-reader-anchor/commit/6388a3022baed62c24ccd18e0e0bf941f39c6c27 |
| App source | https://github.com/srdataml-droid/worthkind-reader-anchor/tree/chatgpt/reader-offline-android/apps/reader |
| Existing delivery notes | https://github.com/srdataml-droid/worthkind-reader-anchor/blob/chatgpt/reader-offline-android/docs/READER_OFFLINE_ANDROID.md |
| Deferred connected PR | https://github.com/srdataml-droid/worthkind-reader-anchor/pull/2 |
| Connected PR head | https://github.com/srdataml-droid/worthkind-reader-anchor/commit/d517dbe4a8cc93fcf4aaea452f6847740b72b5e8 |
| Prior focused CI success | https://github.com/srdataml-droid/worthkind-reader-anchor/actions/runs/46752310722 |
| Offline APK build success | https://github.com/srdataml-droid/worthkind-reader-anchor/actions/runs/46787162464 |
| Existing offline ZIP download | https://github.com/srdataml-droid/worthkind-reader-anchor/actions/runs/46787162464/artifacts/15560068420 |
| Master Figma | https://www.figma.com/design/RHYnRkEyN5vUp0OE21zpcA/Untitled |
| Revamp section | https://www.figma.com/design/RHYnRkEyN5vUp0OE21zpcA/Untitled?node-id=31-917 |
| Historical Brilliant canvas | https://brilliant.design/playground?seed=cg-cw8a910vvqeod87zd2hx |
| Codespaces | https://github.com/codespaces |
| Codespaces documentation | https://docs.github.com/en/codespaces |

## Existing verified build
Artifact 15560068420, `Worthkind-Reader-1.9-offline`, 304,201,913 bytes (~290 MiB) ZIP, not expired at check. App name Worthkind Reader, version 1.9-offline/versionCode 14; package ID com.novaxis.localreader. Build workflow passed package, signature, no INTERNET and native Lessac model presence checks. Logs show `Prepared native Piper and sherpa-onnx 1.13.8 for Android`, `Local speech assets are ready. The app does not download models when it runs.`, and `BUILD SUCCESSFUL`. Full pack preparation success is not proof of playback; inspect actual ZIP contents/INSTALL-NOTICE and SHA256SUMS before installation. Artifact not downloaded or rehashed in this handoff. Debug signed, not commercial release.

Earlier connected PR: 46 focused checks and 15 reading/playback regression checks reported passing; isolated PostgreSQL access tests passed on the final successful run. Offline workflow excluded online tests and passed its designated tests. Neither isolated DB tests nor online design is proof of hosted services. No dedicated Reader database provisioned; not required now. Figma earlier audit: 110 native editable screens, 41 reusable components, 400 instances, five component variant sets; 22 further screens and 128 prototype links created, two rejected connections. Full visual QA not completed. Do not count screens as working functionality.

## Known gaps and choices
- Actual device sound, compatible signed upgrade, native folder and backup workflows, all current model choices and precise Figma parity not accepted. Native Piper explicitly supports Lessac; male/female model additions require actual review, not assumption.
- Existing encrypted backup limit 64 MiB. Cross-store restore not proven atomic; exact PDF rectangle anchoring not implemented. CBZ/CBR and OCR not claimed. Review current source before fixing or changing feature scope.
- Current folder membership multiple; preserve implementation over earlier proposed single-folder design. Proposed progress weights are a reporting choice. Native offline branch disconnects online UI and removes network permission; connected PR kept separately.
- Codespaces access, current quota and signing credentials not established in this handoff. User has explicitly prohibited new Actions builds. Existing branch has push-triggered APK workflow; PRs can trigger focused verification. Do not push unless triggers are safely avoided.
- Legal/model licence and release signing must be resolved before public/commercial APK distribution. No new paid resources, production merge or source changes were made in this handoff.
