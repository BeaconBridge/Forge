# Forge — Domain Model and Data Dictionary
Version 1.0 | 2026-12-20 | Proposed implementation schema v1
Baseline: PRD §§7–9; companion: 04 Architecture, 05 Analytics. No user records or migrations have been created yet.

## 1. Modeling decisions

Use IndexedDB via Dexie with owner-scoped aggregate records. One active user profile per installation; a generated stable UUID identifies owner, not name or device account. Store routine entries embedded within routine records and workout exercises/sets embedded within session records. This reduces transaction complexity and ensures each saved workout is an independent snapshot. Retain child IDs for reorder, edit and future migration. Logical one-to-many relationships remain intact; no relational backend or API.

- All user-owned records carry userId; all queries require explicit current owner.
- Starter catalog definitions are copied into each new profile with deterministic catalog keys and owner-specific IDs; users can edit/archive their own copy. Catalog changes never overwrite existing definitions.
- All IDs are UUID strings for newly created entities; catalog IDs generated once during onboarding. Seed key is a stable optional string.
- Dates use YYYY-MM-DD local calendar date; timestamps use ISO 8601 UTC; distinguish dates from instants.
- Weight is stored in kg with original entered value and unit. Retain decimal precision; round for display only. For reps-only sets store null load, not zero. Store zero as valid explicit external load only for a weighted set.
- No persisted aggregate totals or PR/XP source-of-truth tables. Derive from completed sessions and measurements.
- All persistent revisions are integers starting at 1; check expected revision before edits to avoid stale writes. Timestamps and revisions update in the transaction.
- Recycle nothing: IDs never reassigned after deletion. Deleted sessions are hard-deleted with confirmation; archived definitions and routines retain references. Do not persist an audit log containing private deleted contents.

## 2. Entity relationships

```mermaid
erDiagram
    PROFILE ||--|| PREFERENCES : has
    PROFILE ||--o{ EXERCISE : owns
    PROFILE ||--o{ ACTIVITY_TYPE : owns
    PROFILE ||--o{ ROUTINE : owns
    PROFILE ||--o{ SESSION : owns
    PROFILE ||--o{ GOAL : owns
    PROFILE ||--o{ MEASUREMENT : owns
    ROUTINE ||--o{ ROUTINE_ENTRY : contains
    EXERCISE ||--o{ ROUTINE_ENTRY : references
    SESSION ||--o{ WORKOUT_EXERCISE : contains
    WORKOUT_EXERCISE ||--o{ WORKOUT_SET : contains
    EXERCISE ||--o{ WORKOUT_EXERCISE : identifies
    SESSION ||--o| RECREATION_DETAIL : contains
    ACTIVITY_TYPE ||--o{ RECREATION_DETAIL : identifies
    EXERCISE ||--o{ GOAL : strength_target
    ACTIVITY_TYPE o|--o{ GOAL : activity_target
```
Logical relationship: only Strength session has workout exercises; only Recreation session has recreation detail. Goal references are conditional on tagged type. Routine entries and workout children are embedded arrays, not separate physical IndexedDB stores. Profiles own all records; preferences are one-to-one.

## 3. Physical stores and indexes

These Dexie store declarations specify index intent; implement and test exact syntax against selected dependency version. Index names use camelCase properties.

| Store | Primary key | Secondary indexes | Content |
|---|---|---|---|
| meta | key | — | activeUserId, seedVersion, backup reminder metadata, app data flags |
| profiles | id | — | local owner record |
| preferences | userId | — | current preferred unit/rest timer |
| exercises | id | userId, unique compound [userId+normalizedName], [userId+archivedFlag] | definitions |
| activityTypes | id | userId, unique compound [userId+normalizedName], [userId+archivedFlag] | definitions |
| routines | id | userId, [userId+archivedFlag] | aggregate |
| sessions | id | userId, [userId+date], [userId+status], [userId+type+date] | draft/finished aggregate |
| goals | id | userId, [userId+type] | conditional target definition |
| measurements | id | userId, [userId+date], [userId+type+date] | recorded observations |

Use archivedFlag 0/1 (numeric indexable), not Boolean in an IndexedDB index. Restrict all compound range scans to owner prefix. No index required inside embedded arrays for v1 (1,000-session performance target); query appropriate date range, then filter exercise IDs in memory. Enforce references and single-draft invariant in domain/service transactions, because IndexedDB does not provide foreign keys. Use a consistent owner predicate even if physical database contains one profile.

## 4. Data dictionary

