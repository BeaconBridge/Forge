# [Project] — Change Control Record [CR-###]

Duplicate for each change set. Never mark a test passed without evidence.

## 1. Header and governance

| Field | Value |
|---|---|
| Change request ID | CR-### |
| Product / repository | |
| Requested by / date | |
| Owner / implementer | |
| Baseline version / commit | |
| Proposed release / branch | |
| Classification | Defect / Enhancement / Security / Maintenance |
| Priority / risk | |
| Status | Draft / Approved / In progress / Tested / Released / Closed |
| Target release date | |
| Approval / date | Pending |
| Actual deployment reference | Pending |

## 2. Request and scope

| Ticket | Current behavior / issue | Requested behavior | Business value | Acceptance criteria (IDs) |
|---|---|---|---|---|
| TKT-001 | | | | AC-01 |

**In scope:**

**Out of scope:**

**Assumptions / decisions requiring approval:**

**Dependencies and constraints:**

## 3. Impact analysis and solution design

| Ticket | Layer | Exact relative file path / symbol | Before | After | Justification |
|---|---|---|---|---|---|
| TKT-001 | UI | | | | |

- Root cause and reproduction:
- Proposed UX / prototype reference:
- Domain logic, validation, boundary conditions:
- Data model / schema / API contract:
- Existing data and migration:
- Backup/restore and backward compatibility:
- Security / privacy / accessibility:
- Performance / dependency / build impact:
- Alternatives considered and rationale:

## 4. Implementation log

| Relative file path | Add / Modify / Delete | Ticket | Change summary |
|---|---|---|---|
| | | | |

**Commit(s) / branch / diff / artifact:**

**Specifications updated:**

**Configuration or environment changes:**

## 5. Traceability and test results

| Test ID | Ticket / AC | Scenario | Expected | Actual / evidence | Status |
|---|---|---|---|---|---|
| T-01 | TKT-001 / AC-01 | | | | Not run |

| Quality gate | Command / environment | Result / evidence |
|---|---|---|
| Type checking | | Not run |
| Static analysis | | Not run |
| Unit / integration | | Not run |
| Build | | Not run |
| Browser E2E | | Not run |
| Real-device / manual UAT | | Not run |

Include regression, negative, permission, persistence, data integrity, migration, edit/delete, offline and boundary cases as applicable.

## 6. Risk and release readiness

| Risk | Likelihood / impact | Mitigation | Residual risk / owner |
|---|---|---|---|
| | | | |

- [ ] Acceptance criteria verified
- [ ] Code review completed
- [ ] Data and backup compatibility verified
- [ ] UAT completed on target device
- [ ] Deployment and rollback reviewed
- [ ] Product owner approves release
- [ ] Release notes and specs updated

**Go/no-go decision:** Pending

## 7. Deployment and rollback

1. Capture a pre-release backup and baseline commit/tag.
2. Apply changes on a dedicated branch; review diff.
3. Run quality gates and UAT.
4. Merge and deploy only with approval.
5. Confirm version, critical flows and data preservation.

**Rollback trigger:**

**Rollback steps and data compatibility constraints:**

**Post-deployment checks / monitoring:**

## 8. Approval and closure

| Role | Name | Decision | Date | Notes |
|---|---|---|---|---|
| Product owner | | Pending | | |
| Technical reviewer | | Pending | | |
| QA / UAT | | Pending | | |

**Open items / deviations:**

**Release reference / closure date:**

| Revision | Date | Author | Description |
|---|---|---|---|
| 0.1 | | | Initial draft |
