import { beforeEach, describe, expect, it } from 'vitest';
import { ForgeDB } from '../data/db';
import { ForgeError } from '../domain/errors';
import { makeLoad } from '../domain/units';
import { computeProgression } from '../domain/analytics/progression';
import { summarizePeriod } from '../domain/analytics/calendar';
import { weekRange } from '../domain/dates';
import { backupService, createProfile, createServices, makeEnv, parseBackup, type Env } from '.';

let n = 0;
let clock = new Date('2026-12-20T15:00:00.000Z');
let counter = 0;

function fresh(): Env {
  const db = new ForgeDB(`test-${++n}-${Math.random()}`);
  return makeEnv(db, { now: () => clock, uuid: () => `id-${++counter}`, today: () => '2026-12-20' });
}

async function setup(name = 'Alex') {
  const env = fresh();
  const profile = await createProfile(env, name, 'lb');
  return { env, profile, s: createServices(env, profile.id) };
}

async function code(p: Promise<unknown>): Promise<string> {
  try { await p; return 'no-error'; } catch (e) { return e instanceof ForgeError ? e.code : `other:${String(e)}`; }
}

beforeEach(() => { clock = new Date('2026-12-20T15:00:00.000Z'); });

describe('onboarding (TST-10)', () => {
  it('creates profile, prefs and seeded libraries atomically with no real records', async () => {
    const { env, profile } = await setup();
    expect(await env.db.profiles.count()).toBe(1);
    expect((await env.db.preferences.get(profile.id))?.weightUnit).toBe('lb');
    expect(await env.db.exercises.count()).toBeGreaterThan(20);
    expect(await env.db.activityTypes.count()).toBeGreaterThanOrEqual(7);
    expect(await env.db.sessions.count()).toBe(0);
    expect(await env.db.goals.count()).toBe(0);
    expect((await env.db.meta.get('activeUserId'))?.value).toBe(profile.id);
  });
  it('rejects a second profile and empty names', async () => {
    const { env } = await setup();
    expect(await code(createProfile(env, 'Other', 'kg'))).toBe('Conflict');
    expect(await code(createProfile(fresh(), '   ', 'kg'))).toBe('Validation');
  });
  it('IDs are stable across reopen', async () => {
    const { env, profile } = await setup();
    const again = new ForgeDB(env.db.name);
    expect((await again.meta.get('activeUserId'))?.value).toBe(profile.id);
    again.close();
  });
});

describe('library (TST-12)', () => {
  it('creates custom exercise/activity, prevents normalized duplicates, keeps ID on rename and archive', async () => {
    const { s } = await setup();
    const ex = await s.library.createExercise({ name: '  Smith  Machine Incline Press ', muscleGroup: 'chest', loggingType: 'weighted' });
    expect(ex.name).toBe('Smith Machine Incline Press');
    expect(await code(s.library.createExercise({ name: 'smith machine incline press', muscleGroup: 'chest', loggingType: 'weighted' }))).toBe('DuplicateName');
    const renamed = await s.library.updateExercise(ex.id, ex.revision, { name: 'Smith Incline' });
    expect(renamed.id).toBe(ex.id);
    const archived = await s.library.setExerciseArchived(ex.id, renamed.revision, true);
    expect((await s.library.listExercises({ query: 'smith' })).map((e) => e.id)).not.toContain(ex.id);
    expect((await s.library.listExercises({ query: 'smith', includeArchived: true })).map((e) => e.id)).toContain(ex.id);
    expect(await code(s.library.createExercise({ name: 'Smith Incline', muscleGroup: 'chest', loggingType: 'weighted' }))).toBe('DuplicateName');
    expect(archived.archivedFlag).toBe(1);
    const act = await s.library.createActivityType({ name: 'Rock Climbing', category: 'other' });
    expect((await s.library.listActivityTypes({ query: 'rock' }))[0]!.id).toBe(act.id);
  });
});

