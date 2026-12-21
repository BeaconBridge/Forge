# Forge — CR-001 Change Control Record

## 1. Header and governance

| Field | Value |
|---|---|
| Request ID | CR-001 |
| Product | Forge — Training Journal |
| Requested date | 2026-12-21 |
| Baseline | v1.0.0; Forge(3).zip; Git commit 9f64bc4 |
| Candidate release | v1.1.0 |
| Classification | Two defects/usability fixes; one enhancement |
| Priority | High (goal access/usability), medium (weekly recreation) |
| Risk | Medium (goal shapes, backward compatibility) |
| Status | Implemented and checked; pending product-owner review, real-device UAT and release |
| Deployment | Not deployed or pushed to GitHub |
| Approver | Product owner — pending |

## 2. Request and acceptance criteria

| Ticket | Issue and root cause | Acceptance criteria |
|---|---|---|
| FRG-001 | No dedicated name field. ExercisePicker forwards its search query as the creation name. | AC-01 New labelled editable name field, available even with blank search. AC-02 Search prefills but edited name determines saved name. AC-03 Required name, existing duplicate validation, select newly saved exercise. |
| FRG-002 | Pull-up and other reps-only exercises missing from Goals. GoalEditor filtered weighted exercises; goalService also rejected reps-only exercises. | AC-04 All active seeded/custom exercises selectable by stable ID, existing linked archived items remain editable. AC-05 Weighted goals retain weight; reps-only use positive whole-number single-set reps. AC-06 New goal progress derived from qualifying completed owner-scoped sets, with editing/status. |
| FRG-003 | Recreation goals only supported cumulative sessions or minutes over the entire goal window. | AC-07 Add weekly session target by activity or all recreation alongside cumulative modes. AC-08 Reuse Calendar's existing completed-session summary; Monday–Sunday, inclusive date boundaries, no other owners/drafts/future records. AC-09 Current/final week on Progress, selected week on Calendar; reset weekly and recalculate on edits/deletes. |

**In scope:** UI, domain model, service validation, analytics, Calendar/Progress, backup contract, tests, release metadata and affected specs.

**Out of scope:** redesign, cloud sync, auto-create goals, data migration/reset, new dependencies, deployment.

**Interpretation:** “synced to goals” means every active exercise can be selected when a user creates a goal, not that goals are automatically created. Performance charts stay history-driven.

## 3. Design decisions and business rules

- Reps goals measure highest single completed set, not sum of reps or assumed external weight. An 8-rep set plus a 6-rep set does not meet a 10-rep goal. A valid 10+ rep set does.
- Preserve existing weighted goal type strength. Add type reps with exerciseId and targetReps. Both remain under Strength in the UI. Changing logging type clears an incompatible numeric target.
- Activity goal type remains activity. Add metric weeklySessions (existing sessions and minutes are unchanged). Validate positive whole-number count and rep targets rather than silently rounding fractional input.
- Weekly windows use Monday–Sunday, matching Calendar. Count completed recreation sessions in intersection of the week, inclusive goal dates and actual today. First/last partial weeks retain full target (not prorated). Multiple sessions on one day each count; no carryover.
- Weekly status applies only to the displayed week: Scheduled, In progress, Week met, Week missed. Meeting one week is not permanent completion. Progress shows current week or final week after deadline. Calendar follows selected date's week independently of week/month summary mode.
- Goal start and deadline remain required and editable. Edits, deletions and re-dating of session records recalculate progress; goal deletion never deletes workouts or activity.
- Keep stable IDs, archived references, owner-scoped queries and XP calculations unchanged.
- New backups use payload schema v2 (previously v1). The v2 parser reads legitimate v1 backups as a superset. IndexedDB store/index schema remains v1, same database name, no migration/reset. Old v1.0.0 app cannot safely read newly introduced goal records or restore v2 backups.

## 4. Exact file map and implementation log

