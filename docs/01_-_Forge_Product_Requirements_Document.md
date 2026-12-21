# Forge — Product Requirements Document (PRD)

| Document property | Details |
|---|---|
| Product | Forge — Training Journal |
| Version | 1.0 |
| Date | 2026-12-20 |
| Status | Approved prototype; draft requirements baseline for review |
| Product owner | Brandon Pham |
| Target release | MVP / v1.0 |
| Target platform | iPhone-first Progressive Web App (PWA) |
| Initial audience | 3–5 individual users |
| Recurring operating cost target | CAD $0 |
| Reference | Approved interactive mobile prototype v3, plus persistent custom activity and exercise libraries and independent user profiles |

## 1. Executive summary

Forge is a private, local-first personal athletic journal that combines strength training, recreational activity logging, progress analytics, goal management, and RPG-style personal progression in a single application.

The product addresses the limitations of free fitness tracking apps, including restricted workout templates and limited historical performance analytics. Forge is not a commercial product or a reproduction of an existing proprietary interface. It will provide familiar workout-tracking functionality using its own design, data model, and calendar-first navigation.

The application will be distributed through a shared web URL and installed on an iPhone Home Screen. Each user will have an independent profile and dataset on their device. No paid subscription, backend database, Apple Developer membership, or mandatory account is required for the MVP.

## 2. Product vision and objectives

### 2.1 Vision

Give individuals a reliable, intuitive, and motivating way to record their athletic life, understand how they are progressing, and pursue meaningful goals while retaining ownership of their personal records.

### 2.2 Objectives

| ID | Objective | Proposed measure of success |
|---|---|---|
| OBJ-01 | Eliminate artificial limits on core tracking | Users can create and reuse more than three routines without payment or restrictions imposed by Forge. |
| OBJ-02 | Reduce workout-logging friction | A user can start a saved routine in no more than three intentional taps from the calendar home screen and log a prefilled set with one completion tap. |
| OBJ-03 | Create one athletic journal | Both strength and recreational activity appear in the same calendar and history, with separate and combined summaries. |
| OBJ-04 | Make historical performance useful | Users can view exercise trends, records and time-bound goals based on their own logged data. |
| OBJ-05 | Preserve individual ownership | Each user can export and restore their complete dataset independently. |
| OBJ-06 | Deliver low-maintenance distribution | 3–5 pilot users can install Forge on their own iPhones using the same URL; recurring required service costs remain CAD $0. |
| OBJ-07 | Encourage sustained participation | A profile reflects logged participation through transparent XP, levels, attributes and achievements without rewarding unsafe training volume or intensity. |

### 2.3 Product principles

- iPhone-first: prioritize one-handed, fast, readable interactions.
- Calendar-first: the home screen is a journal of real activity, not a generic dashboard.
- Local-first and offline-capable: essential functions do not depend on a connection after initial setup.
- Strength and recreation are distinct but equally valid activity types.
- Unlimited user-defined routines, exercises, activity types and goals, subject only to practical device storage limits.
- No advertisements, subscriptions, tracking SDKs or unnecessary external services.
- Personal progress is more important than competition or social comparison.
- Preserve historical facts when users modify routines, exercise libraries or profile preferences.

## 3. Users and access model

### 3.1 Primary users

| Persona | Need |
|---|---|
| Strength-focused user | Start familiar routines, record sets and reps, check previous lifts, and monitor progression. |
| Hybrid athlete | Record lifting alongside sports, golf, snowboarding, hiking and other recreation in one journal. |
| Progress-oriented user | Set measurable goals, see historical trends, and track achievements over time. |
| Product administrator / maintainer | Maintain one codebase, distribute updates to the group, and avoid recurring service costs. |

### 3.2 Independent user profiles

Forge supports an initial group of 3–5 people using the same application URL. Each creates an independent local profile on their own installed instance.

- Profile has a stable, non-display-name user identifier.
- User-owned records are scoped to that identifier from the outset.
- Profiles, routines, custom exercise and activity libraries, sessions, body measurements, goals, XP, preferences and backups remain separate.
- App code and the default library may be shared; personal records are not.
- There is no central list of users or remote account login in v1.0. The ability to switch among multiple local profiles on the same phone is deferred unless needed during pilot testing.
- Local isolation is not an authentication or encryption boundary on a shared/unlocked device.
- Remote viewing of friends' data, online accounts and real-time synchronization are explicitly deferred.
- Users can intentionally share individual routine files without sharing their history or profile. Full backup files must be treated as personal data.

## 4. Scope

### 4.1 In scope (v1.0)

| Module | Capabilities |
|---|---|
| Calendar | Default landing page; selectable dates; monthly calendar navigation; selected-day sessions; weekly/monthly summaries; direct entry points for lifting and recreation. |
| Train | Unlimited routines; blank workouts; default and custom exercise library; multi-exercise logging; set completion; previous performance; elapsed and rest timers; notes; draft recovery. |
| Recreation | Default and custom activities; date, duration, optional intensity and notes; historical logging and editing. |
| History | Chronological unified log; filters; session details; edits and deletion; updated analytics. |
| Progress | Exercise-specific trend lines; weight, estimated 1RM and volume metrics; personal records; time-bound strength, activity and optional body-weight goals. |
| Profile | Local identity; RPG levels, XP, attributes and achievements; body measurements; preferences; backup tools. |
| Platform | Responsive installable webpages; local database; offline operation; local user-owned data; static web hosting; versioned backup and restore. |

### 4.2 Deferred / out of scope

