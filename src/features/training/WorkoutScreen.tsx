import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session, WorkoutExercise } from '../../domain/models/types';
import { useOwner } from '../../app/context';
import { Confirm, Empty, Field, Sheet } from '../../components/ui';
import { SetEditor } from '../../components/SetEditor';
import { ExercisePicker } from './ExercisePicker';
import { fmtClock, fmtDate, parseNumber } from '../../app/format';
import { completedOnly } from '../../domain/validation';
import { userMessage } from '../../domain/errors';
import type { DraftPatch } from '../../services/workouts';

const DEBOUNCE_MS = 300;

function useNow(ms = 1000) {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setT(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return t;
}

export function WorkoutScreen() {
  const { draft } = useOwner();
  if (!draft) return <Empty title="No workout in progress">Start one from the Calendar or Train tab.</Empty>;
  return <ActiveWorkout key={draft.id} initial={draft} />;
}

function ActiveWorkout({ initial }: { initial: Session }) {
  const { services, unit, prefs, env, setSelectedDate } = useOwner();
  const nav = useNavigate();
  const [local, setLocal] = useState<Session>(initial);
  const [status, setStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const rev = useRef(initial.revision);
  const pending = useRef<DraftPatch | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const now = useNow();
  const nowIso = useCallback(() => env.now().toISOString(), [env]);

  /** Serialised, revision-checked commit of the latest pending changes. Never overlaps itself. */
  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    chain.current = chain.current.then(async () => {
      const patch = pending.current;
      if (!patch) return;
      pending.current = null;
      setStatus('saving');
      try {
        const saved = await services.workouts.saveDraft(initial.id, rev.current, patch);
        rev.current = saved.revision;
        setStatus(pending.current ? 'saving' : 'saved'); setSaveErr(null);
      } catch (e) {
        pending.current = { ...patch, ...(pending.current ?? {}) }; // keep user input for retry
        setStatus('error'); setSaveErr(userMessage(e));
      }
    });
    return chain.current;
  }, [services, initial.id]);

  const change = useCallback((fn: (s: Session) => Session, immediate = false) => {
    setLocal((prev) => {
      const n = fn(prev);
      pending.current = { name: n.name, notes: n.notes, workoutExercises: n.workoutExercises, restEndsAt: n.restEndsAt ?? null };
      return n;
    });
    setStatus('saving');
    clearTimeout(timer.current);
    if (immediate) void flush(); else timer.current = setTimeout(() => void flush(), DEBOUNCE_MS);
  }, [flush]);

  // Best-effort flush when the app is backgrounded (never a guarantee).
  useEffect(() => {
    const h = () => { if (document.visibilityState === 'hidden') void flush(); };
    document.addEventListener('visibilitychange', h);
    window.addEventListener('pagehide', h);
    return () => { document.removeEventListener('visibilitychange', h); window.removeEventListener('pagehide', h); };
  }, [flush]);

  const exercises = useMemo(() => local.workoutExercises ?? [], [local.workoutExercises]);
  const done = useMemo(() => completedOnly(exercises).reduce((n, e) => n + e.sets.length, 0), [exercises]);
  const elapsed = (now - new Date(local.startedAt ?? local.createdAt).getTime()) / 1000;
  const restLeft = local.restEndsAt ? (new Date(local.restEndsAt).getTime() - now) / 1000 : null;
  const resting = restLeft !== null && restLeft > 0;

  function onSets(next: WorkoutExercise[], ev?: 'completed') {
    change((s) => {
      const out = { ...s, workoutExercises: next };
      if (ev === 'completed' && prefs.autoRest && prefs.restSeconds > 0) out.restEndsAt = new Date(env.now().getTime() + prefs.restSeconds * 1000).toISOString();
      return out;
    }, ev === 'completed');
  }

  async function addExercise(exerciseId: string) {
    setPicking(false);
    await flush();
    try {
      const saved = await services.workouts.addExerciseToDraft(initial.id, rev.current, exerciseId);
      rev.current = saved.revision;
      setLocal((l) => ({ ...l, workoutExercises: saved.workoutExercises, previousSnapshot: saved.previousSnapshot }));
    } catch (e) { setSaveErr(userMessage(e)); setStatus('error'); }
  }

  async function exitLater() { await flush(); if (pending.current) return; nav('/train'); }

  return (
    <section aria-labelledby="w-h">
      <div className="page-head">
        <button onClick={() => void exitLater()}>Save & exit</button>
        <button className="primary" onClick={async () => { await flush(); setFinishing(true); }}>Finish</button>
      </div>
      <h1 id="w-h">{local.name}</h1>
      <div className="card">
        <div className="row spread">
          <div><div className="small">Elapsed</div><b style={{ fontSize: 24 }} aria-label={`Elapsed ${fmtClock(elapsed)}`}>{fmtClock(elapsed)}</b></div>
          <div style={{ textAlign: 'right' }}>
            <div className="small">Rest</div>
            <b style={{ fontSize: 24 }}>{resting ? fmtClock(restLeft) : '—'}</b>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button onClick={() => change((s) => ({ ...s, restEndsAt: new Date(env.now().getTime() + Math.max(1, prefs.restSeconds || 90) * 1000).toISOString() }), true)}>Start</button>
              <button disabled={!local.restEndsAt} onClick={() => change((s) => { const n = { ...s }; delete n.restEndsAt; return n; }, true)}>Stop</button>
            </div>
          </div>
        </div>
        <div className="row spread small" style={{ marginTop: 6 }}>
          <span>{done} completed set{done === 1 ? '' : 's'}</span>
          <span role="status" aria-live="polite">{status === 'saved' ? 'Saved' : status === 'saving' ? 'Saving…' : 'Not saved'}</span>
        </div>
        {resting && <div role="timer" className="sr-only skip">Rest {fmtClock(restLeft)}</div>}
      </div>
      {status === 'error' && (
        <div className="banner err" role="alert"><span>{saveErr ?? 'Could not save.'} Your entries are still on screen.</span><button onClick={() => void flush()}>Retry</button></div>
      )}
      {exercises.length === 0 && <Empty title="No exercises yet">Add an exercise to start logging sets.</Empty>}
      <SetEditor structural exercises={exercises} unit={unit} previous={local.previousSnapshot} onChange={onSets} onAddExercise={() => setPicking(true)} nowIso={nowIso} />
      <div className="card" style={{ marginTop: 12 }}>
        <Field label="Workout notes">{(id) => <textarea id={id} value={local.notes} maxLength={4000} onChange={(e) => change((s) => ({ ...s, notes: e.target.value }))} />}</Field>
      </div>
      <button className="danger" style={{ width: '100%' }} onClick={() => setDiscarding(true)}>Discard workout</button>

      {picking && <ExercisePicker onClose={() => setPicking(false)} onPick={(e) => void addExercise(e.id)} />}
      {discarding && (
        <Confirm title="Discard this workout?" body="Everything you entered in this workout will be deleted. No history or XP is recorded." confirmLabel="Discard"
          onCancel={() => setDiscarding(false)}
          onConfirm={async () => { clearTimeout(timer.current); pending.current = null; try { await services.workouts.discard(initial.id); nav('/train'); } catch (e) { setSaveErr(userMessage(e)); setDiscarding(false); } }} />
      )}
      {finishing && (
        <FinishSheet draft={local} done={done} total={exercises.reduce((n, e) => n + e.sets.length, 0)} elapsedMinutes={Math.max(1, Math.round(elapsed / 60))}
          onClose={() => setFinishing(false)}
          onFinish={async (meta) => { const s = await services.workouts.finish(initial.id, rev.current, meta); setSelectedDate(s.date); nav('/'); }} />
      )}
    </section>
  );
}

