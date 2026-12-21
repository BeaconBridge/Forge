import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOwner } from '../../app/context';
import { Sheet } from '../../components/ui';
import { userMessage } from '../../domain/errors';
import { fmtDate } from '../../app/format';

export function StartWorkoutSheet({ date, onClose }: { date: string; onClose: () => void }) {
  const { services, routines } = useOwner();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const active = routines.filter((r) => r.archivedFlag === 0);

  async function start(routineId?: string) {
    if (busy) return;
    setBusy(true); setErr(null);
    try { await services.workouts.startDraft({ routineId, date }); nav('/workout'); }
    catch (e) { setErr(userMessage(e)); setBusy(false); }
  }

  return (
    <Sheet title="Start workout" onClose={onClose}>
      <p className="muted">Date: {fmtDate(date, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
      {err && <div className="banner err" role="alert">{err}</div>}
      <button className="primary" style={{ width: '100%', marginBottom: 12 }} disabled={busy} onClick={() => void start()}>Empty workout</button>
      <h3>Routines</h3>
      {active.length === 0 && <p className="muted">No routines yet. Create one from the Train tab.</p>}
      {active.map((r) => (
        <button key={r.id} className="list-item" disabled={busy} onClick={() => void start(r.id)}>
          <span><b>{r.name}</b><br /><span className="muted">{r.entries.length} exercises</span></span><span aria-hidden="true">Start ›</span>
        </button>
      ))}
    </Sheet>
  );
}