- Native iOS/App Store distribution, Apple Watch and Apple Health integration.
- Cloud accounts, shared profiles, remote social feeds, leaderboards, real-time synchronization and automated cloud backup.
- Paid APIs, advertisements, monetization or commercial SaaS operation.
- AI coaching, automated prescriptions, nutrition/calorie tracking, medical advice, GPS route tracking or wearable sensor integrations.
- Advanced program periodization, coach dashboards and automated workout plans.
- Sport-specific statistics (e.g., golf scorecards or snowboarding GPS runs); notes can capture this context in v1.
- Full Strong CSV migration, exercise illustrations, advanced set types, supersets and RPE/RIR are candidates for post-MVP or stretch delivery (see §7.9).

### 4.3 Constraints and assumptions

- App requires a compatible iPhone and an internet connection for first load and installation; desktop browsers may also be supported.
- Required recurring hosting and service costs must be CAD $0. A free static host such as GitHub Pages using its default HTTPS URL is the proposed distribution approach; public source visibility is acceptable for app code only, pending final implementation confirmation.
- Free hosting limits and platform terms may change. User history must remain portable if the host changes.
- Browser storage is not a guaranteed permanent backup; device loss, clearing app data or storage eviction can destroy local records.
- Installation is not App Store distribution. Offline support and iPhone behavior must be validated before release.
- No production personal information, backup files, private notes, credentials or actual workout records may be committed to a public repository.

## 5. Information architecture and UX

### 5.1 Primary navigation

Persistent horizontal bottom tab bar on iPhone, with labels and recognizable icons. Calendar opens by default after onboarding. Use a distinct, high-contrast light interface and a visually differentiated RPG profile.

| Tab | Responsibility | Key actions |
|---|---|---|
| Calendar | Activity journal and overview | Select date; navigate month; toggle Week/Month summary; start workout; log activity. |
| Train | Strength execution and reusable routines | Start, create, modify, resume and finish workouts; manage exercise library. |
| History | Review and maintain all sessions | Filter, inspect, edit, delete sessions. |
| Progress | Performance and goal tracking | Select exercise, metric, date range; review records; create and manage goals. |
| Profile | Identity, motivation and preferences | Review RPG progression; log measurements; manage units, timers and backups. |

### 5.2 Key user journeys

**UJ-01 — First use:** Open URL in Safari → install to Home Screen (optional) → create profile → select units → land on calendar.

**UJ-02 — Strength workout:** Calendar or Train → choose routine or empty workout → complete multiple exercises and sets → optional rest timer → finish → review date/duration → save → see calendar and history update.

**UJ-03 — Custom exercise:** During routine creation or active workout, search/select exercise → create missing exercise → save to own library → select immediately → available in future workouts, goals, search and charts.

**UJ-04 — Recreational activity:** Select a calendar date → Log activity → select or create a recreational type → enter duration, intensity and notes → save → see activity in the calendar, history, summaries and profile.

**UJ-05 — Browse history:** Choose date → inspect sessions; or History → select All, Strength or Recreation → open session → edit or delete → summaries and all derived metrics refresh.

**UJ-06 — Set goal:** Progress → New goal → choose strength, activity or body weight → select target, unit and end date → save → view progress and achievement status.

**UJ-07 — Recover data:** Profile → export full backup to Files → reinstall or obtain new iPhone → import backup → review and confirm restore → verify history and profile.

**UJ-08 — Share routine:** Export one routine as a portable file → friend imports file → new local routine appears without importing personal workouts or data.

### 5.3 Prototype design baseline

- Large, prominent calendar with selected-date state, strength/recreation indicators, and Monday-first layout.
- Summary cards immediately beneath calendar: workouts, recreation, active time.
- Readability: light surfaces, dark text, high-contrast cobalt interactions; distinguish activity types by text/labels as well as colour.
- Five labelled bottom tabs. No desktop-style sidebar on narrow screens.
- Workout logging optimizes for minimum taps; avoid keyboard obstruction and excessive modal nesting.
- Profile has a distinct RPG character-sheet presentation with levels, attributes, experience bars and achievements.
- No sample sessions in a real new profile unless the user explicitly chooses demo mode.

## 6. Requirements conventions

- **Must:** required for v1.0 acceptance.
- **Should:** valuable if feasible without compromising core release; not a release blocker.
- **Could:** optional future or exploratory work.
- **Deferred:** not included in v1.0.
- Functional requirements are uniquely identified for traceability. Acceptance criteria below are observable conditions, not implementation tasks.

## 7. Functional requirements

### 7.1 Identity, onboarding and local users

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| USR-01 | Must | Create an independent local profile with a display name and generated unique identifier. | New installation opens onboarding; saving a valid display name creates an empty profile and opens Calendar. |
| USR-02 | Must | Isolate all personally owned records by profile identifier. | Two independent installations use the same application code, but creating a routine or session on one does not create or alter records on the other. |
| USR-03 | Must | Persist preferences, profile, and identity locally. | Closing and reopening the installed application restores the same profile and records without login. |
| USR-04 | Must | Allow profile name and applicable settings to be edited. | Editing the name changes the display, but historical record ownership and IDs remain intact. |
| USR-05 | Should | Support intentional demo data mode distinct from real records. | Demo records can be tried and cleared without affecting an existing real profile. |