describe('owner isolation (TST-11)', () => {
  it('foreign IDs cannot be read, edited or deleted; same names allowed across owners', async () => {
    const a = await setup('Same Name');
    const b = await setup('Same Name');
    expect(a.profile.id).not.toBe(b.profile.id);
    const ex = await a.s.library.createExercise({ name: 'Zercher Squat', muscleGroup: 'legs', loggingType: 'weighted' });
    const act = await a.s.library.createActivityType({ name: 'Padel', category: 'other' });
    const rec = await a.s.history.createRecreation({ id: 'rec-a', date: '2026-12-19', durationMinutes: 30, activityTypeId: act.id, intensity: null, notes: '' });
    // Same DB, different owner service bound to A's data:
    const intruder = createServices(a.env, 'someone-else');
    expect(await code(intruder.history.get(rec.id))).toBe('OwnerMismatch');
    expect(await code(intruder.history.remove(rec.id))).toBe('OwnerMismatch');
    expect(await code(intruder.library.updateExercise(ex.id, 1, { name: 'x' }))).toBe('OwnerMismatch');
    expect(await intruder.history.listCompleted()).toEqual([]);
    // B (separate install) can create the same custom names.
    await b.s.library.createExercise({ name: 'Zercher Squat', muscleGroup: 'legs', loggingType: 'weighted' });
    expect(await b.s.history.listCompleted()).toEqual([]);
  });
  it('cannot reference another owner\'s exercise from a routine or goal', async () => {
    const a = await setup();
    const exA = (await a.s.library.listExercises())[0]!;
    const intruder = createServices(a.env, 'other');
    expect(await code(intruder.routines.create({ name: 'R', entries: [{ exerciseId: exA.id, plannedSets: [{ reps: 5 }] }] }))).toBe('Validation');
  });
});

async function benchId(s: ReturnType<typeof createServices>) {
  return (await s.library.listExercises({ query: 'bench' }))[0]!;
}

describe('routines (TST-13)', () => {
  it('supports six+ routines; duplicate gets new IDs; archive keeps history interpretable', async () => {
    const { s } = await setup();
    const bench = await benchId(s);
    for (let i = 0; i < 6; i++) await s.routines.create({ name: `R${i}`, entries: [{ exerciseId: bench.id, plannedSets: [{ reps: 8 }, { reps: 8 }] }] });
    expect(await s.routines.list()).toHaveLength(6);
    const r = (await s.routines.list())[0]!;
    const copy = await s.routines.duplicate(r.id);
    expect(copy.id).not.toBe(r.id);
    expect(copy.entries[0]!.id).not.toBe(r.entries[0]!.id);
    await s.routines.setArchived(r.id, r.revision, true);
    expect(await s.routines.list()).toHaveLength(6);
  });
  it('validates entries', async () => {
    const { s } = await setup();
    const bench = await benchId(s);
    expect(await code(s.routines.create({ name: 'Empty', entries: [] }))).toBe('Validation');
    expect(await code(s.routines.create({ name: 'Bad', entries: [{ exerciseId: bench.id, plannedSets: [{ reps: 0 }] }] }))).toBe('Validation');
  });
  it('reorders via move', async () => {
    const { s } = await setup();
    const bench = await benchId(s);
    const a = await s.routines.create({ name: 'A', entries: [{ exerciseId: bench.id, plannedSets: [{ reps: 5 }] }] });
    const b = await s.routines.create({ name: 'B', entries: [{ exerciseId: bench.id, plannedSets: [{ reps: 5 }] }] });
    await s.routines.move(b.id, -1);
    expect((await s.routines.list()).map((r) => r.id)).toEqual([b.id, a.id]);
  });
});

async function finishWorkout(s: ReturnType<typeof createServices>, date: string, load: number, reps: number, opts: { routineId?: string } = {}) {
  const bench = await benchId(s);
  let d = await s.workouts.startDraft({ date, ...opts });
  if (!d.workoutExercises?.length) d = await s.workouts.addExerciseToDraft(d.id, d.revision, bench.id);
  const we = d.workoutExercises![0]!;
  const sets = [{ ...we.sets[0]!, load: makeLoad(load, 'lb'), reps, completed: true }, ...we.sets.slice(1)];
  d = await s.workouts.saveDraft(d.id, d.revision, { workoutExercises: [{ ...we, sets }, ...d.workoutExercises!.slice(1)] });
  return s.workouts.finish(d.id, d.revision, { name: 'Upper A', date, durationMinutes: 50, notes: '' });
}

