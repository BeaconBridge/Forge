import { useState } from 'react';
import type { ActivityCategory, ActivityType, Exercise, MuscleGroup } from '../../domain/models/types';
import { useOwner } from '../../app/context';
import { Field, Segmented, Sheet } from '../../components/ui';
import { userMessage } from '../../domain/errors';

const MUSCLES: MuscleGroup[] = ['chest', 'back', 'shoulders', 'legs', 'arms', 'core', 'other'];

/** Manage custom/starter exercises and activity types: rename, re-categorise, archive/unarchive. */
export function LibrarySheet({ onClose }: { onClose: () => void }) {
  const { exercises, activities, services } = useOwner();
  const [tab, setTab] = useState<'exercises' | 'activities'>('exercises');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [meta, setMeta] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const list = (tab === 'exercises' ? exercises : activities)
    .filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.archivedFlag - b.archivedFlag || a.name.localeCompare(b.name));

  function begin(x: Exercise | ActivityType) {
    setEdit(x.id); setName(x.name); setErr(null);
    setMeta('muscleGroup' in x ? x.muscleGroup : x.category);
  }
  async function save(x: Exercise | ActivityType) {
    try {
      if ('muscleGroup' in x) await services.library.updateExercise(x.id, x.revision, { name, muscleGroup: meta as MuscleGroup });
      else await services.library.updateActivityType(x.id, x.revision, { name, category: meta as ActivityCategory });
      setEdit(null);
    } catch (e) { setErr(userMessage(e)); }
  }
  async function toggle(x: Exercise | ActivityType) {
    try {
      if ('muscleGroup' in x) await services.library.setExerciseArchived(x.id, x.revision, x.archivedFlag === 0);
      else await services.library.setActivityArchived(x.id, x.revision, x.archivedFlag === 0);
    } catch (e) { setErr(userMessage(e)); }
  }

  return (
    <Sheet title="Libraries" onClose={onClose}>
      <Segmented label="Library" value={tab} onChange={(v) => { setTab(v); setEdit(null); }} options={[{ value: 'exercises', label: 'Exercises' }, { value: 'activities', label: 'Activities' }]} />
      <div style={{ marginTop: 12 }}><Field label="Search">{(id) => <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} />}</Field></div>
      <p className="small">Archived items are hidden from new entries but stay in your history and goals.</p>
      {err && <div className="error" role="alert">{err}</div>}
      {list.map((x) => (
        <div className="list-item" key={x.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          {edit === x.id ? (
            <>
              <Field label="Name">{(id) => <input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
              <Field label={tab === 'exercises' ? 'Muscle group' : 'Category'}>
                {(id) => (
                  <select id={id} value={meta} onChange={(e) => setMeta(e.target.value)}>
                    {tab === 'exercises' ? MUSCLES.map((m) => <option key={m}>{m}</option>) : <><option value="endurance">endurance</option><option value="other">other</option></>}
                  </select>
                )}
              </Field>
              <div className="row"><button className="grow" onClick={() => setEdit(null)}>Cancel</button><button className="grow primary" onClick={() => void save(x)}>Save</button></div>
            </>
          ) : (
            <div className="row spread">
              <span><b>{x.name}</b>{x.archivedFlag ? <span className="tag status" style={{ marginLeft: 6 }}>Archived</span> : null}<br />
                <span className="muted">{'muscleGroup' in x ? `${x.muscleGroup} · ${x.loggingType === 'repsOnly' ? 'reps only' : 'weighted'}` : x.category}</span></span>
              <span className="row"><button onClick={() => begin(x)} aria-label={`Edit ${x.name}`}>Edit</button><button onClick={() => void toggle(x)} aria-label={`${x.archivedFlag ? 'Unarchive' : 'Archive'} ${x.name}`}>{x.archivedFlag ? 'Unarchive' : 'Archive'}</button></span>
            </div>
          )}
        </div>
      ))}
    </Sheet>
  );
}