All paths relative to forge/ (repository root). Modify unless noted.

| Path | Ticket | Change |
|---|---|---|
| src/features/training/ExercisePicker.tsx | FRG-001 | Distinct name state/input, prefill from search, create from blank, required/busy guard; create action before results. Shared picker covers routine and workout. |
| src/features/progress/GoalEditor.tsx | FRG-002/003 | Remove weighted filter; select by library ID; conditional target units; weekly metric and integer validation; create/edit forms. |
| src/domain/models/types.ts | FRG-002/003 | Add reps goal variant and weeklySessions metric. |
| src/services/goals.ts | FRG-002/003 | Validate owner, compatible logging type, integer target and date window. |
| src/domain/analytics/goals.ts | FRG-002/003 | Highest completed single-set reps; weekly projection using shared summarizePeriod. |
| src/features/progress/ProgressScreen.tsx | FRG-002/003 | Resolve exercise name, show rep/weekly counts, status and window. |
| src/features/calendar/CalendarScreen.tsx | FRG-003 | Weekly goals card for selected week; Manage goals navigation. |
| src/services/backup.ts | FRG-002/003 | Add new goal shapes and reference validation, v2 backup version with v1 import support. |
| src/app/App.test.tsx | All | Custom exercise and goal UI flows. |
| src/domain/analytics/goalChanges.test.ts (new) | FRG-002/003 | Reps and weekly calculation, boundaries, source count and history edit regression tests. |
| src/services/services.test.ts | FRG-002/003 | Validation, ownership, backup compatibility and round-trip. |
| tests/e2e/core.spec.ts | All | Add browser reload workflows; correct existing TST-26 to test the actual hash-route reload then Calendar resume banner. |
| package.json; package-lock.json | All | v1.1.0 candidate release metadata only; dependency versions unchanged. |
| docs/01_-_Forge_Product_Requirements_Document.md | All | LIB-02, PRG-05/06, BR-11/12/14 requirements. |
| docs/02_-_Forge_UX_and_User_Journeys.md | All | Dedicated name, exercise goal types, weekly card behavior. |
| docs/03_-_Forge_Data_Model_and_Dictionary.md | FRG-002/003 | Goal shape and backup version. |
| docs/05_-_Forge_Analytics_Goals_and_Progression.md | FRG-002/003 | Reps and weekly calculation/status rules. |
| docs/changes/Forge - CR-001 Change Control Record.md (new) | All | Change control record. |
| docs/changes/Forge - Change Control Template.md (new) | All | Reusable change-management template. |

**Keep unchanged:** src/data/db.ts (database name/schema); src/app/context.tsx (live owner-scoped queries); src/services/library.ts (existing name validation/storage); src/domain/analytics/calendar.ts and src/domain/dates.ts (reuse canonical summary and weekRange); all dependency versions.

## 5. Traceability and testing

Synthetic records only; no actual user's device or personal backup was accessed.

| Test evidence | Ticket / AC | Scenario | Result |
|---|---|---|---|
| App.test.tsx | FRG-001/002 AC-01/02/03/04/05/06 | Blank create guard; prefilled name edited; Ring Pull-up stored and logged; built-in Pull-up available; reps goal 8/10 and edit | Pass |
| services.test.ts | FRG-001 AC-03 | Normalized duplicate name rejection, rename/archive | Pass |
| goalChanges.test.ts | FRG-002 AC-05/06 | Best set not total, ignores foreign/draft/unchecked/old/future results; no-data/scheduled; recalculate | Pass |
| services.test.ts | FRG-002/003 AC-05/07 | Reps/weekly creation, valid edit, reject wrong exercise type, owner, fractional/zero targets | Pass |
| goalChanges.test.ts | FRG-003 AC-08/09 | Calendar parity, Monday reset, multiple same-day sessions, activity filter, partial week, future/expired status, moved/deleted sessions | Pass |
| App.test.tsx | FRG-003 AC-07/09 | Create weekly goal, log activity, Calendar and Progress both show 1/2 | Pass |
| services.test.ts | FRG-002/003 | v1 backup parsing and restore, v2 round-trip, retain sessions and new goals, reject missing reference | Pass |
| tests/e2e/core.spec.ts | All | Production PWA, mobile-style Chromium, persist custom exercise, reps goal, weekly count after reload | Pass (new workflow) |
| Manual iPhone/PWA | All | Touch, keyboard, installed app update, archive handling, activity-specific weekly goal, existing authentic local data | Pending real-device UAT |

