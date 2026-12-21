import { useRef, useState } from 'react';
import type { WeightUnit } from '../../domain/models/types';
import { Field, Segmented } from '../../components/ui';
import { backupService, createProfile, type BackupEnvelope, type Env, type RestorePreview } from '../../services';
import { userMessage } from '../../domain/errors';

export function Onboarding({ env, onDone }: { env: Env; onDone: () => void }) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<WeightUnit>('lb');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [restore, setRestore] = useState<{ env: BackupEnvelope; preview: RestorePreview } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  async function create() {
    if (busy) return;
    setBusy(true); setErr(null);
    try { await createProfile(env, name, unit); onDone(); }
    catch (e) { setErr(userMessage(e)); setBusy(false); }
  }

  async function pick(f: File | undefined) {
    if (!f) return;
    setErr(null);
    try {
      const svc = backupService(env);
      const parsed = svc.parse(await f.text());
      setRestore({ env: parsed, preview: await svc.preview(parsed) });
    } catch (e) { setErr(userMessage(e)); }
    if (file.current) file.current.value = '';
  }

  async function doRestore() {
    if (!restore || busy) return;
    setBusy(true);
    try { await backupService(env).restore(restore.env); onDone(); }
    catch (e) { setErr(userMessage(e)); setBusy(false); }
  }

  return (
    <main className="shell">
      <h1>Forge</h1>
      <p className="muted">Your private training journal. Strength and recreation in one calendar.</p>
      {!restore ? (
        <div className="card">
          <h2>Create your profile</h2>
          <Field label="Display name" error={err}>
            {(id, d) => <input id={id} aria-describedby={d} value={name} maxLength={80} autoComplete="given-name" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void create(); }} />}
          </Field>
          <div className="field">
            <label id="unit-l">Weight unit</label>
            <Segmented label="Weight unit" value={unit} onChange={setUnit} options={[{ value: 'lb', label: 'lb' }, { value: 'kg', label: 'kg' }]} />
          </div>
          <div className="banner warn" role="note">
            <span>Your data stays on this device only. It is not backed up automatically — export a backup regularly from Profile.</span>
          </div>
          <button className="primary" style={{ width: '100%' }} disabled={busy} onClick={() => void create()}>{busy ? 'Creating…' : 'Create empty profile'}</button>
          <hr style={{ margin: '16px 0', border: 0, borderTop: '1px solid var(--line)' }} />
          <h3>Already use Forge?</h3>
          <p className="muted">Restore a backup file you exported earlier.</p>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void pick(e.target.files?.[0])} aria-label="Backup file" />
          <button style={{ width: '100%' }} onClick={() => file.current?.click()}>Restore from backup</button>
        </div>
      ) : (
        <div className="card">
          <h2>Restore {restore.preview.displayName}?</h2>
          <p className="muted">Exported {restore.preview.exportedAt.slice(0, 10)} · app {restore.preview.appVersion}</p>
          <ul>
            <li>{restore.preview.counts.sessions} completed sessions</li>
            <li>{restore.preview.counts.routines} routines, {restore.preview.counts.goals} goals, {restore.preview.counts.measurements} measurements</li>
            {restore.preview.hasDraft && <li>A workout in progress</li>}
          </ul>
          {err && <div className="error" role="alert">{err}</div>}
          <div className="row">
            <button className="grow" onClick={() => { setRestore(null); setErr(null); }}>Cancel</button>
            <button className="grow primary" disabled={busy} onClick={() => void doRestore()}>{busy ? 'Restoring…' : 'Restore'}</button>
          </div>
        </div>
      )}
      <p className="small">Installing on iPhone: open this page in Safari, tap Share, then Add to Home Screen.</p>
    </main>
  );
}
