import { useState } from 'react';
import type { Goal, GoalBody } from '../../domain/models/types';
import { addMonths } from '../../domain/dates';
import { formatNumber, loadIn, makeLoad } from '../../domain/units';
import { useOwner } from '../../app/context';
import { Confirm, Field, Segmented, Sheet } from '../../components/ui';
import { parseNumber } from '../../app/format';
import { userMessage } from '../../domain/errors';

type T = 'strength' | 'activity' | 'bodyWeight';

export function GoalEditor({ goal, onClose }: { goal?: Goal; onClose: () => void }) {
  const { services, exercises, activities, unit, today } = useOwner();
  const [type, setType] = useState<T>(goal?.type === 'reps' ? 'strength' : goal?.type ?? 'strength');
  const available = exercises.filter((e) => e.archivedFlag === 0 || ((goal?.type === 'strength' || goal?.type === 'reps') && goal.exerciseId === e.id)).sort((a, b) => a.name.localeCompare(b.name));
  const acts = activities.filter((a) => a.archivedFlag === 0 || (goal?.type === 'activity' && goal.activityTypeId === a.id)).sort((a, b) => a.name.localeCompare(b.name));
  const [exId, setExId] = useState(goal?.type === 'strength' || goal?.type === 'reps' ? goal.exerciseId : available[0]?.id ?? '');
  const chosen = available.find((e) => e.id === exId) ?? (exId === '' ? available[0] : undefined);
  const repsOnly = type === 'strength' && chosen?.loggingType === 'repsOnly';
  const [actId, setActId] = useState<string>(goal?.type === 'activity' ? goal.activityTypeId ?? '' : '');
  const [metric, setMetric] = useState<'sessions' | 'minutes' | 'weeklySessions'>(goal?.type === 'activity' ? goal.metric : 'sessions');
  const [target, setTarget] = useState(goal ? (goal.type === 'activity' ? String(goal.targetValue) : goal.type === 'reps' ? String(goal.targetReps) : formatNumber(loadIn(goal.targetLoad, unit), 2)) : '');
  const [starts, setStarts] = useState(goal?.startsOn ?? today);
  const [ends, setEnds] = useState(goal?.endsOn ?? addMonths(today, 3));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);

  async function save() {
    if (busy) return;
    const n = parseNumber(target);
    if (n === null || n <= 0) { setErr('Enter a target above 0.'); return; }
    if ((type === 'activity' || repsOnly) && !Number.isInteger(n)) { setErr('Enter a whole-number target.'); return; }
    let body: GoalBody;
    if (type === 'strength') {
      if (!chosen) { setErr('Choose an exercise from your library.'); return; }
      body = repsOnly ? { type: 'reps', exerciseId: chosen.id, targetReps: n } : { type, exerciseId: chosen.id, targetLoad: makeLoad(n, unit) };
    } else if (type === 'activity') body = { type, activityTypeId: actId || null, targetValue: n, metric };
    else body = { type, targetLoad: makeLoad(n, unit) };
    setBusy(true); setErr(null);
    try {
      const input = { ...body, startsOn: starts, endsOn: ends };
      if (goal) await services.goals.update(goal.id, goal.revision, input); else await services.goals.create(input);
      onClose();
    } catch (e) { setErr(userMessage(e)); setBusy(false); }
  }

  return (
    <Sheet title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      {!goal && <div className="field"><Segmented label="Goal type" value={type} onChange={(v) => { setType(v); setTarget(''); }} options={[{ value: 'strength', label: 'Strength' }, { value: 'activity', label: 'Activity' }, { value: 'bodyWeight', label: 'Body weight' }]} /></div>}
      {type === 'strength' && <Field label="Exercise">{(id) => <select id={id} value={chosen?.id ?? ''} onChange={(e) => { const next = available.find((x) => x.id === e.target.value); if (next?.loggingType !== chosen?.loggingType) setTarget(''); setExId(e.target.value); }}>{!chosen && <option value="">{available.length === 0 ? 'No exercises available' : 'Choose an exercise'}</option>}{available.map((e) => <option key={e.id} value={e.id}>{e.name}{e.archivedFlag ? ' (archived)' : ''}</option>)}</select>}</Field>}
      {type === 'activity' && (
        <>
          <Field label="Activity">{(id) => <select id={id} value={actId} onChange={(e) => setActId(e.target.value)}><option value="">All recreation</option>{acts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}</Field>
          <div className="field"><Segmented label="Measure" value={metric} onChange={(v) => { setMetric(v); setTarget(''); }} options={[{ value: 'sessions', label: 'Total sessions' }, { value: 'minutes', label: 'Total minutes' }, { value: 'weeklySessions', label: 'Weekly sessions' }]} /></div>
        </>
      )}
      <Field label={type === 'activity' ? (metric === 'weeklySessions' ? 'Target sessions per week' : `Target (${metric})`) : repsOnly ? 'Target reps in one set' : `Target weight (${unit})`}>{(id) => <input id={id} inputMode={type === 'activity' || repsOnly ? "numeric" : "decimal"} value={target} onChange={(e) => setTarget(e.target.value)} />}</Field>
      <Field label="Start date">{(id) => <input id={id} type="date" value={starts} onChange={(e) => setStarts(e.target.value)} />}</Field>
      <Field label="Deadline (inclusive)">{(id) => <input id={id} type="date" value={ends} onChange={(e) => setEnds(e.target.value)} />}</Field>
      {type === 'activity' && metric === 'weeklySessions' && <p className="small">Repeats Monday–Sunday until the deadline. Only sessions logged within your goal dates count; partial weeks use the same target.</p>}
      {type === 'bodyWeight' && <p className="small">Forge shows your recorded weight and the numeric difference. It does not recommend a pace or target.</p>}
      {err && <div className="banner err" role="alert">{err}</div>}
      <div className="row">
        {goal && <button className="danger" onClick={() => setDel(true)}>Delete</button>}
        <button className="grow" onClick={onClose}>Cancel</button>
        <button className="grow primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save goal'}</button>
      </div>
      {del && goal && <Confirm title="Delete this goal?" body="Your logged sessions and measurements are not affected." confirmLabel="Delete goal" onCancel={() => setDel(false)} onConfirm={async () => { await services.goals.remove(goal.id); onClose(); }} />}
    </Sheet>
  );
}
