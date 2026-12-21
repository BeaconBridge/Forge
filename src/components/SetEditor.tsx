import { useState } from 'react';
import type { LoggingType, Load, WeightUnit, WorkoutExercise, WorkoutSet } from '../domain/models/types';
import { loadIn, makeLoad, formatNumber } from '../domain/units';
import { validateSetForCompletion } from '../domain/validation';
import { fmtLoad, parseNumber } from '../app/format';

export type PrevMap = Record<string, { load: Load | null; reps: number | null }[]> | undefined;

interface Props {
  exercises: WorkoutExercise[];
  unit: WeightUnit;
  previous?: PrevMap;
  onChange: (next: WorkoutExercise[], event?: 'completed') => void;
  /** Allow adding/removing/reordering exercises (active workout). */
  structural?: boolean;
  /** Editing a saved session: value edits keep a set completed (validated on save). */
  keepCompleted?: boolean;
  onAddExercise?: () => void;
  nowIso: () => string;
}

function SetRow({ ex, set, index, unit, prev, update, remove, nowIso, keep }: {
  keep?: boolean;
  ex: WorkoutExercise; set: WorkoutSet; index: number; unit: WeightUnit; prev?: { load: Load | null; reps: number | null };
  update: (s: WorkoutSet, event?: 'completed') => void; remove: () => void; nowIso: () => string;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const weighted = ex.loggingTypeSnapshot === 'weighted';
  const ctl = `${ex.nameSnapshot} set ${index + 1}`;
  const prevText = prev && prev.reps !== null ? `${prev.load ? `${formatNumber(loadIn(prev.load, unit), 1)} × ` : ''}${prev.reps}` : '—';

  function toggle() {
    if (set.completed) { setMsg(null); update({ ...set, completed: false, completedAt: undefined }); return; }
    const probs = validateSetForCompletion(set, ex.loggingTypeSnapshot as LoggingType);
    if (probs.length) { setMsg(probs.map((p) => p.message).join(' ')); return; }
    setMsg(null);
    update({ ...set, completed: true, completedAt: nowIso() }, 'completed');
  }

  return (
    <>
      <tr>
        <td>{index + 1}</td>
        <td className="prev" aria-label={`Previous: ${prevText === '—' ? 'none' : prevText}`}>{prevText}</td>
        {weighted ? (
          <td>
            <input aria-label={`${ctl} weight in ${unit}`} inputMode="decimal" defaultValue={set.load ? formatNumber(loadIn(set.load, unit), 2) : ''} placeholder={unit}
              onChange={(e) => { const v = parseNumber(e.target.value); update({ ...set, load: v === null || v < 0 ? null : makeLoad(v, unit), completed: keep ? set.completed : false }); }} />
          </td>
        ) : <td aria-hidden="true" />}
        <td>
          <input aria-label={`${ctl} reps`} inputMode="numeric" defaultValue={set.reps ?? ''} placeholder="reps"
            onChange={(e) => { const v = parseNumber(e.target.value); update({ ...set, reps: v === null ? null : Math.trunc(v), completed: keep ? set.completed : false }); }} />
        </td>
        <td>
          <button className="done-btn" aria-pressed={set.completed} aria-label={`${ctl} ${set.completed ? 'completed, tap to undo' : 'mark complete'}`} onClick={toggle}>{set.completed ? '✓' : ''}</button>
        </td>
        <td><button aria-label={`Remove ${ctl}`} onClick={remove}>−</button></td>
      </tr>
      {msg && <tr><td colSpan={6}><div className="error" role="alert">{msg}</div></td></tr>}
    </>
  );
}

export function SetEditor({ exercises, unit, previous, onChange, structural, onAddExercise, nowIso, keepCompleted }: Props) {
  const setEx = (i: number, fn: (e: WorkoutExercise) => WorkoutExercise, ev?: 'completed') =>
    onChange(exercises.map((e, k) => (k === i ? fn(e) : e)), ev);
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= exercises.length) return; const c = [...exercises]; [c[i], c[j]] = [c[j]!, c[i]!]; onChange(c); };

  return (
    <div>
      {exercises.map((ex, i) => (
        <section className="card" key={ex.id} aria-label={ex.nameSnapshot}>
          <div className="row spread">
            <h3 style={{ margin: 0 }}>{ex.nameSnapshot}</h3>
            {structural && (
              <div className="row">
                <button aria-label={`Move ${ex.nameSnapshot} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button aria-label={`Move ${ex.nameSnapshot} down`} disabled={i === exercises.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button className="danger" aria-label={`Remove ${ex.nameSnapshot}`} onClick={() => onChange(exercises.filter((_, k) => k !== i))}>✕</button>
              </div>
            )}
          </div>
          <table className="sets">
            <thead><tr><th>Set</th><th>Previous</th><th>{ex.loggingTypeSnapshot === 'weighted' ? unit.toUpperCase() : ''}</th><th>Reps</th><th>Done</th><th><span className="skip">Remove</span></th></tr></thead>
            <tbody>
              {ex.sets.map((s, k) => (
                <SetRow key={s.id} keep={keepCompleted} ex={ex} set={s} index={k} unit={unit} prev={previous?.[ex.id]?.[k]} nowIso={nowIso}
                  update={(ns, ev) => setEx(i, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === s.id ? ns : x)) }), ev)}
                  remove={() => setEx(i, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== s.id) }))} />
              ))}
            </tbody>
          </table>
          <button className="link" onClick={() => setEx(i, (e) => {
            const last = e.sets.at(-1);
            return { ...e, sets: [...e.sets, { id: crypto.randomUUID(), load: last?.load ?? null, reps: last?.reps ?? null, completed: false }] };
          })}>+ Add set</button>
        </section>
      ))}
      {structural && onAddExercise && <button style={{ width: '100%' }} onClick={onAddExercise}>+ Add exercise</button>}
    </div>
  );
}
export { fmtLoad };
