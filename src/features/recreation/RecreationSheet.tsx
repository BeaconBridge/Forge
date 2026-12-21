import { useRef, useState } from 'react';
import type { ActivityCategory, Intensity } from '../../domain/models/types';
import { useOwner } from '../../app/context';
import { Field, Sheet } from '../../components/ui';
import { userMessage, ForgeError, toForgeError } from '../../domain/errors';
import { parseNumber } from '../../app/format';

export function RecreationSheet({ date: initialDate, onClose }: { date: string; onClose: () => void }) {
  const { services, activities, env, today } = useOwner();
  const formId = useRef(env.uuid()); // generated once per form → retries cannot create duplicates
  const active = activities.filter((a) => a.archivedFlag === 0).sort((a, b) => a.name.localeCompare(b.name));
  const [typeId, setTypeId] = useState(active[0]?.id ?? '');
  const [date, setDate] = useState(initialDate);
  const [minutes, setMinutes] = useState('');
  const [intensity, setIntensity] = useState<Intensity | ''>('');
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<ActivityCategory>('other');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function addType() {
    try {
      const a = await services.library.createActivityType({ name: newName, category: newCat });
      setTypeId(a.id); setAdding(false); setNewName(''); setErrors((e) => ({ ...e, newName: '' }));
    } catch (e) {
      const fe = toForgeError(e);
      if (fe.code === 'DuplicateName') {
        const existing = (fe.details as { existingId?: string } | undefined)?.existingId;
        if (existing && activities.some((a) => a.id === existing && a.archivedFlag === 0)) { setTypeId(existing); setAdding(false); return; }
      }
      setErrors((x) => ({ ...x, newName: fe.message }));
    }
  }

  async function save() {
    if (busy) return;
    const next: Record<string, string> = {};
    const mins = parseNumber(minutes);
    if (!typeId) next.type = 'Choose an activity.';
    if (mins === null || !Number.isInteger(mins) || mins < 1 || mins > 1440) next.minutes = 'Enter minutes between 1 and 1,440.';
    if (!date) next.date = 'Enter a date.'; else if (date > today) next.date = 'Completed activities cannot be in the future.';
    setErrors(next); setFormErr(null);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await services.history.createRecreation({ id: formId.current, date, durationMinutes: mins!, activityTypeId: typeId, intensity: intensity || null, notes });
      onClose();
    } catch (e) {
      setFormErr(userMessage(e)); setBusy(false);
      if (e instanceof ForgeError && e.code === 'Validation') setErrors({});
    }
  }

  return (
    <Sheet title="Log activity" onClose={onClose}>
      <Field label="Activity" error={errors.type}>
        {(id, d) => (
          <select id={id} aria-describedby={d} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
            {active.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        )}
      </Field>
      {!adding ? (
        <button className="link" onClick={() => setAdding(true)}>+ Add a new activity type</button>
      ) : (
        <div className="card">
          <Field label="New activity name" error={errors.newName}>{(id, d) => <input id={id} aria-describedby={d} value={newName} onChange={(e) => setNewName(e.target.value)} />}</Field>
          <Field label="Category" hint="Endurance activities also raise your Endurance attribute.">
            {(id) => <select id={id} value={newCat} onChange={(e) => setNewCat(e.target.value as ActivityCategory)}><option value="other">Other</option><option value="endurance">Endurance</option></select>}
          </Field>
          <div className="row"><button className="grow" onClick={() => setAdding(false)}>Cancel</button><button className="grow primary" onClick={() => void addType()}>Add</button></div>
        </div>
      )}
      <Field label="Date" error={errors.date}>{(id, d) => <input id={id} aria-describedby={d} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
      <Field label="Duration (minutes)" error={errors.minutes}>{(id, d) => <input id={id} aria-describedby={d} inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />}</Field>
      <Field label="Intensity (optional)">
        {(id) => <select id={id} value={intensity} onChange={(e) => setIntensity(e.target.value as Intensity | '')}><option value="">Not set</option><option value="light">Light</option><option value="moderate">Moderate</option><option value="vigorous">Vigorous</option></select>}
      </Field>
      <Field label="Notes (optional)" hint="Scores, distance, conditions — anything you like.">{(id) => <textarea id={id} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />}</Field>
      {formErr && <div className="banner err" role="alert">{formErr}</div>}
      <div className="row">
        <button className="grow" onClick={onClose}>Cancel</button>
        <button className="grow primary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </Sheet>
  );
}
