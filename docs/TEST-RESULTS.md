# Forge — Test results and known limitations

Run in the build sandbox (Node 22, jsdom + fake-indexeddb). **Not** real-device results.

| Check | Result |
|---|---|
| `tsc -b --noEmit` (strict, noUncheckedIndexedAccess) | pass |
| `eslint .` | pass (0 errors, 0 warnings) |
| `vitest run` | 7 files, 82 tests pass |
| `vite build` (also with `FORGE_BASE=/forge/`) | pass; SW generated, 16 precache entries (~968 KiB) |
| Served build smoke test (base `/forge/`) | manifest (scope/start_url `/forge/`), sw.js, icons, index all 200 |
| Playwright E2E (`tests/e2e`) | **authored, NOT executed** — browser download blocked in sandbox |

## Coverage by test ID (doc 07)
Covered: TST-01–09 (pure), TST-10–18 (IndexedDB integration incl. isolation, drafts, idempotent finish, backup round-trip,
bad/foreign/oversize files, rollback), TST-20/21/22/24/26 (partial, jsdom component/app flows), TST-32 (domain only).
Not covered: TST-19 (DB migration — only schema v1 exists; unknown-schema *backup* rejection is tested), TST-23 (chart
a11y text only by construction), TST-25/27/28/29/30/31 (browser/offline/update/a11y scan — E2E or device), UAT-01–17.

## Measured
- 1,000-session synthetic fixture: all projections ≈ 12 ms (Node). Warm launch / interaction latency on iPhone: **unmeasured**.
- Palette contrast (computed): all text/background pairs ≥ 4.5:1 (lowest: muted text on info banner 6.27:1; input border 4.76:1).

## Known limitations / unverified
- No visual inspection or screenshot of the UI was possible; layout at 320–430 px is unverified.
- Service-worker install, offline reload, prompted update with a live draft: **unverified in any real browser**.
- Nothing has been tested on a physical iPhone (Safari or Home Screen mode); VoiceOver, Dynamic Type, keyboard/safe-area
  behaviour, Files export and storage eviction are all unverified.
- Rest timer has no sound/vibration/notification (by spec); timers derive from timestamps.
- Multi-tab schema-upgrade (`versionchange`) handling is not implemented.
- Bundle contains third-party library strings that look like URLs (error messages); the app makes no network requests
  other than static assets (not yet verified by network capture).
