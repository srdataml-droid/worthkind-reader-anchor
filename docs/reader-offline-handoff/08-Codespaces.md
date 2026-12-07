# Codespaces execution guide

https://github.com/codespaces | https://github.com/srdataml-droid/worthkind-reader-anchor/tree/chatgpt/reader-offline-android

Use an existing authorized Codespace if available; if creation would incur cost, obtain approval. Work needs an actual shell or authorized remote connection; a GitHub connector alone is not a Codespaces terminal. Inspect account quotas and disk before downloading models. No new Actions jobs. Source control remains GitHub; use a separate local worktree or safe review branch after inspecting actual workflow triggers. The offline APK branch has a push-triggered workflow. PR #2 has PR-triggered verification. Do not push to either casually. Do not globally disable CI. If necessary, retain commits/patches locally and hand them off rather than generating CI charges. No credentials in the prompt or shell history.

## Baseline (from actual clone)
```sh
git status --short --branch
git rev-parse HEAD
git branch -a
find . -name AGENTS.md -print
ls .github/workflows
# Inspect all triggers and repository instructions before remote writes.
cd apps/reader
node --version
java -version
npm --version
df -h
```
Refresh refs without destructive reset, compare to baseline SHA. Use Node 22, Java 21, Android SDK platform 36/build-tools 36.0.0 as required by existing build; check actual Gradle/SDK requirements and available tools. Reuse npm, Gradle and pinned model caches; do not needlessly rerun setup. If SDK absent, install using official Android tools with available disk and authorized compute.

## Existing verified build path (adapt after inspecting source)
```sh
npm ci --no-audit --no-fund --onnxruntime-node-install-cuda=skip
node --experimental-strip-types --test checks/folder-tree.test.mjs checks/capability-registry.test.mjs checks/encrypted-backup.test.mjs checks/note-anchor.test.mjs
node checks/native-bridge.mjs
node checks/epub-retention.mjs
npm run check:playback
python3 scripts/prepare-native-piper.py
npm run models:prepare
npm run build
npx cap sync android
cd android
bash ./gradlew --no-daemon :app:testDebugUnitTest :app:assembleDebug
```
The original Actions build used `WORTHKIND_WEB_BUILD=1 npm run build` after attempting full pack preparation; this flag allows missing packs, so use the strict ordinary build when all required assets are available. If a reduced offline pack is intentionally chosen, verify actual contents, disable or label unavailable voices and document limits. Do not silently fall back. CUDA skip avoids a previously observed optional ONNX GPU binary download failure; browser WASM/native CPU Reader does not need that dependency's CUDA execution provider. `npm run check:reader-reliability` requires cached Kotlin dependencies; run after Gradle setup as appropriate.

## Inspect actual APK
```sh
APK=app/build/outputs/apk/debug/app-debug.apk
sha256sum "$APK"
"$ANDROID_SDK_ROOT/build-tools/36.0.0/apksigner" verify --verbose --print-certs "$APK"
"$ANDROID_SDK_ROOT/build-tools/36.0.0/aapt" dump badging "$APK"
"$ANDROID_SDK_ROOT/build-tools/36.0.0/aapt" dump permissions "$APK"
unzip -l "$APK" | grep -E 'native-piper|voice-packs'
```
Verify INTERNET is absent, package ID and version expected, asset set complete, notices included and signer matches intended upgrade. APK build does not establish physical acceptance. Download through Codespaces file explorer or an authorized transfer path; do not commit APK/model weights to Git. No fake sandbox link. Shut down unused compute according to user preferences and never delete a Codespace containing uncommitted work.