### 7.2 Calendar and summary

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| CAL-01 | Must | Open the Calendar tab as the default home screen after onboarding. | Returning to app from a fresh launch displays today's date and current month. |
| CAL-02 | Must | Display a month grid and navigate between months, including year transitions. | Previous/next navigation produces correct dates for December/January, February and leap years. |
| CAL-03 | Must | Select any displayed date and show that day's saved sessions. | Selecting a day with both lifting and recreation displays both records; selecting an empty day shows an empty state. |
| CAL-04 | Must | Distinguish strength and recreation on calendar dates; support both on one date. | A day with both types has distinct markers, with labels or an accessible description that does not rely only on colour. |
| CAL-05 | Must | Show Week and Month summary modes tied to selected date. | Selecting a date outside the previous week or month recalculates all three metrics for the period containing the new date. |
| CAL-06 | Must | Display workout count, recreational count and total active time for selected period. | A 50-minute strength session and 90-minute recreation session in the period produce 1 workout, 1 recreation and 2h 20m. |
| CAL-07 | Must | Provide shortcuts to today's date and logging flows. | Today selects current local date; Log activity prepopulates selected date; start workout opens routine selection with the selected date available. |
| CAL-08 | Should | Allow calendar view to retain selected date when moving between tabs during the same session. | Returning to Calendar from History preserves selected date unless Today or another date is explicitly selected. |

### 7.3 Exercise and activity libraries

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| LIB-01 | Must | Provide a searchable starter exercise library with names, primary muscle groups and supported logging types. | A user can search by exercise name and choose a predefined exercise. |
| LIB-02 | Must | Create a custom exercise, with name, primary muscle group and logging type. | User creates Smith Machine Incline Press using its dedicated editable name field and immediately finds it in routine builders, active workout selectors and goal lists; performance charts become available after qualifying history. It persists after app restart. |
| LIB-03 | Must | Provide a starter recreation library including common sports and activities. | Golf, snowboarding, hiking, walking, running, cycling and swimming can be selected without creating them manually. |
| LIB-04 | Must | Create and persist custom recreational activity types. | User creates Rock Climbing, logs a session, then selects Rock Climbing from the dropdown during a later session and when creating activity goals. |
| LIB-05 | Must | Allow custom library names and metadata to be edited, with stable IDs. | Renaming a custom item does not split its history into two unrelated exercises or activities. Historical display policy is consistent. |
| LIB-06 | Must | Prevent ambiguous duplicates and preserve references when library items are removed. | An equivalent normalized name triggers a duplicate warning; archiving a referenced item hides it from new-entry selectors but keeps prior records and trends. |
| LIB-07 | Should | Permit creation of a missing item directly from search/dropdown, without leaving or losing an active session. | User adds an exercise or activity from the relevant picker, returns to the original form, and can select the new item immediately. |

### 7.4 Routines and strength training

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| TRN-01 | Must | Create, edit, duplicate, reorder and archive/delete unlimited routines. | A user creates a fourth, fifth and sixth routine, modifies exercise ordering and can start each without limits. |
| TRN-02 | Must | A routine contains an ordered set of exercises and default planned sets/reps; defaults are editable. | A six-exercise routine can be configured with different set counts and rep targets and subsequently reused. |
| TRN-03 | Must | Start an empty session or instantiate a routine into a new session. | Starting the same routine twice produces two independent workout sessions. |
| TRN-04 | Must | Add, remove and reorder multiple exercises within an active session. | User can complete a workout with at least six exercises and modify the current exercise list without modifying the original routine unless explicitly saved back. |
| TRN-05 | Must | Log weight and repetitions for multiple sets per exercise, mark sets complete/incomplete, add/delete sets. | User enters 3 sets for Bench Press and 4 sets for Lat Pulldown; completed sets are recorded independently and unchecked planned sets are excluded from completed results. |
| TRN-06 | Must | Support weighted and bodyweight/reps-only logging. | Pull-ups may be recorded by reps without requiring invented external weight; weight-based volume uses explicit external load only. |
| TRN-07 | Must | Show previous comparable performance for each exercise. | If the last saved session contains 155 lb × 8 for set 1, the next session shows that result in the previous-performance field. |
| TRN-08 | Must | Provide elapsed workout timer and configurable rest timer with start/reset controls. | Completing a set can initiate a configurable countdown; reopening an active workout displays elapsed time from saved timestamps. No background notification guarantee. |
| TRN-09 | Must | Automatically save active workout drafts to local storage. | Completing two sets, leaving the app and reopening it restores the exercise list and set values without creating a duplicate finished session. |
| TRN-10 | Must | Finish and save a session with date, duration, title and optional notes. | Saving a valid completed workout creates a single history record and updates date summaries, records, goals and profile. |
| TRN-11 | Must | Allow users to discard an unfinished workout with confirmation. | Discard removes the draft and does not add a history entry or reward XP. |
| TRN-12 | Must | Provide clear system feedback and validation during logging. | Invalid weights/reps or a finish attempt with no completed sets are blocked with meaningful guidance, without losing valid inputs. |
| TRN-13 | Should | Share/import an individual routine file containing its exercises and planned sets. | A friend's imported routine is created locally and does not contain the sender's profile, historical results, notes or other private records. Missing library items are mapped or created with confirmation. |

### 7.5 Recreational activity

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| REC-01 | Must | Start a recreational log from Calendar or Train. | User can log recreation without entering a strength exercise/set table. |
| REC-02 | Must | Capture activity type, date, positive duration in minutes, optional intensity and notes. | A user saves 150 minutes of Snowboarding with a note; the record appears in history with its details. |
| REC-03 | Must | Support custom activity creation and reuse. | A custom type is stored independently of a single session and subsequently appears in activity selectors (LIB-04). |
| REC-04 | Must | Treat each saved activity as a separate recreation session. | Two different activities on the same day contribute two recreation sessions and the sum of their durations. |
| REC-05 | Should | Make additional activity metrics optional where appropriate (e.g., distance, score). | A user can capture additional information in notes without needing structured sport-specific forms. |

