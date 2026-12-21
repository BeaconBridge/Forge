# Forge — Training Journal

A private, local-first athletic journal for iPhone (installable PWA). Strength workouts and recreation in one
calendar, with trends, goals and RPG-style progression. **All data stays on the device** — there is no backend,
account, analytics or paid service.

Spec: see [`docs/`](docs) (PRD 01 is authoritative). Status: [`docs/PROGRESS.md`](docs/PROGRESS.md) ·
Decisions: [`docs/DECISIONS.md`](docs/DECISIONS.md) · Test evidence & limitations: [`docs/TEST-RESULTS.md`](docs/TEST-RESULTS.md).

## Requirements
Node ≥ 22 (see `.nvmrc`), npm.

## Develop
```sh
npm ci
npm run dev          # http://localhost:5173 (service worker is only active in production builds)
npm run typecheck
npm run lint
npm test             # Vitest: domain, services (fake-indexeddb), components, app flows
npm run build        # tsc + vite build → dist/
npm run preview      # serve the production build (service worker active)
npm run test:e2e     # Playwright (needs: npx playwright install chromium webkit)
```
Use `FORGE_BASE=/forge/ npm run build` (and `npm run preview`) to build for a GitHub Pages project site; the default
base is `/`. The base, manifest `scope`/`start_url` and service worker are all derived from it.

## Phone testing
A phone cannot reach your desktop's `localhost`, and service workers require HTTPS. Use a private HTTPS preview
host for pilot devices and a **separate origin from production** (IndexedDB is origin-scoped). See `docs/08`.

## Deploy (not enabled)
`.github/workflows/deploy.yml` is **manual-only** (`workflow_dispatch`). GitHub Pages's free tier generally needs a
public repository; do not enable it until you have decided that is acceptable (DECISIONS D-02). Never commit real
backups (`forge-backup-*.json` is git-ignored) or personal data.

## Install on iPhone
Open the production URL in Safari → Share → Add to Home Screen → open from the new icon → create a profile (or
restore a backup). Export a backup from **Profile → Data & backup** regularly: browser storage is not a backup.

## Layout
`src/domain` pure rules (dates, units, analytics, goals, XP, validation) · `src/data` Dexie schema ·
`src/services` owner-scoped transactional use-cases + backup · `src/features` screens · `src/components` shared UI ·
`src/pwa` update/offline state · `tests/e2e` Playwright · `docs/` specs.
