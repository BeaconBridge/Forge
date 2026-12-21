# Forge — UX and User Journeys
Version 1.0 | 2026-12-20 | Implementation baseline (proposed interaction details)
Depends on: **01 - Forge Product Requirements Document.md** (PRD v1.0). The approved mobile prototype v3 is the visual reference; this specification adds production states and interactions.

## 1. Design direction

iPhone-first, light, high contrast, calendar-first. Apply a single common UI system across Train, History, Progress and Calendar; the Profile character card may use a distinct dark-navy and gold treatment with legible text. No proprietary interface reproduction.

| Element | Design specification |
|---|---|
| Background / card | #F1F4F8 / #FFFFFF |
| Primary text / secondary | #162033 / #475569 |
| Primary action | #1649B7 with white text |
| Strength marker | Blue, with explicit Strength label |
| Recreation marker | Purple #6333A1, with explicit Recreation label |
| Success / failure | #146B41 / #A92525 with text |
| Typography | System sans-serif; 16 px body/input, 14 px labels, 12–13 px secondary notes, 26–30 px page titles |
| Controls | At least 44 px target for important taps; 12–16 px card padding; 8 px spacing grid |
| Navigation | Fixed horizontal bottom tab bar with icon AND label, safe-area bottom padding |
| Layout | Responsive to 320–430 CSS px portrait widths and large text; center readable content on larger displays; no horizontal overflow |
| Forms | Persistent labels, native numeric/date keyboard where appropriate, inline errors; don't reject incomplete text while typing |
| Feedback | Commit-confirmed success, actionable errors; don't use colour alone; focus moves to dialog title and returns to invoker |

Use semantic buttons, landmarks, headings, aria-current for selected tabs, accessible calendar date names (date and both session counts), screen-reader chart summaries, reduced-motion support. Test zoom and keyboard/safe-area visibility. Bottom tabs should not obscure form controls; when keyboard opens, respect visual viewport and allow content scroll.

## 2. Navigation map

```text
First launch -> Onboarding -> Calendar (default)
                                   |
    Calendar | Train | History | Progress | Profile
                  |        |          |          |
          Routine library  Session    Goals      Character sheet
          Workout draft    detail     Exercise   Measurements
          Exercise library  Edit      Records    Settings / data
          Log recreation              Details    Activity library
```

Use hash-based routes for tabs and major detail views (see 04). Sheet/modal forms are transient local state; Back/Cancel returns to the invoker and retains unsaved draft where relevant. Only destructive actions require explicit confirmation. Use an unobtrusive persistent Resume workout banner on Train, Calendar and any other tab when a draft exists.

## 3. Screen inventory and behavior

