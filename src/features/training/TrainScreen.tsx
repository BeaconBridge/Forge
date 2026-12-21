import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Routine } from '../../domain/models/types';
import { useOwner } from '../../app/context';
import { Empty } from '../../components/ui';
import { userMessage } from '../../domain/errors';
import { RoutineEditor } from './RoutineEditor';
import { LibrarySheet } from './LibrarySheet';
import { StartWorkoutSheet } from './StartWorkoutSheet';
import { RecreationSheet } from '../recreation/RecreationSheet';

export function TrainScreen() {
  const { routines, draft, today, services } = useOwner();
  const nav = useNavigate();
  const [editing, setEditing] = useState<Routine | 'new' | null>(null);
  const [lib, setLib] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startErr, setStartErr] = useState<string | null>(null);
  const [rec, setRec] = useState(false);
  const active = routines.filter((r) => r.archivedFlag === 0);
  async function startRoutine(id: string) {
    setStartErr(null);
    try { await services.workouts.startDraft({ routineId: id, date: today }); nav('/workout'); }
    catch (e) { setStartErr(userMessage(e)); }
  }
  const archived = routines.filter((r) => r.archivedFlag === 1);

  return (
    <section aria-labelledby="train-h">
      <div className="page-head"><h1 id="train-h">Train</h1></div>
      {draft && (
        <div className="card">
          <h2>{draft.name} in progress</h2>
          <p className="muted">Started {new Date(draft.startedAt ?? draft.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {draft.workoutExercises?.length ?? 0} exercises</p>
          <button className="primary" style={{ width: '100%' }} onClick={() => nav('/workout')}>Resume workout</button>
        </div>
      )}
      {startErr && <div className="banner err" role="alert">{startErr}</div>}
      <div className="row" style={{ marginBottom: 12 }}>
        <button className="grow primary" disabled={!!draft} onClick={() => setStarting(true)}>Start empty workout</button>
        <button className="grow" onClick={() => setRec(true)}>Log activity</button>
      </div>
      <div className="card">
        <div className="row spread"><h2 style={{ margin: 0 }}>Routines</h2><button onClick={() => setEditing('new')}>+ New</button></div>
        {active.length === 0 && <p className="muted" style={{ marginTop: 8 }}>No routines yet. Create one to start workouts in two taps.</p>}
        {active.map((r, i) => (
          <div className="list-item" key={r.id}>
            <span><b>{r.name}</b><br /><span className="muted">{r.entries.length} exercises · {r.entries.reduce((n, e) => n + e.plannedSets.length, 0)} sets</span></span>
            <span className="row">
              <button aria-label={`Move ${r.name} up`} disabled={i === 0} onClick={() => void services.routines.move(r.id, -1)}>↑</button>
              <button aria-label={`Move ${r.name} down`} disabled={i === active.length - 1} onClick={() => void services.routines.move(r.id, 1)}>↓</button>
              <button onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`}>Edit</button>
              <button className="primary" disabled={!!draft} onClick={() => void startRoutine(r.id)} aria-label={`Start ${r.name}`}>Start</button>
            </span>
          </div>
        ))}
        {archived.length > 0 && <p className="small">{archived.length} archived routine{archived.length > 1 ? 's' : ''}</p>}
      </div>
      <button style={{ width: '100%' }} onClick={() => setLib(true)}>Manage exercise & activity libraries</button>
      {routines.length === 0 && <div style={{ height: 12 }} />}
      {routines.length === 0 && <Empty title="Tip">Routines are templates. Each workout you start is its own independent copy.</Empty>}

      {editing && <RoutineEditor routine={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
      {lib && <LibrarySheet onClose={() => setLib(false)} />}
      {rec && <RecreationSheet date={today} onClose={() => setRec(false)} />}
      {starting && <StartWorkoutSheet date={today} onClose={() => setStarting(false)} />}
    </section>
  );
}