### 7.6 History

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| HIS-01 | Must | Display all completed sessions in reverse chronological order. | Strength and recreation from different dates appear together, newest first. |
| HIS-02 | Must | Filter history by All, Strength and Recreation. | Each filter shows only matching records without permanently altering data. |
| HIS-03 | Must | View session detail. | Strength details include exercises, completed sets, weights/reps, duration and notes; recreation includes activity type, date, duration, intensity if recorded, and notes. |
| HIS-04 | Must | Edit completed history, including dates and session-specific fields. | Moving a session to a different date updates both dates' calendar markers and summaries; changing sets updates charts and records. |
| HIS-05 | Must | Delete a completed session with confirmation. | Deleting a session removes it from history and all computed totals, records and XP; other sessions remain intact. |
| HIS-06 | Must | Preserve historical workouts independently of routine changes. | Editing/deleting Upper A does not modify the previously completed Upper A session or its exercise sets. |

### 7.7 Progress and goals

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| PRG-01 | Must | Select an exercise and display historical trend lines using completed, comparable sets. | Selecting Bench Press displays actual saved performance, not fixed mock chart values. |
| PRG-02 | Must | Support heaviest completed set, workout volume and estimated 1RM trends for applicable exercises. | A user's selected metric changes the displayed chart and its unit; a reps-only movement does not display an invented weighted 1RM. |
| PRG-03 | Must | Offer date ranges of 1 month, 3 months, 6 months, 1 year and all history. | Selecting a range filters by dates and handles no-data/one-point states clearly. |
| PRG-04 | Must | Calculate personal records from qualifying completed sets. | A new heaviest completed load updates the load record; editing/deleting the record-holding set recomputes the result from remaining data. |
| PRG-05 | Must | Create a goal for any active exercise, with an external-weight target for weighted exercises or a single-set reps target for reps-only exercises, plus end date. | User creates a 225 lb Bench Press goal or a 10-rep Pull-up goal and sees qualifying performance and status. |
| PRG-06 | Must | Create a recreational goal with activity type or all recreation, target total session count, total minutes or weekly session count, and end date. | User sets 10 total Snowboarding sessions or 2 per week; logged activities update Progress and the selected calendar week. |
| PRG-07 | Must | Support optional body-weight goals with target weight and end date. | User enters a target and sees recorded body weight and remaining numerical difference in selected units; no recommended pace or prescribed weight change is generated. |
| PRG-08 | Must | Show goal status, progress, deadline and date range. | A goal distinguishes active, achieved and expired; ending dates are visible; a qualifying historical edit recalculates achievement. |
| PRG-09 | Must | Allow goals to be edited, completed automatically when achieved and deleted with confirmation. | Editing target/date changes computed status; removing a goal does not remove its underlying activity records. |
| PRG-10 | Must | Display strength and recreational totals with appropriate units. | Strength session count, recreation count and durations are shown without combining unlike weight and recreation metrics. |
| PRG-11 | Should | Display sets by primary muscle group and trends in training consistency. | Completed weighted/reps-only working sets populate a group summary based on exercise metadata; primary-muscle attribution is labelled as an approximation. |

### 7.8 Profile and RPG progression

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| PRO-01 | Must | Provide a personal character sheet with display name, level, total XP and progress to next level. | A saved qualifying activity increases XP and updates level and next-level display consistently. |
| PRO-02 | Must | Display Strength, Endurance, Athleticism and Discipline attributes. | Each attribute uses a documented deterministic rule based on logged participation and an appropriate milestone scale. |
| PRO-03 | Must | Award achievements based on transparent milestones. | An achievement such as 10 strength workouts unlocks upon the tenth valid saved workout and its criteria are visible. |
| PRO-04 | Must | Derive progression from completed records, not repeated button presses, training intensity or weight lifted. | Saving a session twice through accidental retry does not duplicate XP; editing/deleting a completed record recomputes progression. |
| PRO-05 | Must | Record dated personal body-weight measurements and display recorded values. | Multiple measurements can be stored, viewed and individually corrected; current value updates from the most recent valid measurement. |
| PRO-06 | Must | Manage weight units, default rest timer and profile preferences. | Settings persist; changing lb to kg updates displayed values without modifying the original physical load. |
| PRO-07 | Should | Provide descriptive achievement tiers and class/title for the character profile. | Users see a non-competitive label such as Hybrid Athlete without comparison to other users. |