Notation: required unless marked optional/null; enum casing is specified below. Every top-level user-owned entity except Preferences includes id, userId, createdAt, updatedAt, revision unless described otherwise. All strings trimmed (names 1–100 chars, notes ≤4,000 chars); use text content only. Limits here are implementation guardrails per field/import, not number-of-record limits on routines etc.

### Profile and preferences

| Field | Type | Rules |
|---|---|---|
| Profile.id | UUID | owner root |
| displayName | string | 1–80 chars |
| createdAt, updatedAt | instant | valid UTC ISO |
| revision | integer | ≥1 |
| Preferences.userId | UUID | primary key, existing profile |
| weightUnit | enum | lb, kg; default lb |
| restSeconds | integer | 0–600; default 90, 0 disables auto timer |
| autoRest | boolean | default true |
| revision, updatedAt | integer/instant | optimistic write check |

### Exercise definition

| Field | Type | Rules |
|---|---|---|
| name, normalizedName | string | unique normalized within owner; Unicode NFKC, trim, collapse whitespace, lowercase |
| muscleGroup | enum | chest, back, shoulders, legs, arms, core, other |
| loggingType | enum | weighted, repsOnly |
| archivedFlag | 0 or 1 | default 0 |
| seedKey | optional string | stable key across seed versions; not identity of user record |

Changing loggingType after historical use is disallowed (create new variant instead). Name edits retain ID. Muscle-group edits apply to future workouts; historical workout snapshot retains muscle group for attribution.

### Activity definition

| Field | Type | Rules |
|---|---|---|
| name, normalizedName | string | owner-unique |
| category | enum | endurance, other (explicitly user-selected) |
| archivedFlag | 0 or 1 | default 0 |
| seedKey | optional string | stable catalog key |

Activity category snapshot preserves historical attribute classification. Starter "Walking", "Running", "Cycling", "Swimming", "Hiking" map to endurance; Golf and Snowboarding map to other by default. Users may choose category for custom activities.

### Routine aggregate

| Field | Type | Rules |
|---|---|---|
| name | string | nonempty; duplicates permitted with distinct IDs |
| archivedFlag | 0 or 1 | 0 default |
| sortOrder | integer | local ordered display, re-normalized on reorder |
| entries | RoutineEntry[] | ordered; at least one on save |
| entry.id | UUID | stable child key |
| entry.exerciseId | UUID | owned definition |
| entry.plannedSets | array | at least one set; each has desired reps integer ≥1; optional load (entered value/unit + kg) |
| entry order | array index | avoid competing numeric sort key |

Start creates new child IDs and copies exercise name, logging type, primary muscle group and planned set parameters. For archived exercise already in routine, warn, allow intentional selection within existing routine or remove it; do not silently drop it. Default prefill precedence: explicit routine set load overrides previous comparable load, otherwise previous corresponding set load, otherwise blank; planned reps override previous if explicitly configured.

### Session aggregate

| Field | Type | Rules |
|---|---|---|
| type | enum | strength, recreation |
| status | enum | draft, completed |
| name | string | title snapshot, e.g. Upper A or recreation display name |
| date | date | valid local date, no future completed record |
| startedAt | optional instant | active strength clock start |
| completedAt | optional instant | set on commit, required if completed |
| durationMinutes | null or integer | null for draft; positive ≤1440 completed (manual sessions can be edited) |
| routineId | optional UUID | provenance only; archive routine rather than require current routine to interpret history |
| notes | string | default empty |
| restEndsAt | optional instant | draft timer only; clear on finish |
| workoutExercises | array or absent | required Strength; absent Recreation |
| recreation | object or absent | required Recreation; absent Strength |

One strength draft per owner. Recreation form may remain unsaved UI state; persist only on save. Draft may contain incomplete input, but completed records must pass final validation. For a backdated workout, date is manually chosen and elapsed timer is current wall-clock time, not inferred from historical date. Duration is editable independently.

| WorkoutExercise field | Type | Rules |
|---|---|---|
| id, exerciseId | UUID | child identity / existing definition |
| nameSnapshot | string | captured on session instantiation; preserve historic label |
| muscleGroupSnapshot, loggingTypeSnapshot | enum | captured on start or exercise addition |
| sets | Set[] | ordered |

| Set field | Type | Rules |
|---|---|---|
| id | UUID | stable child identifier |
| load | object or null | {kg:number, enteredValue:number, enteredUnit:"lb" or "kg"}; finite nonnegative; null for repsOnly and unentered draft load |
| reps | integer or null | positive when completed |
| completed | boolean | true only after valid values; all saved completed session sets are true |
| completedAt | optional instant | set completion timestamp if available |

