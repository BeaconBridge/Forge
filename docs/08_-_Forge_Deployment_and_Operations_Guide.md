# Forge — Deployment, Installation and Operations Guide
Version 1.0 | 2026-12-20 | Planned runbook; implementation not yet deployed
PRD v1.0, 04 Architecture and 07 Testing apply. Maintainer: product owner / developer. Recurring required service cost target CAD $0; no paid Apple membership, backend, database or custom domain.

## 1. Release environments

| Environment | Purpose | Data |
|---|---|---|
| Local dev | Implement features/debug | Synthetic only; separate origin |
| Test/preview HTTPS | Install PWA, offline and update tests on pilot devices | Test profiles/fixtures only; separate origin or isolated test device |
| Production HTTPS | Single stable shared URL | Each user's actual data remains in local browser storage |

Browser IndexedDB is origin scoped; two paths on the same origin are not automatically storage-isolated. Use separate test origin where feasible, or separate browser/device and a dedicated test database name/namespace configured at build. Never point a mock prototype and production app at the same storage. Changing production hostname requires export then restore. Do not assume Safari browser mode and installed Home Screen instance share data; test and tell users to create/restore their actual profile in installed instance.

## 2. Initial setup (maintainer)

1. Create a new GitHub repository named forge or other approved name. Work locally/private until owner authorizes public code. GitHub Pages free eligibility is generally for public repositories; confirm account's current plan/terms before making source public. No secrets, credentials, real profiles, history, photos or backup files in repository.
2. Pin compatible Node LTS and package versions from official docs. Use npm lockfile. Document commands in README. On Windows, use PowerShell or Git Bash and standard Node/npm; no Mac needed for dev.
3. Choose a stable production repository path. Set Vite base to /REPO/ for a project site, / for user/root site; manifest scope/start_url and service worker registration align. Select unique database name and cache namespace. Verify local static app icons.
4. Configure GitHub Pages build/deployment source to GitHub Actions once authorized. Use official Pages actions, minimal workflow permissions (contents read, pages write and id-token write for deploy), and deployment concurrency lock. CI must succeed first.
5. Set deployment to manual approved release (workflow_dispatch and/or version tag), not every development push; never deploy untested schema changes from arbitrary branches.
6. Confirm default HTTPS URL, make first test deployment, validate navigation, installability, offline cache and origin. Keep actual production URL in README only after deployment verified.
7. Check current provider terms and free usage limits. This small noncommercial app has no server-side data or commercial transactions; do not switch to paid plan without owner decision.

### Build/release commands (proposed; wire scripts in F-001)

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

Configure test script to run once in CI and Playwright E2E in supported browser environments. Build outputs dist/ and deployment uploads only static artifacts. Preview via supported localhost/HTTPS host; remote phone cannot use arbitrary desktop localhost. Do not disable TLS/browser safety or use insecure production hosting.

## 3. Change/release process

1. Branch/implement against PRD/story IDs. Use synthetic fixtures, not actual user exports.
2. Run unit, integration, E2E, typecheck/lint/build. Verify version and schema migration compatibility.
3. For any schema update, perform full backup/restore against prior version and migration failure test. Keep prior release artifacts and known compatible recovery version.
4. Deploy staging build; verify all five tabs against real iPhones, test airplane mode, restart/resume, and safe update with draft.
5. Review test report and release notes; no Critical/High defects. Obtain owner sign-off.
6. Tag app version (e.g., v1.0.0), publish using approved workflow, check URL, static asset load, service worker scope, version display and offline readiness.
7. Send friends stable URL and install instructions; do not upload their records. Record test versions, cost check, known limitations and release date.
8. Users apply update only after safe draft save/exit. Prompt; no surprise reload. Verify current data on relaunch.

### Rollback / migration caveat

If a release breaks UI but data schema unchanged, redeploy last compatible known-good build. If new schema already migrated, do not simply deploy older incompatible code; forward-fix or provide compatible recovery build that can export. Never ask users to clear browser data as a first-line troubleshooting action. Backup before deploying risky changes; migration transaction failure should leave existing records unmodified. Restore verified backup only after user understands it replaces current dataset.

## 4. User installation (iPhone)

1. Open the verified Forge production URL in Safari while online.
2. From Safari's page/share menu choose Add to Home Screen (menu wording varies by iOS); enable Open as Web App when offered, then Add.
3. Launch Forge from its new Home Screen icon. Create your own profile or choose Restore Backup; select lb or kg.
4. Complete initial online load until app confirms offline readiness. Test once by enabling airplane mode and opening calendar; then reconnect.
5. Log workouts and activities normally. Use Profile → Data → Export backup periodically and before switching phone, clearing storage or changing URL.

Apple's install flow is documented at https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios. A Home Screen installation uses web technology, not an App Store download. Do not promise Apple Health integration, lock-screen timers or background notifications. Some iOS versions and settings may behave differently; minimum supported version determined through pilot.

## 5. Data ownership and backups

