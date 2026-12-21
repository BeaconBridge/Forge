# Forge — Technical decision log

| ID | Date | Decision | Reason / impacted refs |
|---|---|---|---|
| D-01 | 2026-12-20 | Body-weight goal "achieved" = any in-window measurement equal to target at 0.1 kg canonical precision (doc 05 §4), though PRD BR-13 says "reaches". | 05 states it follows PRD intent and avoids unit-toggle flips. Crossing-target logic is a future product decision. BR-13, PRG-07, TST-07. |
| D-02 | 2026-12-20 | Repository stays local/private; deploy workflow is `workflow_dispatch` only and not enabled. | Kickoff instruction forbids public publishing without authorisation; GitHub Pages free tier generally needs a public repo (04 ADR-06, 08 §2). **Owner decision needed before release.** |
| D-03 | 2026-12-20 | Backup/record IDs validated as non-empty strings ≤100 chars (generated as UUIDs), not strictly UUID-format. | Keeps synthetic fixtures readable; uniqueness, ownership and reference integrity are still enforced. 03 §6. |
| D-04 | 2026-12-20 | One `previousSnapshot` map is stored on the draft (frozen at creation / exercise add) and removed on finish. | 05 §3.1 "freeze prior lookup where practical". |
| D-05 | 2026-12-20 | Zod 4 used for backup envelope validation; domain input validation is plain TS (`domain/validation`). | Untrusted input needs schema validation; forms need field-level messages. 04 §2. |
| D-06 | 2026-12-20 | Dates are passed as `YYYY-MM-DD` strings; all calendar arithmetic uses y/m/d on UTC *internally only*; "today" is injected from the device-local date at the app edge. | BR-02, TST-02. No UTC day slicing. |
| D-07 | 2026-12-20 | Exercise `loggingType` is immutable after creation (service never accepts it in updates). | 03 §4. |
| D-08 | 2026-12-20 | Editing a saved workout keeps sets "completed"; unchecked/invalid sets are dropped/blocked on save. | HIS-04, BR-04. |
| D-09 | 2026-12-20 | Chart x-axis is discrete sessions (one point per workout, evenly spaced) with the date as the label, and the UI says so. | 05 §3 permits explicit discrete labelling. |
| D-10 | 2026-12-20 | `registerType: 'prompt'`; Update button is disabled while a draft exists. | NFR-14, 04 §5. |
| D-11 | 2026-12-20 | Starter library trimmed to ~31 exercises / 12 activities (synthetic, editable). | LIB-01/03; content is not specified in docs. |
| D-12 | 2026-12-20 | Playwright browsers could not be downloaded in the build sandbox (network allowlist). E2E specs are authored but **not executed**. | Doc 07 requires E2E in CI; CI workflow installs browsers. |
| D-13 | 2026-12-20 | Calendar out-of-month dates use the muted colour rather than reduced opacity. | Measured contrast 6.87:1 (NFR-03). |
| D-14 | 2026-12-20 | `package.json` `overrides` pins `workbox-build`'s `glob` to 14.0.9 (which pulls `minimatch` ≥ 11.0.8). | Fixes 4 moderate advisories (GHSA-3g3m-2fjr-6pw4, GHSA-c6wh-w8c3-cv3g, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). vite-plugin-pwa 2.0.0 and workbox-build 7.4.1 are already the latest releases, so no upstream fix exists yet; `npm audit fix --force` would have downgraded vite-plugin-pwa to 1.1.0. workbox-build only calls `globSync(pattern, {cwd, follow, ignore})`, unchanged in glob 14. Built `sw.js`, manifest and the 16-entry precache list are byte-identical to before. **Revisit and remove the override once workbox-build ships a patched glob.** NFR-08. |
