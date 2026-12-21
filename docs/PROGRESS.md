# Forge — Implementation progress (vs. docs/06 backlog)

Legend: ✅ implemented + automated tests · 🟡 implemented, only partly verified · ⬜ not implemented · ⏳ needs real device

| Story | Status | Notes |
|---|---|---|
| F-001 repo/scripts/CI | ✅ | typecheck, lint, test, build scripts; CI workflow authored (not yet run on GitHub) |
| F-002 shell / 5 tabs | 🟡 | Built; never viewed in a real browser or on a phone in this environment |
| F-003 profile, schema v1, seed | ✅ | TST-10/11 |
| F-004 PWA scaffold | 🟡 | Manifest, SW, icons built and served correctly; install/offline ⏳ |
| F-005 date/unit/owner utils | ✅ | TST-01/02 |
| F-006 write failures | 🟡 | Typed errors, retained input/draft on failure; quota path unit-mapped, not forced |
| T-001 library | ✅ | |
| T-002 routines | ✅ | ≥6 routines tested |
| T-003 workout start/edit | ✅ | |
| T-004 previous performance | ✅ | |
| T-005 draft/timers | 🟡 | Serialized autosave + timestamp timers; force-kill recovery ⏳ |
| T-006 finish | ✅ | idempotent by session ID |
| T-007 inline create | ✅ | exercise + activity pickers |
| J-001–J-006 journal | ✅ | |
| A-001–A-005 analytics/goals/weight | ✅ | 05 §6 vectors pass |
| A-006 muscle summary | ✅ | |
| P-001 profile/RPG | ✅ | |
| P-002 preferences | ✅ | |
| P-003/P-004 export/restore | ✅ | round-trip, rejection, rollback tested |
| P-005 data warnings/clear | ✅ | |
| P-006 routine share, CSV export | ⬜ | Should; deferred |
| P-007 demo mode, tier | ⬜ | Should; only the "Hybrid Athlete" label exists |
| R-001 offline/update | 🟡 | Prompted-update + draft gating built; ⏳ real browser/device verification |
| R-002 iPhone UAT | ⏳ | Not possible here. Owner action. |
| R-003 deploy | ⬜ | Intentionally not done (D-02) |
| R-004 perf | 🟡 | Domain projections on 1,000 sessions ≈12 ms in Node; device/launch times unmeasured |
| X-001/X-002 | ⬜ | Could |

## Outstanding vs PRD
Must items not fully *verified*: PWA-01/02/03 and NFR-02/03/04/12/14 (need real browser/iPhone), NFR-06 on device.
Should/Could not built: USR-05, TRN-13, DAT-06, PRO-07 (tier), TRN-14, DAT-07.
Not built from 04: multi-tab `versionchange` handling for DB upgrades.