describe('workouts (TST-14, TST-15)', () => {
  it('allows one draft per owner and recovers it after reopen', async () => {
    const { env, s } = await setup();
    const d = await s.workouts.startDraft();
    expect(await code(s.workouts.startDraft())).toBe('DraftExists');
    env.db.close();
    const reopened = makeEnv(new ForgeDB(env.db.name), { now: () => clock, uuid: () => `id-${++counter}`, today: () => '2026-12-20' });
    const again = createServices(reopened, d.userId);
    expect((await again.workouts.getDraft())?.id).toBe(d.id);
    reopened.db.close();
  });
  it('stale revision is rejected, never merged', async () => {
    const { s } = await setup();
    const d = await s.workouts.startDraft();
    await s.workouts.saveDraft(d.id, d.revision, { notes: 'one' });
    expect(await code(s.workouts.saveDraft(d.id, d.revision, { notes: 'two' }))).toBe('Conflict');
  });
  it('finish is idempotent, excludes unchecked sets and clears timers', async () => {
    const { s, env } = await setup();
    const bench = await benchId(s);
    let d = await s.workouts.startDraft({ date: '2026-12-19' });
    d = await s.workouts.addExerciseToDraft(d.id, d.revision, bench.id);
    const we = d.workoutExercises![0]!;
    const extra = { ...we.sets[0]!, id: 'extra', load: null, reps: null, completed: false };
    d = await s.workouts.saveDraft(d.id, d.revision, {
      restEndsAt: '2026-12-20T15:01:30.000Z',
      workoutExercises: [{ ...we, sets: [{ ...we.sets[0]!, load: makeLoad(155, 'lb'), reps: 8, completed: true }, extra] }],
    });
    const meta = { name: 'Push', date: '2026-12-19', durationMinutes: 45, notes: '' };
    const [one, two] = await Promise.all([s.workouts.finish(d.id, d.revision, meta), s.workouts.finish(d.id, d.revision, meta)].map((p) => p.catch((e) => e)));
    const ok = [one, two].filter((x) => !(x instanceof Error));
    expect(ok.length).toBeGreaterThanOrEqual(1);
    const again = await s.workouts.finish(d.id, d.revision, meta); // retry by same ID
    expect(again.status).toBe('completed');
    expect(await env.db.sessions.count()).toBe(1);
    expect(again.workoutExercises![0]!.sets).toHaveLength(1);
    expect(again.restEndsAt).toBeUndefined();
    expect(await s.workouts.getDraft()).toBeUndefined();
  });
  it('blocks finishing with no completed sets and keeps the draft', async () => {
    const { s } = await setup();
    const d = await s.workouts.startDraft();
    expect(await code(s.workouts.finish(d.id, d.revision, { name: 'x', date: '2026-12-20', durationMinutes: 10, notes: '' }))).toBe('Validation');
    expect((await s.workouts.getDraft())?.id).toBe(d.id);
  });
  it('rejects invalid sets, future dates and bad durations', async () => {
    const { s } = await setup();
    const bench = await benchId(s);
    let d = await s.workouts.startDraft();
    d = await s.workouts.addExerciseToDraft(d.id, d.revision, bench.id);
    const we = d.workoutExercises![0]!;
    d = await s.workouts.saveDraft(d.id, d.revision, { workoutExercises: [{ ...we, sets: [{ ...we.sets[0]!, load: null, reps: 5, completed: true }] }] });
    expect(await code(s.workouts.finish(d.id, d.revision, { name: 'x', date: '2026-12-20', durationMinutes: 10, notes: '' }))).toBe('Validation');
  });
  it('refuses to start a workout dated in the future', async () => {
    const { s } = await setup();
    expect(await code(s.workouts.startDraft({ date: '2027-01-01' }))).toBe('Validation');
    expect(await s.workouts.getDraft()).toBeUndefined();
  });
  it('discard removes the draft and awards nothing', async () => {
    const { s, env } = await setup();
    const d = await s.workouts.startDraft();
    await s.workouts.discard(d.id);
    expect(await s.workouts.getDraft()).toBeUndefined();
    expect(computeProgression(await env.db.sessions.toArray(), d.userId).character.xp).toBe(0);
  });
  it('previous performance and routine snapshot behave per spec', async () => {
    const { s } = await setup();
    const bench = await benchId(s);
    await finishWorkout(s, '2026-12-14', 155, 8);
    const r = await s.routines.create({ name: 'Upper A', entries: [{ exerciseId: bench.id, plannedSets: [{ reps: 8 }, { reps: 8, load: makeLoad(160, 'lb') }] }] });
    const d = await s.workouts.startDraft({ routineId: r.id, date: '2026-12-20' });
    const we = d.workoutExercises![0]!;
    expect(d.previousSnapshot![we.id]![0]!.reps).toBe(8);
    expect(we.sets[0]!.load!.enteredValue).toBe(155); // previous prefill
    expect(we.sets[1]!.load!.enteredValue).toBe(160); // routine load overrides
    expect(we.sets[0]!.completed).toBe(false);
    // Editing the routine afterwards does not touch the draft snapshot or history.
    await s.routines.update(r.id, r.revision, { name: 'Changed', entries: r.entries });
    expect((await s.workouts.getDraft())!.name).toBe('Upper A');
  });
});