| Quality gate | Result |
|---|---|
| npm ci (Linux; supplied ZIP had Windows native binaries) | Pass; installed 539 packages from lockfile |
| npm run typecheck | Pass |
| npm run lint | Pass |
| npm test | Pass — 91 tests / 8 files |
| npm run build | Pass; PWA service worker created, non-fatal main-bundle size warning (~973 kB) |
| Playwright | Pass — 4/4 on temporary headless Chromium 158 with iPhone 13 viewport, including offline and reload; standard Playwright Chromium/WebKit download was blocked. Existing TST-26 assertion failed identically on original baseline; corrected test now passes. Actual Safari/WebKit not tested. |
| Real iPhone / Safari | Not tested |

## 6. Risk, readiness and residual items

| Risk | Mitigation / residual risk |
|---|---|
| Older app encounters new goal record shapes | Preserve pre-release backup, use forward fixes or explicit downgrade preparation, v2 backup schema guards old imports. |
| Weekly vs month/total counts confusion | Clearly label selected week and clipped goal window; same Calendar summary source. |
| Loss of local data after changing hosting origin | Preserve production origin, database name and browser/site data; test staging with synthetic profile. |
| PWA update delay, real-device presentation | Confirm refresh/update on device; real-iPhone UAT and owner review still pending. |
| Partial week behavior | Disclosed full target on partial weeks; owner should approve. |

- [x] Three changes implemented in extracted copy.
- [x] Automated typecheck, lint, tests and build pass.
- [x] Backup compatibility and new-goal persistence tested.
- [ ] Owner approval of assumptions and diff.
- [ ] Real-iPhone/Safari/installed-PWA UAT; verify archived exercise and activity-specific goals.
- [ ] Merge, release and production smoke test.

## 7. Deployment and rollback plan (not performed)

1. Export live Forge profile backup in Profile → Data & backup; save privately. Never commit personal data.
2. In your original Git repo, confirm clean status and baseline commit, then create change/cr-001-goals branch.
3. Apply the supplied patch with git apply --check first (or copy changed files using the source ZIP's relative paths). Do not replace .git.
4. Run npm ci, npm run typecheck, npm run lint, npm test, npm run build, npm run test:e2e after browser installation. Perform real-iPhone UAT.
5. Review diff, commit, push feature branch, merge on approval and deploy via existing GitHub Pages workflow. Preserve URL, base path and database name.
6. On existing device, apply app refresh/update, verify old sessions/goals and new workflows; export v2 backup.

**Rollback triggers:** Cannot open app, existing data unavailable, goal calculations materially regress, or backup validation fails.

**Rollback:** If no new-format goals exist, revert code and redeploy baseline after data verification. If new reps or weekly-frequency goals exist, do not load the older app on the same database or restore a stale backup blindly. Export v2 and preserve current history; prefer forward hotfix. To revert, prepare explicit removal/conversion of incompatible goals in v1.1 while preserving new sessions, or restore pre-release v1 backup only with informed acceptance that it excludes subsequent records. Never clear browser/site storage as routine rollback.

## 8. Approval and closure

| Role | Decision | Date |
|---|---|---|
| Product owner | Pending | — |
| Technical reviewer | Pending | — |
| Real-device UAT | Pending | — |

Revision 1.0 — 2026-12-21. Candidate release only; no GitHub push or deployment performed.
