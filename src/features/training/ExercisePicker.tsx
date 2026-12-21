import { useMemo, useState } from 'react';
import type { Exercise, LoggingType, MuscleGroup } from '../../domain/models/types';
import { useOwner } from '../../app/context';
import { normalizeName } from '../../domain/validation';
import { Field, Sheet } from '../../components/ui';
import { toForgeError } from '../../domain/errors';

const MUSCLES: MuscleGroup[] = ['chest', 'back', 'shoulders', 'legs', 'arms', 'core', 'other'];

/** Search / pick / create an exercise without leaving the parent form (LIB-07). */
export function ExercisePicker({ onPick, onClose, allowReps = true }: { onPick: (e: Exercise) => void; onClose: () => void; allowReps?: boolean }) {
  const { exercises, services } = useOwner();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [muscle, setMuscle] = useState<MuscleGroup>('chest');
  const [logging, setLogging] = useState<LoggingType>('weighted');
  const [err, setErr] = useState<string | null>(null);
  const [existing, setExisting] = useState<Exercise | null>(null);

  const matches = useMemo(() => {
    const n = normalizeName(q);
    return exercises.filter((e) => e.archivedFlag === 0 && (allowReps || e.loggingType === 'weighted') && (!n || e.normalizedName.includes(n))).sort((a, b) => a.name.localeCompare(b.name));
  }, [exercises, q, allowReps]);

  async function create() {
    if (busy) return;
    setBusy(true); setErr(null); setExisting(null);
    try { onPick(await services.library.createExercise({ name, muscleGroup: muscle, loggingType: allowReps ? logging : 'weighted' })); }
    catch (e) {
      const fe = toForgeError(e);
      setErr(fe.message);
      const id = (fe.details as { existingId?: string } | undefined)?.existingId;
      if (fe.code === 'DuplicateName' && id) setExisting(exercises.find((x) => x.id === id && x.archivedFlag === 0 && (allowReps || x.loggingType === 'weighted')) ?? null);
    } finally { setBusy(false); }
  }

  return (
    <Sheet title={creating ? "New exercise" : "Choose exercise"} onClose={onClose}>
      {!creating && <>
        <Field label="Search exercises">{(id) => <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />}</Field>
        <button className="link" onClick={() => { setName(q.trim()); setErr(null); setExisting(null); setCreating(true); }}>+ Create custom exercise{q.trim() ? ` “${q.trim()}”` : ''}</button>
        {matches.length === 0 && <p className="muted">No exercise matches “{q}”.</p>}
        <div>
        {matches.map((e) => (
          <button key={e.id} className="list-item" onClick={() => onPick(e)}>
            <span><b>{e.name}</b><br /><span className="muted">{e.muscleGroup} · {e.loggingType === 'repsOnly' ? 'reps only' : 'weighted'}</span></span>
            <span aria-hidden="true">+</span>
          </button>
        ))}
        </div>
      </>}
      {creating && (
        <div className="card">
          <Field label="Exercise name">{(id) => <input id={id} value={name} placeholder="e.g. Weighted pull-up" maxLength={100} autoComplete="off" onChange={(e) => { setName(e.target.value); setErr(null); setExisting(null); }} />}</Field>
          <Field label="Primary muscle group">{(id) => <select id={id} value={muscle} onChange={(e) => setMuscle(e.target.value as MuscleGroup)}>{MUSCLES.map((m) => <option key={m} value={m}>{m}</option>)}</select>}</Field>
          {allowReps && <Field label="Logging type" hint="Reps-only movements (like pull-ups) have no external weight.">{(id) => <select id={id} value={logging} onChange={(e) => setLogging(e.target.value as LoggingType)}><option value="weighted">Weight × reps</option><option value="repsOnly">Reps only</option></select>}</Field>}
          {err && <div className="error" role="alert">{err}</div>}
          {existing && <button className="primary" onClick={() => onPick(existing)}>Use existing “{existing.name}”</button>}
          <div className="row"><button className="grow" disabled={busy} onClick={() => setCreating(false)}>Cancel</button><button className="grow primary" disabled={busy || !name.trim()} onClick={() => void create()}>{busy ? 'Creating…' : 'Create & select'}</button></div>
        </div>
      )}
    </Sheet>
  );
}