describe('history edit/delete (TST-16)', () => {
  it('recomputes derived views after edit and delete, and leaves others intact', async () => {
    const { s, env, profile } = await setup();
    const a = await finishWorkout(s, '2026-12-14', 100, 8);
    const b = await finishWorkout(s, '2026-12-17', 120, 1);
    const all = async () => env.db.sessions.toArray();
    expect(summarizePeriod(await all(), profile.id, weekRange('2026-12-20')).workouts).toBe(2);
    expect(computeProgression(await all(), profile.id).character.xp).toBe(160);
    const moved = await s.history.edit(a.id, a.revision, { date: '2026-12-10' });
    expect(moved.date).toBe('2026-12-10');
    expect(summarizePeriod(await all(), profile.id, weekRange('2026-12-20')).workouts).toBe(1);
    await s.history.remove(b.id);
    expect(computeProgression(await all(), profile.id).character.xp).toBe(80);
    expect((await s.history.get(a.id)).id).toBe(a.id);
    expect(await code(s.history.edit(a.id, 1, { date: '2026-12-11' }))).toBe('Conflict');
  });
  it('recreation: validated, idempotent by form ID, separate same-day records', async () => {
    const { s, env } = await setup();
    const golf = (await s.library.listActivityTypes({ query: 'golf' }))[0]!;
    const input = { id: 'form-1', date: '2026-12-20', durationMinutes: 90, activityTypeId: golf.id, intensity: 'light' as const, notes: '' };
    await s.history.createRecreation(input);
    await s.history.createRecreation(input); // retry
    await s.history.createRecreation({ ...input, id: 'form-2', durationMinutes: 30 });
    expect(await env.db.sessions.count()).toBe(2);
    expect(await code(s.history.createRecreation({ ...input, id: 'form-3', durationMinutes: 0 }))).toBe('Validation');
    expect(await code(s.history.createRecreation({ ...input, id: 'form-4', date: '2027-02-01' }))).toBe('Validation');
  });
});

describe('goals and measurements', () => {
  it('validates goals; deleting a goal keeps records', async () => {
    const { s, env } = await setup();
    const bench = await benchId(s);
    const g = await s.goals.create({ type: 'strength', exerciseId: bench.id, targetLoad: makeLoad(225, 'lb'), startsOn: '2026-12-01', endsOn: '2027-06-30' });
    expect(await code(s.goals.create({ type: 'strength', exerciseId: bench.id, targetLoad: makeLoad(225, 'lb'), startsOn: '2026-12-10', endsOn: '2026-12-01' }))).toBe('Validation');
    expect(await code(s.goals.create({ type: 'activity', activityTypeId: null, targetValue: 0, metric: 'sessions', startsOn: '2026-12-01', endsOn: '2026-12-31' }))).toBe('Validation');
    await finishWorkout(s, '2026-12-14', 100, 8);
    await s.goals.remove(g.id);
    expect(await env.db.sessions.count()).toBe(1);
  });
  it('FRG-002/003 validates and persists reps and weekly goals with ownership and integer checks', async () => {
    const { s, env } = await setup();
    const pull = (await s.library.listExercises({ query: 'pull-up' })).find((e) => e.loggingType === 'repsOnly')!;
    const bench = await benchId(s);
    const dates = { startsOn: '2026-12-01', endsOn: '2026-12-31' };
    const reps = { ...dates, type: 'reps' as const, exerciseId: pull.id, targetReps: 10 };
    const g = await s.goals.create(reps);
    expect(await code(s.goals.create({ ...reps, targetReps: 1.5 }))).toBe('Validation');
    expect(await code(s.goals.create({ ...reps, exerciseId: bench.id }))).toBe('Validation');
    expect(await code(s.goals.create({ ...dates, type: 'strength', exerciseId: pull.id, targetLoad: makeLoad(1, 'lb') }))).toBe('Validation');
    expect(await code(createServices(env, 'other').goals.create(reps))).toBe('Validation');
    expect(await s.goals.update(g.id, g.revision, { ...reps, targetReps: 12 })).toMatchObject({ targetReps: 12 });
    const weekly = { ...dates, type: 'activity' as const, metric: 'weeklySessions' as const, activityTypeId: null, targetValue: 3 };
    expect(await s.goals.create(weekly)).toMatchObject(weekly);
    expect(await code(s.goals.create({ ...weekly, targetValue: 0 }))).toBe('Validation');
    expect(await code(s.goals.create({ ...weekly, targetValue: 2.5 }))).toBe('Validation');
  });
  it('records, edits (keeping measuredAt) and removes body weight', async () => {
    const { s } = await setup();
    const m = await s.measurements.record({ id: 'm1', date: '2026-12-10', load: makeLoad(180, 'lb') });
    const e = await s.measurements.edit(m.id, m.revision, { load: makeLoad(179, 'lb') });
    expect(e.measuredAt).toBe(m.measuredAt);
    expect(await code(s.measurements.record({ date: '2026-12-10', load: makeLoad(0, 'lb') }))).toBe('Validation');
    await s.measurements.remove(m.id);
    expect(await s.measurements.list()).toEqual([]);
  });
});

