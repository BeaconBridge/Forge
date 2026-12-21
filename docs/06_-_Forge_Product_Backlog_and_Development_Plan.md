# Forge — Product Backlog and Development Plan
Version 1.0 | 2026-12-20 | Ready for implementation planning; no code started
Source: PRD v1.0, 02 UX, 03 schema, 04 architecture, 05 analytics. Requirements in 01 remain authoritative. Story estimates are relative (S/M/L) and planning order is dependency-based, not promised calendar dates.

## 1. Delivery strategy

Build vertical slices that work end-to-end on a phone. Start with data integrity and installing/caching the shell. Never build a beautiful mock dashboard that doesn't read persisted data. Each increment should be independently testable; no release to real-user records until backup/restore and offline tests pass.

Assumed one primary developer aided by coding assistant; suggested sequence six increments, roughly 4–6 weeks part-time as an initial estimate, subject to actual development and device QA. Don't force all Should/Could items into v1.0.

## 2. Implementation backlog

Definition: P0 = Must release blocker, P1 = Should, P2 = Could. Each story is complete only when its referenced PRD acceptance criteria and applicable 07 tests pass. Dependencies are story IDs; "—" denotes starting point. A story with several PRD IDs may be split into tasks without losing tracing.

| Story | Increment | Priority / size | User story and acceptance focus | PRD references | Depends on |
|---|---|---|---|---|---|
| F-001 | 1 Foundation | P0 M | As maintainer, initialize repo, typed React app, test/lint scripts and static build; CI runs from clean clone. | NFR-11 | — |
| F-002 | 1 | P0 M | As user, navigate 5 horizontal tabs within high-contrast iPhone shell; readable with zoom and safe areas. | CAL-01, NFR-02, NFR-03 | F-001 |
| F-003 | 1 | P0 L | As user, create a local profile, set units; owner-scoped database, schema v1, transactions, empty real records and seed definitions persist. Two profiles tested independently. | USR-01, USR-02, USR-03, DAT-01, LIB-01, LIB-03, NFR-05, NFR-09 | F-001 |
| F-004 | 1 | P0 M | As user, install PWA scaffold from HTTPS test host and verify app shell offline after caching; local assets/icons; update prompt skeleton. | PWA-01, PWA-02, PWA-04, NFR-01, NFR-04, NFR-07 | F-001,F-002 |
| F-005 | 1 | P0 M | As developer, establish date, unit, validation and owner utilities plus fixtures; deterministic calendar arithmetic and conversion pass. | BR-02, BR-05, BR-19, NFR-08, NFR-09 | F-003 |
| F-006 | 1 | P0 M | As user, see meaningful write failures, not false saves; transaction failures and interrupted DB opening have recovery path. | NFR-13, NFR-15, NFR-08 | F-003 |
| T-001 | 2 Training | P0 M | As user, search exercise definitions, create/edit/archive custom types with stable IDs and duplicate handling; persistent selection. | LIB-01, LIB-02, LIB-05, LIB-06 | F-002,F-003,F-005 |
| T-002 | 2 | P0 L | As user, manage unlimited routines and ordered planned exercises/sets/reps; create, edit, duplicate, sort and archive. Test ≥6. | TRN-01, TRN-02, HIS-06 | T-001 |
| T-003 | 2 | P0 L | As user, start blank/routine workout, copy ordered snapshot and allow many exercises and sets; distinguish load/reps-only, complete/uncomplete valid rows. | TRN-03, TRN-04, TRN-05, TRN-06, TRN-12 | T-002,F-005 |
| T-004 | 2 | P0 M | As user, see previous comparable sets and prefill permitted values on next workout. | TRN-07, BR-09 | T-003 |
| T-005 | 2 | P0 L | As user, draft autosaves and resumes after reopening; one draft, elapsed/rest timer start/reset, validated discard. | TRN-08, TRN-09, TRN-11, NFR-05 | T-003,F-006 |
| T-006 | 2 | P0 M | As user, finish workout with date/duration/title/notes; commit completed sets only, no duplicate finish, failed save retains draft. | TRN-10, TRN-12, NFR-13 | T-003,T-005 |
| T-007 | 2 | P1 S | As user, add missing exercise/activity inline from picker and return to original form. | LIB-07 | T-001,J-001 |
| J-001 | 3 Journal | P0 M | As user, create/edit/archive custom recreational type and choose category; persists in selector. | LIB-03, LIB-04, LIB-05, LIB-06, REC-03 | F-003,F-005 |
| J-002 | 3 | P0 M | As user, log recreation with type/date/duration/intensity/notes without lifting sets; separate same-day records. | REC-01, REC-02, REC-03, REC-04 | J-001,F-006 |
| J-003 | 3 | P0 L | As user, select calendar day/month; display both types, day details, and selected-date Week/Month count/time; Today and quick entry. | CAL-01, CAL-02, CAL-03, CAL-04, CAL-05, CAL-06, CAL-07 | T-006,J-002,F-005 |
| J-004 | 3 | P0 M | As user, see chronological history, filter type, detailed completed sets and recreation info. | HIS-01, HIS-02, HIS-03 | T-006,J-002 |
| J-005 | 3 | P0 L | As user, edit/delete sessions with validation and confirmation; recompute all views, preserve original routine. | HIS-04, HIS-05, HIS-06, NFR-09 | J-003,J-004,T-006 |
| J-006 | 3 | P1 S | As user, retain selected day when navigating; use notes for optional sports stats. | CAL-08, REC-05 | J-003,J-002 |
| A-001 | 4 Analytics | P0 L | As user, see actual exercise timeline and changes, date ranges, load/volume/e1RM selection, personal records, reps-only applicable metrics. | PRG-01, PRG-02, PRG-03, PRG-04 | J-005,F-005 |
| A-002 | 4 | P0 M | As user, create/edit/delete weighted strength goal with target+start/end dates and status from qualifying sets. | PRG-05, PRG-08, PRG-09 | A-001 |
| A-003 | 4 | P0 M | As user, create/edit activity goal for any reusable activity or all recreation, count or minutes. | PRG-06, PRG-08, PRG-09 | J-001,J-005,A-002 |
| A-004 | 4 | P0 M | As user, log dated body weight independently of exercise; edit/remove and create optional numerical body-weight goals. | PRG-07, PRG-08, PRG-09, PRO-05 | F-003,A-002 |
| A-005 | 4 | P0 S | As user, view strength/recreation totals side-by-side; no unlike units mixed. | PRG-10 | J-005,A-001 |
| A-006 | 4 | P1 M | As user, view working sets by primary muscle and consistency. | PRG-11 | A-001 |
| P-001 | 5 Profile/Data | P0 M | As user, view character sheet with deterministic XP, four attributes, achievements, corrected after history changes; no rewards tied to weight/intensity. | PRO-01, PRO-02, PRO-03, PRO-04 | J-005,A-005 |
| P-002 | 5 | P0 S | As user, edit name/unit/default rest timer; whole app converts display and preserves canonical numbers. | USR-04, PRO-06 | F-003,T-005,A-001 |
| P-003 | 5 | P0 L | As user, export full JSON with stable IDs/schema/owner, including drafts; verify backup round trip. | DAT-02, DAT-01, NFR-10 | A-004,P-002 |
| P-004 | 5 | P0 L | As user, restore backup after preview/validation and explicit replace confirmation; reject invalid/foreign merge; atomic rollback. | DAT-03, DAT-04, NFR-08, NFR-09, NFR-10 | P-003 |
| P-005 | 5 | P0 M | As user, see local-data limitations, backup guidance and explicit clear profile flow. | DAT-05, NFR-15, NFR-07 | P-003,P-004 |
| P-006 | 5 | P1 M | As user, intentionally share/import one routine with no personal history; optional CSV history export. | TRN-13, DAT-06 | T-002,P-003 |
| P-007 | 5 | P1 S | As user, choose isolated demo mode and view cosmetic character title/tier. | USR-05, PRO-07 | F-003,P-001 |
| R-001 | 6 Release | P0 L | As user, all core flows work offline after caching; updates prompt and preserve records/draft; simulate failed migration. | PWA-02, PWA-03, NFR-04, NFR-14 | F-004,P-004 |
| R-002 | 6 | P0 L | As pilot, install on at least two actual iPhones, run UAT and privacy checks, record tested versions and known limitations; 3–5 users use one URL. | PWA-01, PWA-04, USR-02, NFR-01, NFR-02, NFR-03, NFR-07, NFR-12 | R-001,P-005 |
| R-003 | 6 | P0 M | As maintainer, deploy approved version; verify data isolation, backups, clean CI, zero required recurring cost; publish usage instructions (not private exports). | NFR-01, NFR-11, NFR-15 | R-001,R-002 |
| R-004 | 6 | P1 M | As user, meet warm-start and query latency targets under 1,000-session synthetic test. | NFR-06 | A-001,R-001 |
| X-001 | Later | P2 L | Optional Strong CSV importer after reviewing actual sanitized sample, mapping fields and dedupe policy. | DAT-07 | P-004 |
| X-002 | Later | P2 L | Optional warm-up/drop/failure classifications, supersets and RPE/RIR; define analytics rules first. | TRN-14 | A-001 |

