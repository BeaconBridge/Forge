# Forge — Testing and User Acceptance Strategy
Version 1.0 | 2026-12-20 | Test design; execution pending
Source: PRD v1.0 §§7–11 and documents 02–06. Goal: prove local integrity, actual iPhone usability and offline behavior before real records depend on the app.

## 1. Approach and environments

| Layer | Tool | Focus / run cadence |
|---|---|---|
| Static | TypeScript strict, lint | Every commit/CI; no implicit any in domain/data code. |
| Unit | Vitest | Pure date, load, analytics, goals, XP, name normalization and validation functions. Every PR. |
| Repository/integration | Vitest + fake-indexeddb plus real browser tests | Owner scope, atomic draft completion, transactions, uniqueness, conflicts, backup/migration. Every PR. |
| Components | React Testing Library | Labels, inputs, filters, focus, form errors, status, navigation, no-data rendering. Every PR. |
| Browser E2E | Playwright Chromium & WebKit | Production static preview, multi-session flows, refresh, offline/service worker where supported, storage tests. CI and pre-release. |
| Real device | Safari + installed Home Screen PWA on actual iPhones | Installation, airplane mode, app switching/kill, keyboard/safe area, backup Files workflow, accessibility, updates. Release gate. |

Desktop/webkit simulation cannot certify real iPhone support. Record device model, iOS version, browser/installed mode, app version, schema version, origin and test date. Use the pilot group's actual versions. Test separate test origins and synthetic profiles only until production release. No real weight/health records in tests or screenshots. Ensure browser QA starts from fresh isolated contexts; test refresh within same context where relevant.

## 2. Test fixtures

- Synthetic owners A and B with disjoint UUIDs but identical names to prove ownership is not display-name based.
- Default catalog plus custom exercise, custom activity, archived referenced definition, same normalized name attempted.
- Six routines with varied planned sets; draft with incomplete row; same-day strength/recreation.
- 05 §6 exact analytics vectors, including weighted/reps-only, draft, foreign record, and goal date cases.
- Boundary dates: 2026-12-31 / 2027-01-01, 2028-02-29, a Monday/Sunday, DST transition and large timezone offset. Inject local date rather than using UTC date slicing.
- Backup fixtures: good v1, same/different owner, malformed JSON, unsupported schema, missing references, duplicate IDs, invalid date/number/unit and invalid discriminated union. Future migration fixtures created per release.
- Performance fixture: 1,000 sessions; each strength has realistic multiple exercises/sets with deterministic data. No random data in expected-value tests.

## 3. Automated test cases

