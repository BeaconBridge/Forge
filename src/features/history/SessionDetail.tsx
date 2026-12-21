import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Intensity, Session, WorkoutExercise } from '../../domain/models/types';
import { useOwner } from '../../app/context';
import { fmtDate, fmtLoad, parseNumber } from '../../app/format';
import { Confirm, Empty, Field } from '../../components/ui';
import { SetEditor } from '../../components/SetEditor';
import { userMessage } from '../../domain/errors';

export function SessionDetail() {
  const { id } = useParams();
  const { sessions, profile } = useOwner();
  const s = sessions.find((x) => x.id === id && x.userId === profile.id && x.status === 'completed');
  const nav = useNavigate();
  if (!s) return <div><button onClick={() => nav(-1)}>‹ Back</button><Empty title="Session not found">It may have been deleted.</Empty></div>;
  return <Detail key={`${s.id}-${s.revision}`} s={s} />;
}

function Detail({ s }: { s: Session }) {
  const { services, unit, today, env, setSelectedDate } = useOwner();
  const nav = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(s.name);
  const [date, setDate] = useState(s.date);
  const [mins, setMins] = useState(String(s.durationMinutes ?? ''));
  const [notes, setNotes] = useState(s.notes);
  const [intensity, setIntensity] = useState<Intensity | ''>(s.recreation?.intensity ?? '');
  const [ex, setEx] = useState<WorkoutExercise[]>(s.workoutExercises ?? []);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);

  async function save() {
    if (busy) return;
    const m = parseNumber(mins);
    if (m === null || !Number.isInteger(m)) { setErr('Enter duration as whole minutes.'); return; }
    setBusy(true); setErr(null);
    try {
      await services.history.edit(s.id, s.revision, {
        name, date, durationMinutes: m, notes,
        ...(s.type === 'strength' ? { workoutExercises: ex } : { intensity: intensity || null }),
      });
      setEditing(false);
    } catch (e) { setErr(userMessage(e)); }
    setBusy(false);
  }

  return (
    <section aria-labelledby="sd-h">
      <div className="page-head"><button onClick={() => nav(-1)}>‹ Back</button><span className={`tag ${s.type === 'strength' ? 's' : 'r'}`}>{s.type === 'strength' ? 'Strength' : 'Recreation'}</span></div>
      {!editing ? (
        <>
          <h1 id="sd-h">{s.name}</h1>
          <p className="muted">{fmtDate(s.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} · {s.durationMinutes} min</p>
          {s.type === 'recreation' && s.recreation && <p>{s.recreation.nameSnapshot}{s.recreation.intensity ? ` · ${s.recreation.intensity}` : ''}</p>}
          {(s.workoutExercises ?? []).map((e) => (
            <div className="card" key={e.id}>
              <h3>{e.nameSnapshot}</h3>
              <ol style={{ margin: 0, paddingLeft: 20 }}>
                {e.sets.map((x) => <li key={x.id}>{x.load ? `${fmtLoad(x.load, unit)} × ` : ''}{x.reps} reps</li>)}
              </ol>
            </div>
          ))}
          {s.notes && <div className="card"><h3>Notes</h3><p style={{ whiteSpace: 'pre-wrap' }}>{s.notes}</p></div>}
          <div className="row">
            <button className="danger" onClick={() => setDel(true)}>Delete</button>
            <button className="grow primary" onClick={() => setEditing(true)}>Edit</button>
          </div>
        </>
      ) : (
        <>
          <h1 id="sd-h">Edit session</h1>
          <Field label="Title">{(id) => <input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="Date">{(id) => <input id={id} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label="Duration (minutes)">{(id) => <input id={id} inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value)} />}</Field>
          {s.type === 'recreation' && (
            <Field label="Intensity">{(id) => <select id={id} value={intensity} onChange={(e) => setIntensity(e.target.value as Intensity | '')}><option value="">Not set</option><option value="light">Light</option><option value="moderate">Moderate</option><option value="vigorous">Vigorous</option></select>}</Field>
          )}
          {s.type === 'strength' && <SetEditor exercises={ex} unit={unit} keepCompleted onChange={setEx} nowIso={() => env.now().toISOString()} />}
          <Field label="Notes">{(id) => <textarea id={id} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />}</Field>
          {err && <div className="banner err" role="alert">{err}</div>}
          <div className="row"><button className="grow" onClick={() => setEditing(false)}>Cancel</button><button className="grow primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save changes'}</button></div>
        </>
      )}
      {del && (
        <Confirm title={`Delete “${s.name}”?`} body={`This permanently removes the ${s.type} session from ${fmtDate(s.date)}. Totals, records, goals and XP will be recalculated.`} confirmLabel="Delete" onCancel={() => setDel(false)}
          onConfirm={async () => { await services.history.remove(s.id); setSelectedDate(s.date); nav('/history', { replace: true }); }} />
      )}
    </section>
  );
}
