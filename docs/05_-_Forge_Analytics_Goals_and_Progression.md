# Forge — Analytics, Goals and Progression Specification
Version 1.0 | 2026-12-20 | Implementation rules, proposed defaults
Baseline: PRD BR-01–20, PRG-01–11, PRO-01–07, CAL-01–08; 03 data model. These rules describe calculations, not exercise or health recommendations.

## 1. Global eligibility

All queries filter by owner. Only saved completed sessions qualify. No inference from idle time, draft sets, plans, mock fixtures or logged body weight. Completed session exercises contain only completed validated sets. Every computation should return value, unit, sample count and relevant date window as meaningful; no observation is represented by null rather than zero for exercise/body measurements. Count/sum of no sessions is legitimately zero. Edits/deletes immediately recompute projections, including achievements; no stored independent counters.

Date is local calendar date (YYYY-MM-DD). A selected date anchors Monday–Sunday inclusive week and first–last day of month inclusive. Today is local calendar date injected into calculations. Date ranges use calendar arithmetic (not 24h millisecond subtraction; DST and month-end safe). For relative ranges ending today: subtract N calendar months/years with day clamped to target month end; both boundary dates inclusive. All history includes all valid records. Use session date + completedAt + ID for deterministic chronological order. No aggregation of unlike physical quantities.

## 2. Calendar and totals

For owner U and period [start,end], qualifying sessions S = completed records with matching owner and date within interval.

| Metric | Calculation | Display |
|---|---|---|
| Workouts | count of strength sessions in S | Integer |
| Recreation | count of recreation sessions in S | Integer |
| Active time | sum durationMinutes for all S | h and min |
| Date indicators | existence of strength and recreation independently per date | Two labelled markers if both occur |
| Strength total sets | count completed sets in strength S | Integer |
| Strength volume | sum explicit weighted loads × reps | lb·reps or kg·reps |
| Recreation breakdown | duration or count grouped by stable activityTypeId | Names and min/session counts |

Duration is recorded session duration, including rests if user logged them; overlaps are summed, not inferred unique time. Example: a 50-minute lifting session and a 90-minute round of golf = 1 strength, 1 recreation, 140 min = 2h 20m.

Calendar returns all sessions for selected day, independently of summary period. Switching period affects summary only. Month navigation selects first date in new month, preserving the selected mode. Changing a session date alters both old/new day and any relevant weekly or monthly totals.

## 3. Strength calculations

Use canonical kg. Exact conversion: 1 lb = 0.45359237 kg; convert for display at edge, not on each saved edit. Store entered unit/value and canonical value; retain full finite numeric precision, round display to one decimal for load/estimated 1RM as needed, whole number for volume. Unit conversion in charts, previous fields, targets and PRs must be consistent. Never compare rounded UI values for records; handle floating-point equality using a small tolerance (proposed 1e-8 kg). Avoid rounding inputs during unchanged saves.

For one exercise ID in one completed workout:
- Collect qualifying sets matching exercise ID (include repeated exercise entries).
- Heaviest = maximum explicit load in applicable weighted sets (including explicit 0 kg if user recorded it).
- Total session volume = sum(loadKg * reps) over weighted sets. Reps-only sets do not contribute invented load.
- Working sets = number of valid completed sets.
- Estimated 1RM = maximum applicable set estimate: if reps=1, use actual load; if reps 2–10, load × (1 + reps/30). For reps >10, reps-only or zero external load, no estimate. Label it estimated, never a tested maximum.
- Reps-only: expose completed-set and reps trends (additional useful metric); heavier/volume/1RM unavailable rather than synthetic weight values.
- Use primary muscle-group snapshot for working-set distribution (Should), not secondary inferred muscles.