### 7.9 Portability and platform capabilities

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| DAT-01 | Must | Persist profile, libraries, routines, sessions, drafts, goals, measurements and settings locally. | Records remain available after closing/reopening the installed app and after a compatible application update. |
| DAT-02 | Must | Export a full, versioned, self-contained backup (JSON). | Exported backup includes owner ID, schema version and all required related entities, with no dependency on the web host. |
| DAT-03 | Must | Restore a valid backup with validation, preview and explicit confirmation. | Restoring to a fresh instance recreates the records and derived totals. Invalid or incompatible backups do not erase existing data. |
| DAT-04 | Must | Prevent accidental cross-user mixing during restore. | A different owner ID produces a warning and an explicit replace-profile confirmation; no silent merging. |
| DAT-05 | Must | Provide a clear local-data warning and a way to intentionally clear a profile after backup warning and confirmation. | User understands that deletion is irreversible without backup. No automatic network transfer of history occurs. |
| PWA-01 | Must | Serve the application through HTTPS and supply app name, icon and installation metadata. | On a supported iPhone, the user installs the app from Safari and launches it from a Home Screen icon. |
| PWA-02 | Must | Enable offline operation after the required application files are successfully cached. | With Wi-Fi and cellular disabled, users can open Forge, complete a workout, log recreation, view analytics and create a backup. |
| PWA-03 | Must | Support safe release updates, including schema changes and migration failures. | Existing profile data survives an update; failed migrations leave the previous data intact and surface a recovery path. |
| PWA-04 | Must | Operate without paid external services or mandatory application authentication. | 3–5 pilot users independently access and install the same application with no required paid account. |
| DAT-06 | Should | Export human-readable session history as CSV in addition to JSON backups. | CSV contains a documented column layout; exports do not expose other local profiles' data. |
| DAT-07 | Could | Import a supported Strong CSV history file. | Import format is verified against a real sanitized export before development; unsupported fields are reported. |
| TRN-14 | Could | Track warm-up, drop and failure sets, RPE/RIR and supersets. | Additional set classifications have documented analytics exclusions and do not complicate normal working-set logging. |

## 8. Business rules and analytics

The following are proposed operational rules for implementation. They are intended to remove ambiguity; any change to these rules should be recorded and tested.

| ID | Rule |
|---|---|
| BR-01 | A session is either Strength or Recreation. A user may record any number of sessions on a day. Only completed, saved sessions contribute to totals. |
| BR-02 | Calendar dates are stored as local calendar dates, independent of UTC midnight. Timestamps are retained separately for timing and audit. Week = Monday through Sunday; month = first through last day of selected calendar month, inclusive. |
| BR-03 | Strength workout count = count of saved strength sessions in period. Recreation count = count of saved recreational sessions. Active time = sum of recorded session durations. Time may double-count overlapping sessions; no wearables-derived or inferred activity time. |
| BR-04 | A finished strength workout must have at least one valid completed set. A completed set requires valid reps and, where applicable, a nonnegative external load. Planned/unchecked sets do not count. Recreation requires a valid date, type and positive duration. Future planned activity is not recorded as completed. |
| BR-05 | Use a canonical load unit internally (recommended kg) while retaining the originally entered value/unit when necessary for faithful display/import. Changing preferred units does not alter physical load. Display rounding does not change stored values. |
| BR-06 | External-load volume = sum(weight × reps) over qualifying completed weighted sets, expressed in lb·reps or kg·reps (commonly displayed as total training volume in lb or kg). Bodyweight movements contribute reps/sets but not assumed external weight. Recreation has no weightlifting volume. |
| BR-07 | Heaviest set = max qualifying external load for a selected exercise in each workout. Estimated 1RM uses Epley: load × (1 + reps/30); a true single-rep set uses its actual load. Label estimates and limit estimates to applicable loaded sets with 1–10 reps; no medical inference. |
| BR-08 | Personal records are derived from valid historical sets. Earliest logged achievement date is used for ties unless an alternate documented rule is adopted. PRs recalculate on edit/delete. |
| BR-09 | Previous performance is the most recent qualifying saved session containing the same exercise ID before the active session's training date/time; set ordering is preserved. No result is shown if no comparable set exists. |
| BR-10 | Routine content is copied into the new workout as a snapshot. Use stable exercise identity for analytics; store enough historical session metadata to reconstruct what was performed. Renames must not break identity. |
| BR-11 | An exercise goal evaluates qualifying completed sets for its selected exercise within the inclusive goal window. Weighted movements use highest external load; reps-only movements use highest single-set repetitions. Achieved when a qualifying value meets/exceeds the target. |
| BR-12 | A recreational goal counts saved qualifying activities or sums their recorded minutes within the window. Weekly session goals repeat Monday–Sunday, counting only sessions within both the week and the inclusive goal window through today. The target is not prorated for partial weeks. Custom activity types use the same stable IDs and logic. Goal targets and deadlines must be valid. |
| BR-13 | Body-weight goals use dated measurements and show the arithmetic difference to target, not an implied health rating. Consider goal achieved when the recorded value reaches the target at the user's display precision. No automatically prescribed targets or timelines. |
| BR-14 | Goal default start date is creation date; user may select an earlier valid start date. End date is inclusive and cannot precede start date. Achievement is calculated from within the goal window. If deadline passes without achievement, show expired; retain past history. For weekly goals, Progress shows current (or final) week status, while Calendar shows the selected week; a met week is not permanent goal completion. |
| BR-15 | XP and achievements are derived from qualifying completed activity and do not reward increased load, calories, intensity or body-weight changes. Drafts and deleted records earn no XP. Duplicate saves may not generate duplicate rewards. |
| BR-16 | Default progression values for initial testing: 80 XP per strength session, 50 XP per recreation session, 250 XP per character level; start at level 1. Provisional attribute rules: Strength +80 per strength workout; Endurance +70 per qualifying endurance activity; Athleticism +60 per recreation session; Discipline +35 per unique active date; 200 attribute XP per level. |
| BR-17 | RPG milestones are non-competitive. Example initial achievements: Iron Initiate (10 strength sessions), Explorer (5 recreational sessions). Recalculate on changes; achievements may relock if their qualifying records are removed. |
| BR-18 | Backup/restore transactions preserve stable IDs, references and schema version. Restore must be validated before replacing existing data and must not silently merge unrelated profiles. |
| BR-19 | Custom exercise/activity names are trimmed and compared case-insensitively within their respective owner-scoped libraries. Referenced definitions are archived rather than destructively deleted. Archived types remain usable for existing history/goal analytics. |
| BR-20 | A logged body weight is a user-supplied observation. Measurements, goals and activity history are private and never automatically shared with other users. |