| Screen ID | Screen | Required content / interactions | PRD trace |
|---|---|---|---|
| UX-01 | Setup | Forge name, create local profile, display name, lb/kg (default lb), concise local-storage warning; create empty profile. Offer separate Restore backup path. | USR-01–05, DAT-03 |
| UX-02 | Calendar | Month grid, selection, today shortcut, Week/Month switch, period range, three metrics, selected day session list, two action buttons. | CAL-01–08 |
| UX-03 | Train | Resume draft if present; start empty; routines list and New; exercise library/manage; log recreation. | TRN-01–04, REC-01 |
| UX-04 | Routine editor | Name; ordered exercises, planned sets, rep targets; search/add/create exercise, reorder via accessible up/down alternatives; save, duplicate, archive. | TRN-01–02, LIB-01–07 |
| UX-05 | Exercise picker / library | Search, group and logging type; add custom; edit name/metadata; archive; clear no-result and duplicate warning. | LIB-01–07 |
| UX-06 | Active strength workout | Title, elapsed timer, rest timer, list of exercise cards, set rows (previous/load/reps/done), add/remove/reorder, notes; Finish, Exit to resume later, Discard. | TRN-03–12 |
| UX-07 | Finish workout | Date, duration, title, notes preview, completed set count; Save (one commit) / Continue; warn unchecked sets excluded. | TRN-10–12 |
| UX-08 | Log recreation | Activity type selector, Add custom, date, duration, optional intensity and notes; Save/Cancel. | LIB-03–07, REC-01–05 |
| UX-09 | Activity library | Search available types; add/edit/archive custom items and choose category (endurance/other). | LIB-03–06 |
| UX-10 | History | All/Strength/Recreation segmented switch, grouped reverse-chronological entries, no-data state. | HIS-01–02 |
| UX-11 | Session detail/editor | Date, duration, notes, set rows or recreation metadata; edit/delete with confirmation; no accidental library edits. | HIS-03–06 |
| UX-12 | Progress | Goals cards first, New goal, exercise and metric selectors, ranges, readable trend chart, PR list, activity totals. | PRG-01–11 |
| UX-13 | Goal editor | Type, all active exercises (weight or single-set reps based on logging type), activity selector (total sessions, total minutes, weekly sessions), or body-weight field; target, start date, deadline; edit/save/delete. | PRG-05–09 |
| UX-14 | Profile | Character sheet, overall level/XP, four attributes, milestone list, measurements, Preferences and Data sections. | PRO-01–07 |
| UX-15 | Measurements | Date, entered weight, preferred unit, latest measurement and chronological list; edit/delete. | PRO-05, PRG-07 |
| UX-16 | Preferences | Display name, unit, rest duration, library management shortcuts. | USR-04, PRO-06 |
| UX-17 | Data and recovery | Export full JSON, import preview/replace, backup reminder, clear-data warning; optional share/export routine. | DAT-01–07, TRN-13 |
| UX-18 | Install / updates | First-run instructions, offline-ready indicator, update available banner, apply when draft safely persisted and not active. | PWA-01–04 |

## 4. Wireframes

These are implementation-oriented text wireframes, not final pixels. Every line is meaningful; avoid ornamental headings or filler.

### Calendar (UX-02)

```text
FORGE                          Today
Activity calendar
[<] December 2026                [>]
 M    T    W    T    F    S    S
      1    2S   3    4S   5    6R
 7S   8    9S  10   11   12S  13R
14S  15   16S  17R  18S  19R [20S]
21   22   23   24   25   26   27
28   29   30   31
S Strength                  R Recreation
Activity summary            Week | Month
Dec 14 – Dec 20
[4 workouts] [2 recreation] [5h 48m]
Sunday, Dec 20                 1 session
Upper B                       Strength
52 min · 4 exercises
[Start workout]           [+ Activity]
Calendar   Train   History   Progress   Profile
```

Numbers are illustrative (render actual calculated records). Week starts Monday; tapping date updates day list and date-dependent summary in either mode. Month arrows select first day in target month (today shortcut returns to current day). Dates in future may be explored, but cannot save as completed; keep Start/Log disabled with explanation on future selection. Retain selection while switching tabs within session. A date with both types gets two distinct labeled markers.

### Active workout (UX-06)

```text
[Save draft & exit]      [Finish]
Upper A                  00:32:18
3 completed sets         Rest 00:48 [Reset]
Barbell Bench Press     [Menu/reorder]
SET  PREVIOUS    LB    REPS   DONE
 1    155 x 8    155     8      [✓]
 2    155 x 8    160     8      [ ]
 3    155 x 8    160     8      [ ]
[+ Add set]
Lat Pulldown             [Menu/reorder]
... independent rows ...
[+ Add exercise]       [Create exercise]
[Workout notes]
```

Start from saved routine in ≤3 intentional taps from Calendar: Start workout -> Start on routine. Empty workout can add many exercises. Inputs show correct kg/lb unit. Reps-only exercises use reps column and previous reps; hide load input. Tapping complete validates values and commits draft; previous result never silently modified. Rest starts after checking a set; manual start/reset/stop; no guarantee of sound, vibration, background alerts. Keep header visible when practical; inputs scroll into viewport; value editing should not cause focus loss. Highlight saved vs unsaved state if transaction pending/failed.