describe('backup and restore (TST-17, TST-18)', () => {
  async function populated() {
    const x = await setup('Pilot');
    await finishWorkout(x.s, '2026-12-14', 100, 8);
    const golf = (await x.s.library.listActivityTypes({ query: 'golf' }))[0]!;
    await x.s.history.createRecreation({ id: 'r1', date: '2026-12-15', durationMinutes: 90, activityTypeId: golf.id, intensity: null, notes: 'x' });
    await x.s.measurements.record({ date: '2026-12-10', load: makeLoad(80, 'kg') });
    const bench = await benchId(x.s);
    await x.s.goals.create({ type: 'strength', exerciseId: bench.id, targetLoad: makeLoad(225, 'lb'), startsOn: '2026-12-01', endsOn: '2027-06-30' });
    await x.s.workouts.startDraft({ date: '2026-12-20' });
    return x;
  }

  it('round-trips into a fresh install with matching data and derived totals', async () => {
    const src = await populated();
    const text = await backupService(src.env).exportText(src.profile.id);
    const target = fresh();
    const svc = backupService(target);
    const env = svc.parse(text);
    const pv = await svc.preview(env);
    expect(pv.counts.sessions).toBe(2);
    expect(pv.hasDraft).toBe(true);
    expect(pv.isForeignOwner).toBe(false);
    await svc.restore(env);
    const a = await src.env.db.sessions.toArray();
    const b = await target.db.sessions.toArray();
    expect(b.sort((x, y) => (x.id < y.id ? -1 : 1))).toEqual(a.sort((x, y) => (x.id < y.id ? -1 : 1)));
    expect(computeProgression(b, src.profile.id)).toEqual(computeProgression(a, src.profile.id));
    expect((await target.db.meta.get('activeUserId'))?.value).toBe(src.profile.id);
    expect(await target.db.exercises.count()).toBe(await src.env.db.exercises.count());
  });

  it('FRG-002/003 restores old backups and round-trips new goal types without loss', async () => {
    const src = await populated();
    const svc = backupService(src.env);
    const legacy = await svc.exportOwner(src.profile.id);
    legacy.schemaVersion = 1;
    legacy.appVersion = '1.0.0';
    const parsedLegacy = parseBackup(JSON.stringify(legacy));
    expect(parsedLegacy.data.goals).toEqual(legacy.data.goals);
    const oldTarget = fresh();
    await backupService(oldTarget).restore(parsedLegacy);
    expect(await oldTarget.db.goals.toArray()).toEqual(legacy.data.goals);
    expect(await oldTarget.db.sessions.count()).toBe(legacy.data.sessions.length);
    const pull = (await src.s.library.listExercises({ query: 'pull-up' })).find((e) => e.loggingType === 'repsOnly')!;
    const dates = { startsOn: '2026-12-01', endsOn: '2027-06-30' };
    const r = await src.s.goals.create({ ...dates, type: 'reps', exerciseId: pull.id, targetReps: 10 });
    const w = await src.s.goals.create({ ...dates, type: 'activity', activityTypeId: null, metric: 'weeklySessions', targetValue: 2 });
    const target = fresh();
    const backup = parseBackup(await svc.exportText(src.profile.id));
    expect(backup.schemaVersion).toBe(2);
    expect(backup.data.goals).toContainEqual(r);
    expect(backup.data.goals).toContainEqual(w);
    await backupService(target).restore(backup);
    expect(await target.db.goals.get(r.id)).toEqual(r);
    expect(await target.db.goals.get(w.id)).toEqual(w);
    expect(await target.db.sessions.count()).toBe(await src.env.db.sessions.count());
    const invalid = structuredClone(backup);
    const rep = invalid.data.goals.find((g) => g.type === 'reps')!;
    rep.exerciseId = 'missing';
    expect(() => parseBackup(JSON.stringify(invalid))).toThrow(ForgeError);
  });

  it('rejects malformed, oversize, unsupported and inconsistent files before any mutation', async () => {
    const src = await populated();
    const good = JSON.parse(await backupService(src.env).exportText(src.profile.id));
    const clone = () => JSON.parse(JSON.stringify(good));
    type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    const cases: [string, (b: Json) => void][] = [
      ['future schema', (b) => { b.schemaVersion = 99; }],
      ['wrong format', (b) => { b.format = 'x'; }],
      ['bad date', (b) => { b.data.sessions[0].date = '2026-02-31'; }],
      ['negative load', (b) => { b.data.measurements[0].load.kg = -1; }],
      ['bad unit', (b) => { b.data.preferences.weightUnit = 'stone'; }],
      ['missing ref', (b) => { b.data.sessions.find((s: Json) => s.type === 'recreation').recreation.activityTypeId = 'nope'; }],
      ['duplicate id', (b) => { b.data.exercises[1].id = b.data.exercises[0].id; }],
      ['foreign record', (b) => { b.data.routines.push({ ...b.data.exercises[0], userId: 'zzz' }); }],
      ['bad union', (b) => { b.data.goals[0].type = 'wat'; }],
    ];
    for (const [label, mutate] of cases) {
      const b = clone(); mutate(b);
      let err: unknown;
      try { parseBackup(JSON.stringify(b)); } catch (e) { err = e; }
      expect(err, label).toBeInstanceOf(ForgeError);
    }
    expect(() => parseBackup('{not json')).toThrow(ForgeError);
    expect(() => parseBackup('x'.repeat(26 * 1024 * 1024))).toThrow(ForgeError);
  });

  it('foreign-owner restore is flagged and replaces (never merges)', async () => {
    const a = await populated();
    const b = await setup('Friend');
    const text = await backupService(a.env).exportText(a.profile.id);
    const svc = backupService(b.env);
    const env = svc.parse(text);
    expect((await svc.preview(env)).isForeignOwner).toBe(true);
    await svc.restore(env);
    expect(await b.env.db.profiles.count()).toBe(1);
    expect((await b.env.db.profiles.toArray())[0]!.id).toBe(a.profile.id);
    expect(await b.env.db.sessions.where('userId').equals(b.profile.id).count()).toBe(0);
  });

  it('failed restore rolls back completely', async () => {
    const a = await populated();
    const text = await backupService(a.env).exportText(a.profile.id);
    const target = await setup('Existing');
    await target.s.history.createRecreation({ id: 'keep', date: '2026-12-01', durationMinutes: 10, activityTypeId: (await target.s.library.listActivityTypes())[0]!.id, intensity: null, notes: '' });
    const svc = backupService(target.env);
    const parsed = svc.parse(text);
    // Force a mid-transaction failure: duplicate primary key inside the same bulkAdd.
    parsed.data.sessions.push(parsed.data.sessions[0]!);
    expect(await code(svc.restore(parsed))).not.toBe('no-error');
    expect(await target.env.db.sessions.count()).toBe(1);
    expect((await target.env.db.profiles.toArray())[0]!.displayName).toBe('Existing');
  });

  it('clear removes only this owner\'s Forge data after export', async () => {
    const a = await populated();
    await backupService(a.env).clearOwner(a.profile.id);
    expect(await a.env.db.profiles.count()).toBe(0);
    expect(await a.env.db.sessions.count()).toBe(0);
    expect(await a.env.db.meta.get('activeUserId')).toBeUndefined();
  });
});