### 8.1 Derived metrics and empty states

| Metric | Calculation / unit |
|---|---|
| Workout count | Count of completed strength sessions. |
| Recreational activity count | Count of completed recreation sessions. |
| Active time | Sum of saved durations in minutes; display as hours/minutes. |
| Working sets | Count of qualifying completed sets (default v1 sets are working sets). |
| Volume | Sum of explicit load × reps; unit lb·reps or kg·reps. |
| Heaviest set | Maximum external load within the relevant session or range. |
| Estimated 1RM | Approximate Epley estimate, subject to BR-07; not a tested maximum. |
| Activity goal progress | Qualifying count or duration / target; show actual value, cap visual bar at 100%. |
| Strength goal progress | Best qualifying load / target; show actual value and units. |
| Body weight | Latest dated measurement and absolute/signed difference from target; avoid fabricated percent progress. |
| Level | 1 + floor(total qualifying XP / 250), using provisional rule BR-16. |

Do not represent missing performance data as zero weight or a flat zero graph. Show a clear no-data state, a single marker for one observation, or a properly scaled chart with multiple observations.

## 9. Conceptual data requirements

This section describes business entities and ownership, not a final physical database schema.

| Entity | Key conceptual attributes | Ownership / relationships |
|---|---|---|
| User profile | user_id, display_name, created_at | Root owner of personal records. |
| Preferences | user_id, unit, rest_timer, accessibility settings if applicable | One per user. |
| Exercise definition | exercise_id, user_id or shared default marker, name, primary muscle group, logging type, archived | Referenced by routine and workout exercises and strength goals. |
| Activity definition | activity_type_id, user_id or shared default marker, name, category, archived | Referenced by recreation sessions and activity goals. |
| Routine | routine_id, user_id, name, ordered entries, timestamps | One user; many routine exercises. |
| Routine exercise | routine_exercise_id, routine_id, exercise_id, order, planned sets/reps | Belongs to routine. |
| Session | session_id, user_id, type, local date, duration, title, status, notes, timestamps | One user; type-specific detail. |
| Workout exercise | workout_exercise_id, session_id, exercise_id, name snapshot, order | Many per strength session. |
| Workout set | set_id, workout_exercise_id, set order, load, original unit, reps, completed | Many per workout exercise. |
| Recreation detail | session_id, activity_type_id, name snapshot, intensity, notes | One per recreation session. |
| Goal | goal_id, user_id, goal type, related exercise/activity ID, target, unit, start_date, end_date | Many per user; computed status. |
| Body measurement | measurement_id, user_id, measurement date/time, metric type, value, unit | Many per user. |
| Progression | user_id, rule version, derived XP/levels, milestone definitions | Derived from saved sessions; cache only if needed. |
| Backup manifest | owner ID, schema version, app version, exported_at, record payload/check information | Self-contained portable dataset. |

### 9.1 Conceptual cardinality

- User 1:N Routines, Sessions, Goals, Body measurements and Custom library definitions.
- Routine 1:N Routine exercises; Exercise definition 1:N Routine exercises.
- Strength session 1:N Workout exercises; Workout exercise 1:N Sets.
- Recreation session N:1 Activity definition.
- Exercise / activity definitions can be referenced by many goals and completed records.
- All personal entities must resolve to exactly one user owner; relationships cannot reference another user's private records.

## 10. Non-functional requirements

| ID | Category | Priority | Requirement / release target |
|---|---|---|---|
| NFR-01 | Cost | Must | CAD $0 required recurring hosting, API, database and app distribution costs under initial 3–5 user workload. |
| NFR-02 | Usability | Must | Usable on iPhone in portrait orientation; one-handed-friendly bottom navigation; clearly labelled controls and predictable keyboard behavior. |
| NFR-03 | Accessibility | Must | High contrast (target WCAG 2.2 AA: 4.5:1 for ordinary text, 3:1 for large text and relevant UI boundaries); usable with VoiceOver and Dynamic Type/browser zoom where feasible. Touch targets target 44×44 CSS px for primary actions. No colour-only status indicators. |
| NFR-04 | Offline | Must | Cached app shell and local data support core logging/reading features without network after first successful initialization; show useful first-run/offline messages when not ready. |
| NFR-05 | Persistence | Must | Completed records and draft changes survive normal app closure, refresh and device restart; commits are atomic for related entities. |
| NFR-06 | Performance | Should | Target warm app launch under 2 seconds, ordinary local interactions under 250 ms, and history/chart refresh under 1 second on pilot iPhones with 1,000 sessions; measure during pilot rather than claim untested performance. |
| NFR-07 | Privacy | Must | No personal workout/body records sent to hosting, external analytics or another user's device by default; use no unnecessary third-party telemetry. |
| NFR-08 | Security | Must | HTTPS hosting; validate imported files and user inputs; escape displayed text; avoid unsafe executable contents in imports; do not store credentials, secrets or real records in source/client bundle. |
| NFR-09 | Data integrity | Must | Stable identifiers; owner-scoped queries; no orphaned relationships; duplicate-save prevention; normalized units; recoverable migration/import failures. |
| NFR-10 | Portability | Must | Full versioned JSON backup/restore without reliance on an online account, and documented export process accessible from Profile. |
| NFR-11 | Maintainability | Must | One version-controlled codebase, separated domain logic and UI, documented schema/migrations, automated tests for critical calculations and straightforward static build/deploy. |
| NFR-12 | Compatibility | Must | Validate on supported pilot iPhones using Safari and installed Home Screen mode; document minimum tested iOS version and any timer/background behavior limitations. |
| NFR-13 | Reliability | Must | App reports storage errors or unsuccessful saves; no success feedback until the record is committed; failed writes must preserve current user inputs where possible. |
| NFR-14 | Updates | Must | Use version-aware cache updates and database migrations; do not reload abruptly during active workout; provide safe recovery or backup guidance. |
| NFR-15 | Ownership | Must | Privacy and backup explanations visible to users. Local records are not guaranteed encrypted independently of device security, and browser storage is not a permanent backup. |