### Progress / Profile

```text
Progress                         [+ Goal]
Goal: Bench Press                 Active
165 / 225 lb       [progress]
Ends Jun 30 2027     [Edit]
Goal: Snowboarding    1 / 10 sessions
Exercise performance
[Exercise ▼] [Metric ▼]
1M | 3M | 6M | 1Y | All
165 lb   +30 lb   [Trend + accessible summary]
[Personal records]  [Activity totals]
```

```text
Character profile
+--------------------------------------+
| Hybrid Athlete                       |
| Brandon            Level 6           |
| 1,400 XP            [150 / 250]       |
+--------------------------------------+
[Workouts] [Activities] [Active time]
Strength      Lv. n   [progress]
Endurance     Lv. n   [progress]
Athleticism   Lv. n   [progress]
Discipline    Lv. n   [progress]
Achievements (criteria + unlocked/locked)
Body measurements      [Log]
Settings                Data & backup
```

Custom exercise creation has a separate editable name, prefilled from search if present. Weekly recreation targets appear in Progress for the current/final week and on Calendar for the selected Monday–Sunday week.

Body-weight goals show current measurement and numerical difference, not a fictitious progress percentage. Graphs show dates, labelled unit, real plotted points; no placeholder values after onboarding.

## 5. Journeys and alternate paths

| Journey | Happy path | Alternate / failure and response |
|---|---|---|
| UJ-01 Install | Safari URL → install → setup → Calendar | No network on first load: browser may not load; retry online. Restore instead of create. Show offline-ready only once confirmed. |
| UJ-02 Lift | Select date → choose routine → log multiple sets/exercises → finish → history/calendar | Active draft exists: resume or explicitly discard, never overwrite. Missing exercise: create inline. Unchecked sets excluded. Failed save keeps values/draft. |
| UJ-03 Create custom exercise | Search → no match → name/muscle/type → Save → selected in originating form | Case-insensitive duplicate: offer existing item. Archive retains past references. Cancel preserves parent draft. |
| UJ-04 Recreation | Selected date → activity → duration → save | Custom type saved to list, picked immediately. Invalid duration/date: inline error. Cancel does not save session. |
| UJ-05 Edit history | Filter/list → detail → edit/save → recompute | Confirm delete. Stale edit from second browser context: reload latest or explicitly reapply after conflict. |
| UJ-06 Create goal | Progress → goal → type/target/window → save | Missing measurement: no-data state. No progress outside window; past dates permitted if valid window, expired state clear. Remove goal alone. |
| UJ-07 Backup | Profile/Data → export to Files → select import → preview → confirm → restore | Foreign profile warning; unsupported/invalid file rejected before mutation; retain current records if restore fails. |
| UJ-08 Share (Should) | Routine menu → export file → friend imports → map custom definitions → creates routine | Conflicting matching definitions: explicit map/rename choice. No notes or history exported. |

## 6. Screen states and accessibility checks

All lists: loading (brief local open), empty (explain and offer next action), valid data, error (show retry). No fake metrics. Disable duplicate submit during save; use status announcement for completion. Confirm destructive actions with item name and consequence; preserve focus when dialog closes. Archived definitions remain available when viewing past sessions or existing goals; distinguish archived from active. On real device test large text, VoiceOver, low-width portrait, keyboard on last set, long labels, months with six calendar rows, and both activity markers. Profile level can be visually decorative but numeric XP, milestones and reason must be legible.

## 7. Handoff

Acceptance follows PRD §11 and 07 testing scenarios. The prototype's example charts and scores are not production data. Build these screens against the domain model in 03 and metric rules in 05. No additional visual scope (social, dashboard, wearable, nutrition) is implied.
