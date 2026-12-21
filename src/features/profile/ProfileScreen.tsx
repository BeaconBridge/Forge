import { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { Measurement, WeightUnit } from '../../domain/models/types';
import { computeProgression, summarizePeriod, ownerMeasurements } from '../../domain/analytics';
import { formatDuration } from '../../domain/dates';
import { formatNumber, loadIn, makeLoad } from '../../domain/units';
import { useOwner } from '../../app/context';
import { fmtDate, parseNumber } from '../../app/format';
import { Confirm, Field, ProgressBar, Segmented, Sheet } from '../../components/ui';
import { backupService, APP_VERSION, updatePreferences, updateProfileName, type BackupEnvelope, type RestorePreview } from '../../services';
import { userMessage } from '../../domain/errors';
import { usePwa } from '../../pwa/register';
import { LibrarySheet } from '../training/LibrarySheet';

export function ProfileScreen({ onReset }: { onReset: () => void }) {
  const { sessions, profile, prefs, unit, measurements, env, today } = useOwner();
  const pwa = usePwa();
  const prog = useMemo(() => computeProgression(sessions, profile.id), [sessions, profile.id]);
  const totals = useMemo(() => summarizePeriod(sessions, profile.id, { start: '1900-01-01', end: '9999-12-31' }), [sessions, profile.id]);
  const lastBackup = useLiveQuery(() => env.db.meta.get('lastBackupAt'), [env]);
  const [name, setName] = useState(profile.displayName);
  const [prefErr, setPrefErr] = useState<string | null>(null);
  const [rest, setRest] = useState(String(prefs.restSeconds));
  const [msg, setMsg] = useState<string | null>(null);
  const [weighing, setWeighing] = useState<Measurement | 'new' | null>(null);
  const [lib, setLib] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [restore, setRestore] = useState<{ env: BackupEnvelope; preview: RestorePreview } | null>(null);
  const [restoreErr, setRestoreErr] = useState<string | null>(null);
  const [replaceOk, setReplaceOk] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const ms = useMemo(() => ownerMeasurements(measurements, profile.id).reverse(), [measurements, profile.id]);
  const attrs = [['Strength', prog.attributes.strength], ['Endurance', prog.attributes.endurance], ['Athleticism', prog.attributes.athleticism], ['Discipline', prog.attributes.discipline]] as const;
  const c = prog.character;

  async function savePrefs(patch: { weightUnit?: WeightUnit; restSeconds?: number; autoRest?: boolean }) {
    setPrefErr(null);
    try {
      await updatePreferences(env, profile.id, prefs.revision, patch);
    } catch (e) { setPrefErr(userMessage(e)); }
  }
  async function saveName() {
    setPrefErr(null);
    try { await updateProfileName(env, profile.id, profile.revision, name); setMsg('Name saved.'); }
    catch (e) { setPrefErr(userMessage(e)); }
  }

  async function exportBackup() {
    try {
      const svc = backupService(env);
      const text = await svc.exportText(profile.id);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = svc.filename(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      await env.db.meta.put({ key: 'lastBackupAt', value: env.now().toISOString() });
      setMsg(`Backup created: ${svc.filename()}. Confirm it appears in Files and keep it private.`);
    } catch (e) { setMsg(userMessage(e)); }
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    setRestoreErr(null); setReplaceOk(false);
    try { const svc = backupService(env); const parsed = svc.parse(await f.text()); setRestore({ env: parsed, preview: await svc.preview(parsed) }); }
    catch (e) { setRestoreErr(userMessage(e)); }
    if (file.current) file.current.value = '';
  }
  async function doRestore() {
    if (!restore) return;
    try { await backupService(env).restore(restore.env); setRestore(null); onReset(); }
    catch (e) { setRestoreErr(userMessage(e)); }
  }

  const lastTxt = typeof lastBackup?.value === 'string' ? fmtDate(lastBackup.value.slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' }) : null;
  const latest = ms[0];

  return (
    <section aria-labelledby="prof-h">
      <h1 id="prof-h" className="skip">Profile</h1>
      <div className="sheet-char" role="region" aria-label="Character sheet">
        <div className="small">{prog.title}</div>
        <div className="row spread"><h2 style={{ margin: 0 }}>{profile.displayName}</h2><b style={{ fontSize: 22 }}>Level {c.level}</b></div>
        <div className="row spread small" style={{ margin: '6px 0' }}><span>{c.xp.toLocaleString('en-US')} XP</span><span>{c.intoLevel} / {c.size} · {c.toNext} to next level</span></div>
        <ProgressBar fraction={c.intoLevel / c.size} label="Progress to next level" />
        {attrs.map(([label, a]) => (
          <div className="attr" key={label}><span>{label}</span><ProgressBar fraction={a.intoLevel / a.size} label={`${label} progress`} /><span>Lv. {a.level}</span></div>
        ))}
        <p className="small" style={{ marginTop: 10 }}>XP comes only from saved sessions (80 per workout, 50 per activity). Weight, intensity and duration never change it.</p>
      </div>
      <div className="metrics" style={{ marginBottom: 12 }}>
        <div className="metric"><b>{totals.workouts}</b><span>Workouts</span></div>
        <div className="metric"><b>{totals.recreation}</b><span>Activities</span></div>
        <div className="metric"><b>{formatDuration(totals.activeMinutes)}</b><span>Active time</span></div>
      </div>
      <div className="card">
        <h3>Achievements</h3>
        {prog.achievements.map((a) => (
          <div className="list-item" key={a.id}><span><b>{a.title}</b> <span className={`tag ${a.unlocked ? 'achieved' : 'status'}`}>{a.unlocked ? 'Unlocked' : 'Locked'}</span><br /><span className="muted">{a.description} ({a.current}/{a.target})</span></span></div>
        ))}
      </div>

      <div className="card">
        <div className="row spread"><h3 style={{ margin: 0 }}>Body measurements</h3><button onClick={() => setWeighing('new')}>Log</button></div>
        {latest ? <p style={{ margin: '8px 0' }}>Latest: <b>{formatNumber(loadIn(latest.load, unit), 1)} {unit}</b> on {fmtDate(latest.date, { month: 'short', day: 'numeric', year: 'numeric' })}</p> : <p className="muted">No measurements yet. Optional.</p>}
        {ms.slice(0, 20).map((m) => <button className="list-item" key={m.id} onClick={() => setWeighing(m)}><span>{fmtDate(m.date, { month: 'short', day: 'numeric', year: 'numeric' })}</span><b>{formatNumber(loadIn(m.load, unit), 1)} {unit}</b></button>)}
      </div>

      <div className="card">
        <h3>Preferences</h3>
        <Field label="Display name" error={prefErr}>{(id, d) => <input id={id} aria-describedby={d} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />}</Field>
        <button onClick={() => void saveName()} disabled={name.trim() === profile.displayName}>Save name</button>
        <div className="field" style={{ marginTop: 12 }}><label>Weight unit</label>
          <Segmented label="Weight unit" value={unit} onChange={(v) => void savePrefs({ weightUnit: v })} options={[{ value: 'lb', label: 'lb' }, { value: 'kg', label: 'kg' }]} /></div>
        <Field label="Default rest timer (seconds, 0 disables)">{(id) => <input id={id} inputMode="numeric" value={rest} onChange={(e) => setRest(e.target.value)} onBlur={() => { const n = parseNumber(rest); if (n !== null) void savePrefs({ restSeconds: Math.round(n) }); }} />}</Field>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={prefs.autoRest} onChange={(e) => void savePrefs({ autoRest: e.target.checked })} /> Start rest timer when a set is completed</label>
        <button className="link" onClick={() => setLib(true)}>Manage exercise & activity libraries</button>
      </div>

      <div className="card">
        <h3>Data & backup</h3>
        <div className="banner warn" role="note"><span>Your records live only on this device. Clearing website data, losing your phone or changing the app's address can erase them. {lastTxt ? `Last backup: ${lastTxt}.` : 'You have not exported a backup yet.'}</span></div>
        <p className="small">Backups contain your full history and are not encrypted. Store them privately and never share them in a group chat.</p>
        <div className="row wrap">
          <button className="primary grow" onClick={() => void exportBackup()}>Export backup</button>
          <button className="grow" onClick={() => file.current?.click()}>Restore backup…</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Backup file" onChange={(e) => void pick(e.target.files?.[0])} />
        {restoreErr && <div className="error" role="alert">{restoreErr}</div>}
        {msg && <p role="status" className="ok">{msg}</p>}
        <button className="danger" style={{ width: '100%', marginTop: 12 }} onClick={() => setClearing(true)}>Clear this profile…</button>
      </div>
      <p className="small">Forge {APP_VERSION} · data schema v1 · {pwa.offlineReady ? 'Ready to work offline' : 'Offline readiness not confirmed yet'} · Today {today}</p>

      {weighing && <WeightSheet m={weighing === 'new' ? undefined : weighing} onClose={() => setWeighing(null)} />}
      {lib && <LibrarySheet onClose={() => setLib(false)} />}
      {restore && (
        <Sheet title="Replace data with this backup?" onClose={() => setRestore(null)}>
          <p><b>{restore.preview.displayName}</b> · exported {restore.preview.exportedAt.slice(0, 10)}</p>
          <ul><li>{restore.preview.counts.sessions} sessions, {restore.preview.counts.routines} routines</li><li>{restore.preview.counts.goals} goals, {restore.preview.counts.measurements} measurements</li>{restore.preview.hasDraft && <li>Includes a workout in progress</li>}</ul>
          {restore.preview.isForeignOwner && <div className="banner err" role="alert"><span>This backup belongs to a different profile. Restoring will replace <b>{profile.displayName}</b> entirely. Nothing is merged.</span></div>}
          <p>This replaces everything currently in Forge on this device. Export a backup of your current data first if you may need it.</p>
          <label style={{ display: 'flex', gap: 8 }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={replaceOk} onChange={(e) => setReplaceOk(e.target.checked)} /> I understand my current data will be replaced</label>
          <div className="row" style={{ marginTop: 12 }}><button className="grow" onClick={() => void exportBackup()}>Export current first</button><button className="grow danger solid" disabled={!replaceOk} onClick={() => void doRestore()}>Replace & restore</button></div>
        </Sheet>
      )}
      {clearing && <Confirm title="Clear this profile?" body="This permanently deletes your profile and all sessions, routines, goals and measurements from this device. It cannot be undone without a backup. Only Forge data is removed." confirmLabel="Delete everything" onCancel={() => setClearing(false)} onConfirm={async () => { await backupService(env).clearOwner(profile.id); onReset(); }} />}
    </section>
  );
}

function WeightSheet({ m, onClose }: { m?: Measurement; onClose: () => void }) {
  const { services, unit, today } = useOwner();
  const [date, setDate] = useState(m?.date ?? today);
  const [val, setVal] = useState(m ? formatNumber(loadIn(m.load, unit), 2) : '');
  const [err, setErr] = useState<string | null>(null);
  const [del, setDel] = useState(false);
  async function save() {
    const n = parseNumber(val);
    if (n === null || n <= 0) { setErr('Enter a weight above 0.'); return; }
    try {
      if (m) await services.measurements.edit(m.id, m.revision, { date, load: makeLoad(n, unit) });
      else await services.measurements.record({ date, load: makeLoad(n, unit) });
      onClose();
    } catch (e) { setErr(userMessage(e)); }
  }
  return (
    <Sheet title={m ? 'Edit measurement' : 'Log body weight'} onClose={onClose}>
      <Field label="Date">{(id) => <input id={id} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
      <Field label={`Weight (${unit})`} error={err}>{(id, d) => <input id={id} aria-describedby={d} inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} />}</Field>
      <div className="row">{m && <button className="danger" onClick={() => setDel(true)}>Delete</button>}<button className="grow primary" onClick={() => void save()}>Save</button></div>
      {del && m && <Confirm title="Delete this measurement?" body="Body-weight goals will be recalculated." confirmLabel="Delete" onCancel={() => setDel(false)} onConfirm={async () => { await services.measurements.remove(m.id); onClose(); }} />}
    </Sheet>
  );
}
