import { useEffect, useMemo, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ForgeDB } from '../data/db';
import type { Profile } from '../domain/models/types';
import { makeEnv, type Env } from '../services';
import { getActiveProfile } from '../services/profile';
import { toForgeError } from '../domain/errors';
import { OwnerProvider, useOwner } from './context';
import { Loading } from '../components/ui';
import { applyUpdate, usePwa } from '../pwa/register';
import { Onboarding } from '../features/profile/Onboarding';
import { CalendarScreen } from '../features/calendar/CalendarScreen';
import { TrainScreen } from '../features/training/TrainScreen';
import { WorkoutScreen } from '../features/training/WorkoutScreen';
import { HistoryScreen } from '../features/history/HistoryScreen';
import { SessionDetail } from '../features/history/SessionDetail';
import { ProgressScreen } from '../features/progress/ProgressScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';

type Boot = { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; env: Env; profile: Profile | null };

export function App() {
  const [boot, setBoot] = useState<Boot>({ state: 'loading' });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = new ForgeDB();
        const env = makeEnv(db);
        await db.open();
        const profile = (await getActiveProfile(env)) ?? null;
        // Best-effort only; never relied upon. Backups remain the real safety net.
        void navigator.storage?.persist?.();
        if (!cancelled) setBoot({ state: 'ready', env, profile });
      } catch (e) {
        if (!cancelled) setBoot({ state: 'error', message: toForgeError(e).message });
      }
    })();
    return () => { cancelled = true; };
  }, [nonce]);

  if (boot.state === 'loading') return <main className="shell"><Loading /></main>;
  if (boot.state === 'error') {
    return (
      <main className="shell">
        <h1>Forge</h1>
        <div className="banner err" role="alert">
          <span>{boot.message} Forge could not open its local database. Your data has not been changed.</span>
          <button onClick={() => setNonce((n) => n + 1)}>Retry</button>
        </div>
      </main>
    );
  }
  if (!boot.profile) return <Onboarding env={boot.env} onDone={() => setNonce((n) => n + 1)} />;
  return (
    <OwnerProvider env={boot.env} profile={boot.profile}>
      {(ready) => (ready ? <Shell onReset={() => setNonce((n) => n + 1)} /> : <main className="shell"><Loading /></main>)}
    </OwnerProvider>
  );
}

const icons: Record<string, string> = {
  Calendar: 'M7 2v3M17 2v3M3 8h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  Train: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  History: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',
  Progress: 'M3 20h18M5 16l4-5 4 3 6-8',
  Profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
};

function Shell({ onReset }: { onReset: () => void }) {
  const { draft } = useOwner();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const pwa = usePwa();
  const onWorkout = pathname.startsWith('/workout');
  const safeToUpdate = !draft;
  const tabs = useMemo(() => [['/', 'Calendar'], ['/train', 'Train'], ['/history', 'History'], ['/progress', 'Progress'], ['/profile', 'Profile']] as const, []);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <main className="shell" id="main">
        {pwa.needRefresh && (
          <div className="banner info" role="status">
            <span>{safeToUpdate ? 'A new version of Forge is ready.' : 'A new version is ready. Finish or save your workout first, then update.'}</span>
            <button className="primary" disabled={!safeToUpdate} onClick={() => void applyUpdate()}>Update</button>
          </div>
        )}
        {draft && !onWorkout && (
          <div className="banner warn" role="status">
            <span><b>Workout in progress:</b> {draft.name}</span>
            <button className="primary" onClick={() => nav('/workout')}>Resume</button>
          </div>
        )}
        <Routes>
          <Route path="/" element={<CalendarScreen />} />
          <Route path="/train" element={<TrainScreen />} />
          <Route path="/workout" element={<WorkoutScreen />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/session/:id" element={<SessionDetail />} />
          <Route path="/progress" element={<ProgressScreen />} />
          <Route path="/profile" element={<ProfileScreen onReset={onReset} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="tabbar" aria-label="Primary">
        {tabs.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[label]!} /></svg>
            {label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