Exercise time series groups by workout session, not date: multiple same-day workouts remain distinct points, ordered consistently; chart may label identical x dates but tooltip/accessible summary differentiates session name and ordering. Date selector filters sessions; use actual dates on horizontal axis or explicitly label discrete session ordering rather than misrepresenting elapsed time. Display no-data/one-point cases. Latest value = last observation with qualifying metric; period change = latest minus first, show signed absolute change in selected unit; percentage optional only when first value >0.

### 3.1 Previous results

Find latest saved strength session with same exercise ID strictly before the new active session in local date/time order at draft creation; include earlier completed workouts on the same day, exclude later dates for backdated sessions. Use prior ordered sets (flatten repeated exercise entries in order). Set n displays previous n's load/reps or em dash when not available. Freeze prior lookup for draft snapshot where practical so the workout doesn't change during typing; if not frozen, deterministic query excludes current session. Routine planned reps/loads override prefill where explicitly set (03). The previous column is read-only.

### 3.2 Personal records

Per exercise, compute lifetime heaviest load, best estimated 1RM, highest per-session volume for weighted exercises, highest single-set reps for reps-only exercises (and optionally reps by load later; deferred). Return value, associated session/date, reps/load context. A tie uses earliest valid occurrence by chronological ordering. Recompute after edits/deletes and retain updated record context. Do not combine different exercise ID variants (bench press vs incline). Archived exercise remains selectable in historical analytics if it has records.

## 4. Goals

Common fields: type, associated ID when applicable, positive target, start and end dates (inclusive, end ≥ start). Default start = current local date; earlier start allowed; end may be in past for editing historical goals. Goal status at asOf date:
- Scheduled: asOf before start (no fabricated progress).
- Active: asOf between start/end and not achieved.
- Achieved: qualifying target reached by min(asOf,end); achievement date earliest qualifying date/time.
- Expired: asOf after end but not achieved.
For one-time goals, achievement remains achieved after window ends if historical evidence still qualifies. Weekly goal status applies only to the displayed week and resets on Monday. Late edits may unlock or relock. Goal delete does not delete underlying data. All goal calculations use min(asOf,end) and owner/date window, ignoring future measurements/sessions.

| Goal type | Measure | Status and UI |
|---|---|---|
| Strength | highest qualifying explicit load for exact exercise ID in window | achieved if ≥ target (precision tolerance); display best/target (selected unit), date range, current status; no sets = “No qualifying sets” |
| Reps-only exercise | highest qualifying single-set reps for the exact exercise ID | achieved if ≥ integer target; no qualifying sets = no data |
| Recreation sessions | count matching activity ID, or all recreation with null ID | achieved ≥ target; 1 per distinct saved session |
| Recreation minutes | sum durations of matching recreation records | achieved ≥ target; min or formatted duration |
| Recreation weekly sessions | count matching completed recreation sessions from the shared Calendar summary, restricted to the intersection of the week and goal dates through today | weekly status: scheduled, in progress, week met, week missed; two same-day sessions count twice; no carry-over or proration |
| Body weight | measured value in window; target manually entered | show latest qualifying recorded weight, signed/absolute difference, and target; achievement if a recorded value equals target at display precision (see PRD BR-13); no fabricated percentage, no prescribed pace. |

Calendar shows the selected week, regardless of its summary mode. Progress shows the current week or, if the goal ended, its final week. Only sessions within goal start/end dates qualify; historical weeks can be reviewed using Calendar. Edits/deletes recompute the count.

For body weight, evaluate equality at a fixed implementation precision of 0.1 kg canonical to avoid changes simply by switching preferred display unit; display in chosen unit to one decimal. A later qualifying measurement that differs does not remove earlier achieved status unless earlier measurement is edited/deleted. This equality-based rule follows PRD intent; crossing-target/baseline-aware goals are a future product decision. Body weight is optional; no records means “No measurement logged in this goal window.” Body-weight goal is not eligibility for XP.

For activity/lift ratio, cap visual bar at 100%, preserve actual amount in text (e.g., 12/10). Progress status may change only due to time/data edits, not a toggle that fabricates completion.

## 5. RPG rules (configurable constants, rulesVersion=1)

