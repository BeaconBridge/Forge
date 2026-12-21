import { useState } from 'react';
import type { Routine, RoutineEntry } from '../../domain/models/types';
import { useOwner } from '../../app/context';
import { Confirm, Field, Sheet } from '../../components/ui';
import { ExercisePicker } from './ExercisePicker';
import { userMessage } from '../../domain/errors';
import { loadIn, makeLoad, formatNumber } from '../../domain/units';
import { parseNumber } from '../../app/format';

export function RoutineEditor({ routine, onClose }: { routine?: Routine; onClose: () => void }) {
  const { services, exercises, unit, env } = useOwner();
  const [name, setName] = useState(routine?.name ?? '');
  const [entries, setEntries] = useState<RoutineEntry[]>(routine?.entries ?? []);
  const [picking, setPicking] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const exName = (id: string) => exercises.find((e) => e.id === id);

  const patch = (i: number, fn: (e: RoutineEntry) => RoutineEntry) => setEntries((xs) => xs.map((x, k) => (k === i ? fn(x) : x)));
  const move = (i: number, d: -1 | 1) => setEntries((xs) => { const j = i + d; if (j < 0 || j >= xs.length) return xs; const c = [...xs]; [c[i], c[j]] = [c[j]!, c[i]!]; return c; });

  async function save() {
    if (busy) return;
    setBusy(true); setErr(null);
    try {
      const input = { name, entries };
      if (routine) await services.routines.update(routine.id, routine.revision, input); else await services.routines.create(input);
      onClose();
    } catch (e) { setErr(userMessage(e)); setBusy(false); }
  }

  return (
    <Sheet title={routine ? 'Edit routine' : 'New routine'} onClose={onClose}>
      <Field label="Routine name">{(id) => <input id={id} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />}</Field>
      {entries.length === 0 && <p className="muted">Add the exercises you want in this routine.</p>}
      {entries.map((entry, i) => {
        const ex = exName(entry.exerciseId);
        const weighted = ex?.loggingType !== 'repsOnly';
        return (
          <div className="card" key={entry.id}>
            <div className="row spread">
              <h3 style={{ margin: 0 }}>{ex?.name ?? 'Unknown exercise'}{ex?.archivedFlag ? ' (archived)' : ''}</h3>
              <div className="row">
                <button aria-label={`Move ${ex?.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button aria-label={`Move ${ex?.name} down`} disabled={i === entries.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button className="danger" aria-label={`Remove ${ex?.name}`} onClick={() => setEntries((xs) => xs.filter((_, k) => k !== i))}>✕</button>
              </div>
            </div>
            {entry.plannedSets.map((s, k) => (
              <div className="row" key={k} style={{ marginTop: 8 }}>
                <span style={{ width: 52 }}>Set {k + 1}</span>
                {weighted && (
                  <input aria-label={`${ex?.name} set ${k + 1} weight (${unit}, optional)`} placeholder={unit} inputMode="decimal"
                    defaultValue={s.load ? formatNumber(loadIn(s.load, unit), 1) : ''}
                    onChange={(e) => { const v = parseNumber(e.target.value); patch(i, (en) => ({ ...en, plannedSets: en.plannedSets.map((p, q) => (q === k ? (v === null || v < 0 ? { reps: p.reps } : { ...p, load: makeLoad(v, unit) }) : p)) })); }} />
                )}
                <input aria-label={`${ex?.name} set ${k + 1} target reps`} placeholder="reps" inputMode="numeric" defaultValue={s.reps}
                  onChange={(e) => { const v = parseNumber(e.target.value); patch(i, (en) => ({ ...en, plannedSets: en.plannedSets.map((p, q) => (q === k ? { ...p, reps: v ?? 0 } : p)) })); }} />
                <button aria-label={`Remove set ${k + 1}`} onClick={() => patch(i, (en) => ({ ...en, plannedSets: en.plannedSets.filter((_, q) => q !== k) }))}>−</button>
              </div>
            ))}
            <button className="link" onClick={() => patch(i, (en) => ({ ...en, plannedSets: [...en.plannedSets, { ...(en.plannedSets.at(-1) ?? { reps: 8 }) }] }))}>+ Add set</button>
          </div>
        );
      })}
      <button style={{ width: '100%', marginBottom: 12 }} onClick={() => setPicking(true)}>+ Add exercise</button>
      {err && <div className="banner err" role="alert">{err}</div>}
      <div className="row">
        {routine && <button className="danger" onClick={() => setConfirmArchive(true)}>Archive</button>}
        {routine && <button onClick={async () => { const c = await services.routines.duplicate(routine.id); void c; onClose(); }}>Duplicate</button>}
        <button className="grow primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save routine'}</button>
      </div>
      {picking && (
        <ExercisePicker onClose={() => setPicking(false)} onPick={(e) => {
          setEntries((xs) => [...xs, { id: env.uuid(), exerciseId: e.id, plannedSets: [{ reps: 8 }, { reps: 8 }, { reps: 8 }] }]);
          setPicking(false);
        }} />
      )}
      {confirmArchive && routine && (
        <Confirm title={`Archive “${routine.name}”?`} body="It will be hidden from new workouts. Past workouts are not changed." confirmLabel="Archive"
          onCancel={() => setConfirmArchive(false)} onConfirm={async () => { await services.routines.setArchived(routine.id, routine.revision, true); onClose(); }} />
      )}
    </Sheet>
  );
}