BR rules attach to corresponding stories and unit tests; no business rule may be overridden by incidental UI mock behavior. F-005 includes all core dates/units; F-003/F-006 cover schema and error handling. F-004 is a scaffold check, R-001 verifies full offline product.

## 3. Increment exit gates

| Increment | Demonstration | Exit condition |
|---|---|---|
| 1 | Install shell, create profile, relaunch offline | Typecheck/build/test succeed, indexed local profile persists, initial app cache and owner filtering verified. |
| 2 | Create sixth routine, run multi-exercise draft and finish | Completed set validations, prior-load prefill, atomic draft recovery and timers verified. |
| 3 | Log recreation, navigate selected-date Week/Month, edit history | Custom activity persists, both markers work, aggregates update. |
| 4 | Change exercise trend/metric; create goals | Correct test vectors, no mock chart data, correct date/unit filters. |
| 5 | View profile, export/restore full account, change units | XP deterministic; full round trip; invalid/foreign import safe; user warning visible. |
| 6 | Real iPhone UAT, install link, offline and update | All P0 checks pass, no critical/high defects, cost test and instructions complete. |

## 4. Definition of ready and done

Ready: PRD refs exist; story acceptance observable; design and data fields understood; dependency complete or planned; synth fixture; no open product blocker. Done: implemented, reviewed, typechecked, automated tests for domain/transactions, key interaction verified, accessibility and error states considered, docs updated if behavior intentionally differs, no sensitive fixtures. P0 cannot be closed on mock visuals alone.

## 5. Coding kickoff checklist

- [ ] Product owner reviews defaults recorded in 01/03/04/05 (especially profile model, dates and scoring).
- [ ] Choose repository name/account, confirm public source is acceptable to owner before publication.
- [ ] Record Node/package versions, target device/iOS list, CI/build scripts.
- [ ] Set up private/local development until source-sharing decision.
- [ ] Begin F-001, F-002, F-003; maintain baseline and requirement IDs in issues.
- [ ] Do not put real training data into test fixtures or hosted assets.
- [ ] Do not treat unverified iOS behavior or untested estimates as complete.

## 6. Change control

Small product: one decision log in repo. For change request, record date, reason, impacted requirement IDs/stories/tests and decision; classify Must vs deferred. Freeze MVP scope during pilot unless correcting blocking defects. Updates to formula rules must version scoring and retest historical projections. Product owner accepts any scope changes and cost tradeoffs.