Character XP is a deterministic projection of completed saved sessions.
- Each strength session +80 XP; each recreation session +50 XP.
- Level = 1 + floor(totalXP/250).
- Current level XP = totalXP mod 250; next level requires 250-currentXP.
- Attribute level = 1 + floor(attributeXP/200); remainder shown relative to 200.
- Strength attribute: 80 XP per strength session.
- Endurance: 70 XP per recreation with categorySnapshot=endurance.
- Athleticism: 60 XP per recreation session.
- Discipline: 35 XP per distinct date containing a completed session of either type.
- Example class label Hybrid Athlete (cosmetic, not a categorization of health or ability).
- XP cannot be granted by tapping a button, exceeding rep/load targets, intensity, body weight, duration or calorie expenditure. No punitive streak or comparison. Participation logging only.

Achievements:
| ID | Title | Condition |
|---|---|---|
| iron-initiate | Iron Initiate | strength session count ≥10 |
| explorer | Explorer | recreation count ≥5 |
| journal-first | Journal Initiate (optional) | first completed session |
Store milestone definitions as code/config. Compute unlocked and numerator from current data; may relock after correction. If rules change in later releases, version formulas and announce recalculation rather than silently awarding changes. Avoid gamification prompts that encourage extra sessions solely to earn points.

## 6. Test vectors (synthetic)

All records belong to owner A unless noted. AsOf 2026-12-20. Dates in local time.

| Session | Date | Type | min | Details |
|---|---|---|---:|---|
| S1 | Dec 14 | Strength | 50 | Bench 100 lb × 8; 110 lb × 5; reps-only Pull-up × 8 |
| S2 | Dec 14 | Recreation | 90 | Golf, other |
| S3 | Dec 17 | Strength | 45 | Bench 120 lb × 1; 110 lb × 12 |
| S4 | Dec 19 | Recreation | 150 | Snowboarding, other |
| S5 | Dec 20 | Recreation | 30 | Walking, endurance |
| S6 | Dec 13 | Strength | 40 | Bench 95 lb × 8 |
| Draft | Dec 20 | Strength draft | — | Bench 500 lb × 1 |
| Foreign | Dec 20 | Strength (owner B) | 60 | Bench 600 lb × 1 |

Expected:
- Week Dec 14–20: 2 workouts, 3 recreation, 365 min = 6h 5m, Dec 14 both markers. December: 3 workouts, 3 recreation, 405 min = 6h 45m.
- Bench S1 heaviest 110 lb; volume 1,350 lb·reps; best estimated 1RM 128.333... lb from 110 × 5 (100 × 8 gives 126.666...).
- S3 heaviest 120 lb; volume 1,440 lb·reps; estimated 1RM 120 lb from single, exclude 12-rep set.
- Lifetime bench heaviest 120; best estimate 128.333...; highest volume 1,440. Draft and foreign excluded. Delete S3: heaviest 110, volume PR 1,350.
- Dec 14–31 Snowboarding target two sessions: 1/2 active. Target 120 lb bench: achieved Dec 17. For end Dec 16, strength goal expired and unachieved as of Dec 20. Set all-activity target 200 min Dec 14–20 → 270/200 achieved.
- Character XP = 3×80 + 3×50 = 390, level 2, 140/250 (110 to next). Strength 240 XP -> level 2; endurance 70 -> level 1; athleticism 180 -> level 1; discipline 5 distinct days ×35=175, level 1. Delete S3 → 310 XP, 60/250; remove Dec 17 from distinct day count. Foreign and draft do not affect calculations.
- 100 lb converts to exact canonical 45.359237 kg; toggling display cannot generate a new record.
- No matching weighted sets → null heaviest/1RM, chart empty. No calendar activity → counts 0, duration 0, not null.

Test all calculations through pure functions against these fixtures and through derived-view integration after save/edit/delete. Chart rendering alone is not evidence the underlying calculations are correct.