| ID | Layer | Test | Expected / pass criteria | Trace |
|---|---|---|---|---|
| TST-01 | Unit | Decimal kg/lb conversions, no repeated round loss, original entered values | 100 lb = 45.359237 kg; toggling view twice preserves stored load. | BR-05, PRO-06 |
| TST-02 | Unit | Date construction/range and leap/year/month/DST cases | Correct Monday/Sunday and month inclusive boundaries, no UTC day shifts, invalid dates rejected. | BR-02, CAL-02, CAL-05 |
| TST-03 | Unit | Session eligibility and summaries | 05 §6 exact week 2/3/365, month 3/3/405; draft and foreign excluded. | BR-01–04, CAL-06 |
| TST-04 | Unit | Weighted and reps-only set validation, missing or invalid weight/reps | Invalid completion blocked; reps-only valid null load; zero external load accepted only as explicit weighted value. | BR-04, TRN-05, TRN-06, TRN-12 |
| TST-05 | Unit | Exercise timeline and PR formulas | 05 §6 heaviest, volume, Epley, single actual load, >10 reps excluded, no-data null, date filters. | BR-06–08, PRG-01–04 |
| TST-06 | Unit | Previous performance | Latest session before new draft date/time; same-day earlier completion allowed, later backdated session excluded; no-match em dash. | BR-09, TRN-07 |
| TST-07 | Unit | Goal states with inclusive windows | Scheduled/active/achieved/expired, edits/deletions, activity count/minutes, custom IDs, body-weight difference and no invented percent. | BR-11–14, PRG-05–09 |
| TST-08 | Unit | XP/attributes/achievements | 390 XP level 2 / 140 XP remainder; distinct dates, relock after deletion, no dose/weight reward. | BR-15–17, PRO-01–04 |
| TST-09 | Unit | Name normalization, schemas, text constraints | Whitespace/case duplicates detected; invalid units/nonfinite values, malformed input rejected. | BR-19, LIB-02–06, NFR-08 |
| TST-10 | Integration | Onboard + seed + settings transaction | Atomic profile, stable IDs across reopen, empty real data, duplicate owner prohibited. | USR-01–05, DAT-01, NFR-05 |
| TST-11 | Integration | Cross-owner query and mutation | Foreign ID lookup/update/delete rejected; same name allowed across owners; all aggregates owner scoped. | USR-02, NFR-07, NFR-09 |
| TST-12 | Integration | Create/rename/archive custom definitions | Stable ID, history/trends retained; pickers ignore archived definitions; normalized uniqueness. | LIB-01–06, BR-19 |
| TST-13 | Integration | Routine snapshot and editing | Six routines; duplicate creates new IDs; changing routine or ordering leaves existing sessions unchanged. | TRN-01–04, HIS-06, BR-10 |
| TST-14 | Integration | Concurrent draft creation, debounce + commit | At most one draft per owner, stale revision blocked; durable committed values after reload. | TRN-09, NFR-05, NFR-09 |
| TST-15 | Integration | Finish session twice/transaction failure | Same ID one completed session; invalid set blocked; unchecked excluded; injected failure restores draft. | TRN-10–12, NFR-13 |
| TST-16 | Integration | Save/edit/delete recreation & workout | Record date/duration/sets change; all affected projections refresh; deleting one doesn't alter another. | REC-01–04, HIS-04–05 |
| TST-17 | Integration | Valid backup round trip | Schema/IDs/profile/routines/drafts/goals/measurements/settings restored; normalized contents equal, computed results match. | DAT-01–03, BR-18 |
| TST-18 | Integration | Bad/oversized/foreign backup / failed restore | Rejected before mutation or full rollback; explicit foreign replacement warning; no merge. | DAT-03–05, NFR-08–10 |
| TST-19 | Integration | Migration / incompatible version | Transaction failure leaves old data intact; unknown schema blocks writes; successful migration retains owner/relations/draft. | PWA-03, NFR-14 |
| TST-20 | Component | Calendar marking and selected-date period | Tap date then switch Week/Month, labels and values agree with data; Today works; both markers readable. | CAL-01–08 |
| TST-21 | Component | Workout multi rows, custom selector, timers | Fields labelled, complete one row does not complete others, add/reorder/delete works, expired rest display from timestamp; preserve draft focus. | TRN-03–12, LIB-07 |
| TST-22 | Component | Forms and feedback | Invalid date/duration/target message; pending state; save failure retains form; successful save feedback only post-commit. | REC-02, PRG-05–09, NFR-13 |
| TST-23 | Component | History filter/details and chart empty states | Correct filters; detail values; chart accessible textual summary; no fabricated zero or placeholder. | HIS-01–03, PRG-01–04, NFR-03 |
| TST-24 | Component | Profile, preferences, backup warning | Correct numeric XP and achievements; unit change, name save, optional body records; clear confirmation. | USR-04, PRO-01–07, DAT-05 |
| TST-25 | Browser | Owner A and B independent contexts | Complete sessions on A, B remains empty; asset network requests only, no personal payload. | USR-02, NFR-07 |
| TST-26 | Browser | End-to-end strength/recreation, refresh, custom types | Real persistence, restore draft, same-day stats, date edit/delete, goal updates. | UAT-02–11 |
| TST-27 | Browser | Cached static app offline after load | Offline reload/route navigation and complete both activity types, query local analytics and export backup. | PWA-02, NFR-04 |
| TST-28 | Browser | Two builds and service worker update | Active draft is not interrupted, prompt visible, apply after safe save; migrated storage survives; stale caches cleaned within Forge namespace. | PWA-03, NFR-14 |
| TST-29 | Browser | Accessibility and responsive widths | 320/375/390/430px plus large font, labelled navigation, focus and no overflow; automated scan plus manual contrast/VoiceOver. | NFR-02–03 |
| TST-30 | Browser | Portability via file fixture and restored counts | JSON import/export verified; invalid file and foreign owner handling. | DAT-02–05 |
| TST-31 | Browser | Routine share optional and CSV optional | Validate allowed contents; no sender history/measurements; fresh IDs; CSV columns documented. | TRN-13, DAT-06 |
| TST-32 | Browser | 1,000 synthetic sessions performance pilot | Record warm launch target <2s, interactions <250ms, refresh <1s; investigate missed targets. | NFR-06 |

Repository tests inject failures before/after transaction attempts; use actual browser IndexedDB for durability/transaction-specific behavior as fake-indexeddb is not an iOS substitute. Test multiple tabs and stale revision. Include one simulated quota failure and corrupted data path; do not attempt to fill real pilot device storage.