## 11. Release acceptance and testing

### 11.1 End-to-end acceptance scenarios

| Test ID | Scenario | Expected result | Requirements |
|---|---|---|---|
| UAT-01 | Install Forge from shared HTTPS URL on two separate pilot iPhones and create different profiles. | Both launch independently; data entered on one is absent from the other. | USR-01–04, PWA-01, PWA-04 |
| UAT-02 | Create six routines; create a custom exercise and use it in two routines. | All routines persist; exercise appears in relevant pickers and charts after restart. | LIB-01–02, TRN-01–02 |
| UAT-03 | Start a six-exercise workout, complete sets, close app, reopen and finish. | Draft recovers; one session saved; only completed sets counted. | TRN-03–12, DAT-01 |
| UAT-04 | Add Rock Climbing during recreational log; restart; log again. | Custom activity remains selectable, each record is counted separately. | LIB-03–07, REC-01–04 |
| UAT-05 | Log strength (50 min) and recreation (90 min) on one day, select that day, switch Week/Month. | Day shows both; summaries reflect 1 workout, 1 recreation and 2h20m plus other applicable period records. | CAL-01–07, BR-01–03 |
| UAT-06 | Navigate between months and weeks around December/January and leap-day February. | Period boundaries and local calendar dates are correct. | CAL-02, CAL-05, BR-02 |
| UAT-07 | Edit a routine after completing it; edit/date-shift/delete its historical session separately. | Routine edits preserve history; session changes update calendar, history, metrics, goals and profile. | HIS-01–06, TRN-01, BR-09–10 |
| UAT-08 | Complete weighted sets across three dates and select different exercise metrics/ranges; add a bodyweight set. | Trends are derived correctly with explicit load/rep units; no fabricated 1RM for reps-only movements. | PRG-01–04, BR-05–08 |
| UAT-09 | Set strength and activity goals with deadlines and log qualifying/non-qualifying sessions. | Progress counts only valid records inside date windows; achieved/active/expired states are accurate. | PRG-05–10, BR-11–14 |
| UAT-10 | Log two dated body measurements and a body-weight goal; revise a measurement. | Latest measured value and numerical distance to goal refresh; no automated health prescription. | PRO-05, PRG-07, BR-13 |
| UAT-11 | Log sessions, unlock a milestone, retry save, then delete a qualifying activity. | XP and attributes update deterministically; duplicate save does not inflate score; milestone reflects remaining data. | PRO-01–04, BR-15–17 |
| UAT-12 | Use airplane mode after installation and successful cache initialization. | App opens, saves new sessions, displays calendar and analytics, and exports backup without network. | PWA-02, NFR-04–05, DAT-02 |
| UAT-13 | Export full backup from one profile; restore in a fresh test instance; attempt invalid/foreign backup. | Valid restore has matching records and totals; invalid backup rejected without deletion; foreign owner prompts explicit replacement. | DAT-02–05, BR-18 |
| UAT-14 | Update app with an existing dataset and active draft. | New app version loads safely; profile, history and draft preserved; no abrupt loss during workout. | PWA-03, NFR-14 |
| UAT-15 | Walk through all five tabs and logging flows on iPhone portrait with enlarged text and VoiceOver. | Essential controls remain readable, reachable and correctly labelled. | NFR-02–03, NFR-12 |
| UAT-16 | Review code bundle/network activity and recurring service requirements. | No private records or secrets in distributed assets; no automatic transfer of user history; no required paid infrastructure. | NFR-01, NFR-07–08 |
| UAT-17 | Change lb/kg settings and re-open prior sessions, goals and charts. | Converted values agree to display precision; canonical historical loads are unchanged. | PRO-06, BR-05 |

### 11.2 Definition of done

- All Must requirements implemented, traceable to passing acceptance tests; Should/Could items documented if deferred.
- No open critical/high-severity defects involving data loss, duplicate records, privacy, incorrect calculations, inaccessible core controls or failed offline logging.
- Actual iPhone installation, offline reopening and core logging verified on pilot devices.
- At least two independent profiles/installations pass isolation testing; all 3–5 pilot users can use their own instance.
- Backup and restore round-trip tested with representative records before users depend on Forge.
- Application updates and schema migrations tested against prior data, including an unfinished workout.
- Required recurring service cost verified as CAD $0 at release.
- User-facing instructions cover install, basic use, offline limitations and backup/restore.
- Product owner approves core flows and visual readability on the actual phone.

### 11.3 Pilot evaluation (proposed)

Run a two-week pilot after release readiness checks with 3–5 users. Ask users to log several real strength and recreation sessions where relevant, create a personal routine, review trends, and test a backup. Collect feedback informally (no telemetry required).