function FinishSheet({ draft, done, total, elapsedMinutes, onClose, onFinish }: {
  draft: Session; done: number; total: number; elapsedMinutes: number; onClose: () => void;
  onFinish: (m: { name: string; date: string; durationMinutes: number; notes: string }) => Promise<void>;
}) {
  const { today } = useOwner();
  const [name, setName] = useState(draft.name);
  const [date, setDate] = useState(draft.date);
  const [mins, setMins] = useState(String(Math.min(1440, elapsedMinutes)));
  const [notes, setNotes] = useState(draft.notes);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (busy) return; // prevents a double-tap from submitting twice
    const m = parseNumber(mins);
    if (m === null || !Number.isInteger(m)) { setErr('Enter duration as whole minutes.'); return; }
    setBusy(true); setErr(null);
    try { await onFinish({ name, date, durationMinutes: m, notes }); }
    catch (e) { setErr(userMessage(e)); setBusy(false); }
  }
  return (
    <Sheet title="Finish workout" onClose={onClose}>
      <p><b>{done}</b> completed set{done === 1 ? '' : 's'} will be saved.{total > done && <> {total - done} unchecked set{total - done === 1 ? ' is' : 's are'} excluded.</>}</p>
      <Field label="Title">{(id) => <input id={id} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field label="Date" hint={date !== today ? fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' }) : undefined}>{(id) => <input id={id} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
      <Field label="Duration (minutes)">{(id) => <input id={id} inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value)} />}</Field>
      <Field label="Notes">{(id) => <textarea id={id} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />}</Field>
      {err && <div className="banner err" role="alert">{err}</div>}
      <div className="row"><button className="grow" onClick={onClose}>Continue workout</button><button className="grow primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save workout'}</button></div>
    </Sheet>
  );
}
