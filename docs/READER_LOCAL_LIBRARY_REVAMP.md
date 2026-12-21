# Reader local library revamp

Source design: https://www.figma.com/design/RHYnRkEyN5vUp0OE21zpcA/Untitled?node-id=11-78 (L07 Folders), and the X01 Offline home in the revamp section.

This change adds a folder-domain module with a typed boundary, nested folders, breadcrumbs, folder rename and move, selection of existing imported books, safe metadata-only folder removal, and validation before organizer restoration. Legacy v1 folder objects without parentId remain roots. Membership remains many-to-many, using existing book IDs; All Books continues to list imported files. No book is copied or uploaded for folder changes. The existing renderer and narrator are unchanged. Invalid/corrupt organizer data cannot be silently overwritten. Folder data is reloaded after a backup restore.

Run: cd apps/reader && npm run check:folders. Then npm ci, WORTHKIND_WEB_BUILD=1 npm run build, npm run check:reader-reliability. Test real Android device import, folder navigation, keyboard and touch input, legacy backup roundtrip, deleted book references, theme and screen sizes. This is not a finished Figma visual port, live online sync or production APK. No change to appId or signing.

Review handoff: use the existing Figma styles and icon assets when performing the visual port. Preserve existing Anchor and local narration behavior. Verify app-level typecheck and physical Android behavior before merging.

## Built-in capability registry

PDF, EPUB and TXT parsing now pass through a closed, versioned registry; the existing parsers and PDF worker behavior are retained. Piper, Kokoro and Kitten Nano factories use the same registry and create fresh engines only when requested. Invalid capability IDs fail closed. Native Piper playback is untouched. This is a trusted application-bundled architecture, not a third-party plugin marketplace, sandbox, or permission system. Do not load untrusted executable plugins. Run `npm run check:plugins` with Node 22; integrate and test the real parser and audio providers on the existing browser and Android build before merge.

## Local interactions follow-up

Folder navigation now supports expand/collapse and a separate open action. Folder creation and rename use native HTML dialogs with inline validation. Imports initiated in a folder attach successfully copied IDs to that exact destination, preserve existing membership, and keep completed copies in All Books if folder assignment fails. Retries preserve the original destination. Application display labels are updated to Worthkind Reader; package name, origin, storage keys and signing remain unchanged. Cross-store import and organizer writes are not atomic, so the UI explicitly reports partial success. Added four folder-domain tests. Full runtime, layout and upgrade verification remains pending.

## Encrypted backups

Password-protected backup format WKRBK001: random salt, random nonce, PBKDF2-SHA256 600,000 iterations and AES-256-GCM with authenticated header. No stored password and no silent fallback to plaintext. Legacy ZIP remains explicitly available. The 64 MiB limit constrains whole-archive memory usage but Android heap usage must still be measured. No claim of app-wide database encryption or transactional cross-store restore. Cryptography round-trip, tampering, wrong password and bounds tests are included. Run `npm run check:backup-crypto`; verify Android export/restore and existing ZIP compatibility before release.

## Annotation integrity

Text notes now retain the precise offset within a rendered passage; ambiguous legacy quotations do not highlight an arbitrary occurrence. PDF canvas users can add a note to the currently extracted passage (not a selectable PDF rectangle); exact PDF annotation geometry remains outstanding. Opening a saved note seeks without starting narration. Export fails explicitly rather than silently omitting damaged organizer data. Seven focused note-anchor tests included.

## Connected foundation

Added explicit Offline/Online mode, session-memory authentication and account-scoped metadata sync against actual Supabase endpoints, with an installation SQL source and five focused configuration/payload tests. No project has been provisioned; hosted API and RLS integration tests are not run. Private file upload, notes sync, sessions and communities remain unfinished. Android internet permission and privacy notice changed to support the optional connected build; no automatic uploads.

## Community implementation

Connected text community workspace, category/channel creation, private book groups, one-time invitations and message CRUD have been wired to actual PostgREST and RPC endpoints. SQL enables RLS and separates private invite data from the public API. Audio and shared reading positions require the real media and session services and remain unimplemented. No data is provisioned or hosted yet.