Success signals: no unresolved data-loss or isolation issues, all participants can install and log independently, users can locate calendar summaries and charts, and the product owner considers the workout logging experience suitable as a daily alternative to existing apps.

## 12. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Browser storage eviction, phone loss or cleared website data | High — potential loss of all records | Versioned backup/restore is a Must; provide backup prompts and guidance; validate storage handling on iPhone. |
| PWA cache/update problems | High — app unavailable offline or stale code | Cache versioning, controlled updates, migration tests, offline smoke tests; clear status for first initialization. |
| Miscomputed trends or units | High — inaccurate progress | Canonical unit storage, deterministic tested formulas, empty states and consistent recalculation after edits. |
| Shared code mistaken for shared accounts | Medium — user expectations or privacy | Explicitly explain local-only isolation; no login or central aggregation in MVP. |
| Public repository exposure | High if actual user data is committed | Commit only app code, synthetic fixtures and non-sensitive docs; exclude all real personal exports and secrets. |
| Free hosting or iOS capabilities change | Medium — cost/distribution/behavior changes | Keep app portable, avoid proprietary backend, document tested environment and maintain data export. |
| RPG feature encourages quantity over wellbeing | Medium | Reward participation rather than load/intensity/body-weight change; transparent scoring, no leaderboard or punitive streaks. |
| Scope creep into a full health or social platform | Medium — delays v1 | Maintain MoSCoW priorities and explicit deferred scope. |
| Device-level privacy on an unlocked/shared phone | Medium | Explain device-local security model; no claim of strong account authentication or independent encryption. |
| Loss of backup during migration to another domain | High | Export before moving to a new origin; document restore into new installation, as browser storage is origin-scoped. |

## 13. Implementation direction (non-binding)

The agreed platform is an iPhone-first PWA delivered through static HTTPS hosting. Proposed implementation choices are React + TypeScript, a lightweight build tool (Vite), IndexedDB (optionally Dexie), a service worker, a local chart library and GitHub Pages or an equivalent zero-cost static host. All analytics and user-owned data processing occur locally.

These are recommendations, not mandated dependencies. The technical architecture document will determine the final implementation, schema, validation approach, migration paths, caching strategy, tests, and deployment process.

## 14. Product decisions and open items

### 14.1 Confirmed through discovery

| Decision | Status |
|---|---|
| Calendar-first workflow instead of a separate dashboard | Confirmed |
| Five horizontal mobile tabs: Calendar, Train, History, Progress, Profile | Confirmed |
| Readable, high-contrast light interface with RPG-inspired profile | Confirmed |
| Multiple exercises and sets per workout, unlimited routines | Confirmed |
| User-created exercises AND recreational types persist in future selections | Confirmed |
| Week/month totals follow selected calendar date | Confirmed |
| Unified history includes both strength and recreation | Confirmed |
| Time-bound goals for strength, weight and activity | Confirmed |
| Independent profiles/history for an initial 3–5 users | Confirmed |
| Local-first, zero-cost PWA with backup/restore | Confirmed |

### 14.2 Proposed decisions requiring validation

| Item | Proposed default |
|---|---|
| Product name | Forge as working title; final branding may change. |
| Week boundary | Monday–Sunday (matches revised prototype). |
| User model | One locally owned profile per installed instance; user_id present in schema; no cloud login or on-device profile switcher initially. |
| Load handling | Canonical kg with user-selected lb/kg display and explicit external load semantics. |
| Goal windows | Start date defaults to creation, can be chosen; inclusive end date; achievement derived from qualifying records. |
| Body-weight goal handling | Optional manual record, numeric target, no nutrition or pace advice. |
| XP and achievements | Prototype-derived starting rules BR-16–17; tune only after pilot feedback. |
| Routine sharing | File-based, minimal template contents; classified Should to protect the core release. |
| Strong CSV migration | Stretch requirement after inspecting an actual anonymized export. |
| Hosting | Free static HTTPS with public application code if GitHub Pages is used; no individual records hosted. |
| Minimum supported iOS | Determine from pilot users' devices and compatibility testing before launch. |
| First-run data | Empty real profiles; optional isolated demo mode. |

No unresolved decision prevents beginning architecture design. The above proposed defaults should be accepted or amended before their associated implementation stories are finalized.

## 15. Documentation and delivery sequence

This PRD is the source of truth for functional scope. Subsequent documents should reference its requirement IDs, not duplicate them.

1. User journeys, screen specifications and UX wireframes.
2. Domain model, data dictionary and business rules specification.
3. Technical architecture, PWA/offline strategy and deployment model.
4. Analytics and progression metric specification.
5. Product backlog: epics, stories, dependencies and implementation sprints.
6. Test strategy and UAT scenarios mapped to requirement IDs.
7. Deployment, installation, backup and maintenance guide.

### Proposed delivery increments

| Increment | Outcome |
|---|---|
| Foundation | App shell, navigation, local identity, database/schema, seeded libraries, install/offline framework. |
| Training | Routine management, custom libraries, multi-exercise active workout, timers and draft recovery. |
| Journal | Recreational activity, calendar summaries, history/detail/edit/delete. |
| Progress | Exercise trends, personal records, time-bound goals, body measurements. |
| Profile | XP, attributes, achievements, settings and backup/restore. |
| Release | iPhone testing, multi-user isolation, migration/offline verification and pilot readiness. |

---

**Baseline note:** The reviewed visual prototype illustrates the intended user experience; it is not evidence that production requirements, offline installation, storage durability, analytics rules or multi-user isolation have already been implemented. The PRD establishes what must be built and verified.