Recreation detail: activityTypeId UUID, nameSnapshot string, categorySnapshot enum, intensity null/light/moderate/vigorous. Additional metrics in notes, not new structured types for v1.

### Goals

Common: type strength/reps/activity/bodyWeight; startsOn, endsOn local dates (inclusive, end ≥ start). Targets positive finite; counts integer; dates editable. Status is derived, never stored.

| Type | Fields | Constraints |
|---|---|---|
| strength | exerciseId, targetLoad | owned weighted exercise; same load object as sets |
| reps | exerciseId, targetReps integer | owned reps-only exercise; best completed single-set repetitions |
| activity | activityTypeId nullable, targetValue integer, metric sessions/minutes/weeklySessions | null means all recreational types; weeklySessions resets each Monday |
| bodyWeight | targetLoad | positive; no prescribed pace or target |

### Measurement

type = bodyWeight; date local calendar date; measuredAt UTC instant; load object positive; notes optional. Multiple measurements per date allowed. Latest ordering date, then measuredAt, then ID. Editing a date retains original measuredAt unless explicitly editing timestamp. No weight calculation from exercise load.

## 5. Transactions and invariants

| Operation | Transaction boundary |
|---|---|
| Onboard | profile + preferences + seed libraries + meta; all-or-nothing. |
| Create custom library entry | check normalizedName within owner, unique index, insert revision 1. |
| Routine mutation | validate owner/references, update aggregate; optimistic revision. |
| Start workout | check existing draft inside rw sessions transaction; create snapshot in same transaction. |
| Save draft | serialize writes; compare revision; validate draft; atomically replace aggregate. |
| Finish workout | validate snapshot, filter to completed sets/exercises, require one valid set, transition same session ID draft→completed. Retry by same ID is idempotent. |
| Save recreation | generate ID once per form, create completed record only once; reject overwrite if duplicate ID differs. |
| Edit/delete completed session | validate owner, expected revision; atomic update/remove; invalidate view projections. |
| Restore | completely parse/validate schema, IDs, owner, references, counts and units outside transaction; confirm; replace owner data, profile, preferences, meta atomically in one transaction across stores; rollback on failure. |
| Clear | require confirmed scope, delete all owner data + identity atomically; never clear an unrelated database. |

Archived library items remain referentially present and are hidden for new choices. Historical screens use snapshot labels, plus current definition label where useful for trend continuity (e.g., "formerly X"). Uniqueness applies to archived names too; suggest unarchive if duplicate. No cascade from routine edits to sessions.

## 6. Backup contract

Versioned JSON envelope, e.g. illustrative:
```json
{
  "format": "forge-backup",
  "schemaVersion": 2,
  "appVersion": "1.1.0",
  "exportedAt": "2026-12-20T20:00:00.000Z",
  "ownerId": "UUID",
  "data": {
    "profile": {},
    "preferences": {},
    "exercises": [],
    "activityTypes": [],
    "routines": [],
    "sessions": [],
    "goals": [],
    "measurements": []
  }
}
```
Example is shape only, not a valid import. Backup payload v2 is a superset of v1 and imports both; IndexedDB store/index schema remains v1 because the new goal records fit the existing goal table. Older app builds must not be used with new-format goal records. Validate each record, ownership, required fields, schema version, finite numbers, date/calendar validity, UUID uniqueness, foreign references, valid type discriminants and child IDs. Reject unknown major schema; migrate known old versions in a temporary validated memory object. Limit input bytes (proposed 25 MiB initial; reassess representative exports), depth, string lengths and array size defensively. Show date/name/counts and active draft status in restore preview. For foreign owner, explicit replace profile confirmation; no merge in v1. Backup includes personal data: not cryptographically encrypted; warn user to store privately.

Routine sharing (Should): separate envelope forge-routine with version, routine name/ordered planned sets and required definitions only; never profile ID, past load results, session data, notes or measurements. Resolve matching exercise metadata during import; generate fresh local IDs for new records.

## 7. Schema evolution

Start at database version 1. Future changes use sequential, tested, non-destructive Dexie upgrades, with explicit migration tests and versioned backup migrations. Never delete database to resolve schema mismatch. On migration failure, show recovery status and do not write new records; if old compatible build can read it, export backup before retry. Forward-incompatible schema blocks writes and requires compatible release. Seed version applies only to new profiles or additive reviewed catalog additions, no overwrites.

Trace: USR-01–04, LIB-01–07, TRN-01–13, REC-01–05, HIS-01–06, PRG-01–11, PRO-01–07, DAT-01–07, PWA-03, NFR-05/07–11/13–15, BR-01–20.