## 4. Manual UAT scripts (PRD UAT-01–17)

Preconditions: a deployed HTTPS test build, two test iPhones with separate install contexts, test backup JSON and synthetic profile names. Record pass/fail/blocked, actual result, device/app version and evidence (no real personal data).

| UAT | Steps | Expected |
|---|---|---|
| UAT-01 | On A/B open same URL online, install as web app, create different profiles; log one activity on A. | Independent owners and records; no login/paid app required. |
| UAT-02 | Create sixth routine, add custom Smith Machine Incline Press, insert into two routines, relaunch. | All saved and picker/chart/library references persist. |
| UAT-03 | Start six-exercise routine; enter/check 2 sets, switch apps/force-close; reopen; finish several more sets; tap Finish twice rapidly. | Committed draft resumes, rest/elapsed displays correct state, exactly one saved workout, unchecked excluded. |
| UAT-04 | Add Rock Climbing as custom type, record 60 min; relaunch, log another, select in activity goal. | Reusable independent type; two sessions in history. |
| UAT-05 | With isolated fixtures on selected day, log 50-min lifting + 90-min recreation. Switch Week/Month; select prior week. | 2 markers, 1 workout, 1 recreation, 2h20m for isolated period; other date recomputes. |
| UAT-06 | Move December to January and February leap-year fixture; select Sunday/Monday. | Correct grid, boundary dates and summaries. |
| UAT-07 | Complete routine then edit/archive it; edit completed session date and sets; delete another. | Routine changes do not rewrite history; totals, charts, goals, XP recalc. |
| UAT-08 | Save 05 fixture sets/reps-only, change metric/range/exercise. | Exact formula results; no 1RM for reps-only/no qualifying sets, date labels correct. |
| UAT-09 | Create strength and activity goals incl. custom type; add inside/outside-window activity; compare due-date states. | Matching target counts, dates, achieved/expired; edits/deletion correctly change result. |
| UAT-10 | Add two dated body weights; create goal; revise earlier measurement. | Latest value and numerical difference correct; no prescribed pace. |
| UAT-11 | Log milestone threshold, retry save, delete qualifying record. | XP matches deterministic rules; no duplicate XP; achievement reflects remaining records. |
| UAT-12 | Successfully cache app online; enable airplane mode; force-close/open; complete workout and recreation; see history/charts; export to Files. | All must workflows local. After reconnect no duplicate uploads/sessions. |
| UAT-13 | Export A backup; restore into fresh test install; test invalid and different-owner file without confirming. | Record counts, IDs, settings and computed totals match; invalid no loss; foreign warning. |
| UAT-14 | Install prior build with active draft; deploy test upgrade; run during live draft; save/exit; apply. | No abrupt reload; compatible migration preserves full data and draft. |
| UAT-15 | Test all 5 tabs with VoiceOver, text zoom, keyboard, portrait and bottom safe area. | Controls labelled, reachable, readable; no obstruction; contrast checks pass. |
| UAT-16 | Inspect compiled assets and browser network plus hosting settings/fees; repeat offline. | No personal data/secrets, no telemetry, no required paid service. |
| UAT-17 | Enter 155 lb sets, switch preference kg, view prior data/goal/chart, switch back. | Equivalent kg and unchanged canonical/original values. |

Optional UAT: import shared routine with custom exercise, verify fresh IDs and no private source history. Run performance on actual pilot phones with synthetic 1,000 records; report actual measured results, don't assume.

## 5. Release evidence and defect handling

| Severity | Criteria |
|---|---|
| Critical | Data loss/corruption, exposure or cross-owner mix, nonrecoverable app crash, backup destructive failure. Blocks all release. |
| High | Core workflow fails, incorrect metrics/units or duplicate sessions, offline failure, unusable essential control. Blocks release. |
| Medium | Non-core functionality degraded or workaround present; review before release. |
| Low | Cosmetic or minor copy issue. |

Record defect ID, requirement/story reference, environment/build, reproduction, expected/actual, severity, evidence and retest result. Keep critical/high at zero, all Musts passing. Should/Could deferrals recorded with rationale. Maintain acceptance matrix mapping PRD refs to story IDs (06) and test IDs here. Regression suite reruns prior tests before deployment. Final product owner signs release decision, not just documentation approval.

## 6. Pilot plan

After release gate, share URL with 3–5 users for two weeks. Ask each to install independently, complete multiple sessions if they choose, create custom type, inspect calendar/goal, export a backup. Collect direct feedback privately and only with consent; no telemetry. Record bugs using synthetic reproduction, not real backup dumps. Prioritize data integrity and logging speed over optional feature requests.
