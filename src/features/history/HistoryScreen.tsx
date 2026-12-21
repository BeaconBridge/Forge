import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { eligibleSessions } from '../../domain/analytics';
import { useOwner } from '../../app/context';
import { fmtDate } from '../../app/format';
import { Empty, Segmented } from '../../components/ui';

export function HistoryScreen() {
  const { sessions, profile } = useOwner();
  const nav = useNavigate();
  const [filter, setFilter] = useState<'all' | 'strength' | 'recreation'>('all');
  const list = useMemo(() => eligibleSessions(sessions, profile.id).filter((s) => filter === 'all' || s.type === filter).reverse(), [sessions, profile.id, filter]);
  const groups = useMemo(() => {
    const m = new Map<string, typeof list>();
    for (const s of list) m.set(s.date, [...(m.get(s.date) ?? []), s]);
    return [...m.entries()];
  }, [list]);

  return (
    <section aria-labelledby="hist-h">
      <div className="page-head"><h1 id="hist-h">History</h1></div>
      <Segmented label="Filter history" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'strength', label: 'Strength' }, { value: 'recreation', label: 'Recreation' }]} />
      <div style={{ height: 12 }} />
      {groups.length === 0 && <Empty title="No sessions yet">{filter === 'all' ? 'Completed workouts and activities will appear here.' : `No ${filter} sessions logged yet.`}</Empty>}
      {groups.map(([date, items]) => (
        <div className="card" key={date}>
          <h3>{fmtDate(date, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</h3>
          {items.map((s) => (
            <button className="list-item" key={s.id} onClick={() => nav(`/session/${s.id}`)}>
              <span><b>{s.name}</b><br /><span className="muted">{s.durationMinutes} min{s.type === 'strength' ? ` · ${(s.workoutExercises ?? []).reduce((n, e) => n + e.sets.length, 0)} sets` : s.recreation?.intensity ? ` · ${s.recreation.intensity}` : ''}</span></span>
              <span className={`tag ${s.type === 'strength' ? 's' : 'r'}`}>{s.type === 'strength' ? 'Strength' : 'Recreation'}</span>
            </button>
          ))}
        </div>
      ))}
    </section>
  );
}