- Everyone installs from one URL, creates their own local identity, and manages their own database. No app-level account, online sync, central admin access to individual history or automatic upload.
- The website may be accessible to anyone knowing public URL, but users see only their own local records. Device-level security matters; shared/unlocked device isn't a secure authentication boundary.
- Browser/OS storage is not permanent backup. App deletion, loss/theft, storage eviction, clearing website data or changing origin can cause loss. If available, storage persistence requests are best effort, not a guarantee.
- Suggested reminder: export weekly or after a meaningful period of training, and before major updates/device moves. Optional reminder metadata is not a background automation. Backup is complete only if user saves the file and verifies it appears in Files.
- Backup filename: forge-backup-YYYY-MM-DD.json (include time if multiple same day). Full backup contains profile and sensitive personal history. Store in a private folder (Files, private offline storage or personally managed iCloud Drive if desired); not forwarded to group or committed to GitHub. No built-in encryption claim.
- Full backup is a versioned JSON data snapshot, not executable code. Routine export (if implemented) is a separate minimal template file.
- Restore: Profile/Data or first-run Restore → select JSON → inspect profile name, dates, record counts, schema → verify destination, export current backup first → confirm replace → wait for committed result → verify Calendar, History, Progress and profile counts. Foreign-owner restore requires explicit warning. No automatic merge.
- Clear profile: export first; show irreversible action warning, require confirmation; reset only Forge owner data. Do not delete unrelated browser storage.

## 6. Common incidents

| Incident | Action | Avoid |
|---|---|---|
| Cannot open offline after first install | Reconnect and allow app to finish caching; verify offline-ready and retry airplane mode. Check scope/start_url and cache completeness. | Claiming offline functionality based only on Home Screen icon. |
| App opens but blank/old build | Confirm deployed version/status, inspect static asset paths/cache, apply offered update after saving/exiting draft. | Clearing site data before backup. |
| Active workout lost | Check Resume banner, owner and origin; committed values should be present. If storage lost, restore latest verified backup. | Pretending unsaved keystrokes can always be recovered. |
| Save fails / quota error | Keep draft/form, show error, export backup if readable, free non-Forge device space safely, retry. | False success, deleting records automatically. |
| Backup invalid/unsupported | Keep current data; confirm schema and correct file; use compatible app/version to export or supported migration. | Partial restore or silent merge. |
| App loaded wrong profile | Verify installation, device and origin; user may need correct local backup. | Sharing one profile backup with friend or accidental replacement. |
| Goal/chart incorrect | Reproduce with synthetic data, inspect metric, unit, range and completed-set filter; fix pure calculation and rerun tests. | Editing historical records to hide a formula defect. |
| iOS app backgrounded timer | Derive remaining time from timestamps on reopen, allow manual duration/rest reset. | Guaranteeing background notifications or precise execution. |
| Hosting terms/availability change | Export current datasets; choose compliant alternative static HTTPS host; new origin install and restore per user. | Paying automatically or assuming data follows domain. |

## 7. Maintenance schedule (manual)

| Frequency | Maintainer task | User expectation |
|---|---|---|
| Each release | Review dependency/security advisories, test full suite, migration, backup and real phone install/update | Save workout draft and back up before major change |
| Weekly during pilot | Collect feedback and triage; no telemetry or real backup solicitation | Export backup as appropriate |
| Monthly/quarterly thereafter | Check free hosting conditions, dependency update needs, compatibility and open defects | Keep recent private backup |
| Before URL/device change | Provide migration checklist and test restore | Export old profile before switching, restore and verify totals |

No recurring automation or background monitoring is configured by this document. Keep upkeep light; don't add paid operational components.

## 8. Release checklist

- [ ] Owner confirms public code/hosting and cost assumptions for actual account.
- [ ] Official deployment URL works with HTTPS; correct Vite base, manifest, icon and scoped service worker.
- [ ] All Must/P0 requirements and 07 release tests pass; no critical/high defects.
- [ ] Test two independent actual iPhone installations, then share stable URL with 3–5 people.
- [ ] Offline waiting/ready messages validated; cold relaunch in airplane mode works after initial cache.
- [ ] Full JSON export/restore and foreign backup rejection/confirmation tested.
- [ ] Active draft and history survive update; rollback/forward-recovery strategy verified.
- [ ] No personal data or secrets in deployed bundle/repository; no automatic transmission.
- [ ] Actual supported iOS versions, app/schema version and known limitations recorded.
- [ ] README contains install guide, backup instructions, support contact chosen by owner.
- [ ] Cost check confirms no required recurring paid service.
- [ ] Owner approves pilot release.

## 9. References

- Vite static site deployment (correct base path, Pages workflow): https://vite.dev/guide/static-deploy.html
- Apple Safari web app install: https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios
- Prior to implementation/release, recheck GitHub Pages terms/limits and current action versions, service worker library documentation and iOS compatibility using official sources.

This is a runbook, not a completed deployment. Earlier prototype URL is not a release and is not the production origin selected here.
