import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dayMarkers, sessionsOnDate, summarizePeriod, weeklyActivityProgress } from '../../domain/analytics';
import { firstOfMonthOffset, formatDuration, monthGrid, monthRange, parseDate, weekRange } from '../../domain/dates';
import { useOwner } from '../../app/context';
import { fmtDate } from '../../app/format';
import { Segmented, Empty, ProgressBar } from '../../components/ui';
import { RecreationSheet } from '../recreation/RecreationSheet';
import { StartWorkoutSheet } from '../training/StartWorkoutSheet';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarScreen() {
  const { sessions, profile, today, selectedDate, setSelectedDate, draft, goals, activities } = useOwner();
  const nav = useNavigate();
  const [mode, setMode] = useState<'week' | 'month'>('week');
  const [logging, setLogging] = useState(false);
  const [starting, setStarting] = useState(false);

  const markers = useMemo(() => dayMarkers(sessions, profile.id), [sessions, profile.id]);
  const range = mode === 'week' ? weekRange(selectedDate) : monthRange(selectedDate);
  const sum = useMemo(() => summarizePeriod(sessions, profile.id, range), [sessions, profile.id, range.start, range.end]); // eslint-disable-line react-hooks/exhaustive-deps
  const selectedWeek = weekRange(selectedDate);
  const weeklyGoals = goals.flatMap((g) => {
    if (g.type !== 'activity' || g.metric !== 'weeklySessions') return [];
    const progress = weeklyActivityProgress(g, sessions, selectedDate, today);
    if (!progress) return [];
    return [{ goal: g, progress, name: g.activityTypeId === null ? 'All recreation' : activities.find((a) => a.id === g.activityTypeId)?.name ?? 'Activity' }];
  });
  const day = useMemo(() => sessionsOnDate(sessions, profile.id, selectedDate), [sessions, profile.id, selectedDate]);
  const grid = monthGrid(selectedDate);
  const month = parseDate(selectedDate);
  const monthStart = monthRange(selectedDate).start;
  const future = selectedDate > today;
  const title = fmtDate(selectedDate, { month: 'long', year: 'numeric' });

  const rangeLabel = mode === 'week'
    ? `${fmtDate(range.start, { month: 'short', day: 'numeric' })} – ${fmtDate(range.end, { month: 'short', day: 'numeric' })}`
    : fmtDate(range.start, { month: 'long', year: 'numeric' });

  return (
    <section aria-labelledby="cal-h">
      <div className="page-head">
        <div><h1 id="cal-h">Calendar</h1><div className="muted">{profile.displayName}'s journal</div></div>
        <button onClick={() => setSelectedDate(today)}>Today</button>
      </div>

      <div className="card">
        <div className="row spread">
          <button aria-label="Previous month" onClick={() => setSelectedDate(firstOfMonthOffset(selectedDate, -1))}>‹</button>
          <h2 style={{ margin: 0 }} aria-live="polite">{title}</h2>
          <button aria-label="Next month" onClick={() => setSelectedDate(firstOfMonthOffset(selectedDate, 1))}>›</button>
        </div>
        <table className="cal" role="grid" aria-label={`Activity calendar, ${title}`}>
          <thead><tr>{DOW.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
          <tbody>
            {grid.map((row) => (
              <tr key={row[0]}>
                {row.map((d) => {
                  const mk = markers.get(d);
                  const inMonth = d.slice(0, 7) === monthStart.slice(0, 7);
                  const n = parseDate(d).d;
                  const desc = `${fmtDate(d, { weekday: 'long', month: 'long', day: 'numeric' })}: ${mk?.strength ?? 0} strength, ${mk?.recreation ?? 0} recreation`;
                  return (
                    <td key={d}>
                      <button className={`day${inMonth ? '' : ' out'}${d === today ? ' today' : ''}`} aria-pressed={d === selectedDate} aria-label={desc} aria-current={d === today ? 'date' : undefined} onClick={() => setSelectedDate(d)}>
                        <span className="n">{n}</span>
                        <span className="marks" aria-hidden="true">
                          {mk && mk.strength > 0 && <span className="mk s">S</span>}
                          {mk && mk.recreation > 0 && <span className="mk r">R</span>}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="row small" style={{ justifyContent: 'center', gap: 16 }}>
          <span><span className="mk s">S</span> Strength</span><span><span className="mk r">R</span> Recreation</span>
        </div>
        <span hidden>{month.y}</span>
      </div>

      <div className="card">
        <div className="row spread" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>Activity summary</h2>
          <div style={{ width: 170 }}><Segmented label="Summary period" value={mode} onChange={setMode} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} /></div>
        </div>
        <div className="muted" style={{ marginBottom: 8 }}>{rangeLabel}</div>
        <div className="metrics" role="group" aria-label={`Summary for ${rangeLabel}`}>
          <div className="metric"><b>{sum.workouts}</b><span>Workouts</span></div>
          <div className="metric"><b>{sum.recreation}</b><span>Recreation</span></div>
          <div className="metric"><b>{formatDuration(sum.activeMinutes)}</b><span>Active time</span></div>
        </div>
      </div>

      {weeklyGoals.length > 0 && (
        <div className="card">
          <h2>Weekly recreation goals</h2>
          <p className="muted">{fmtDate(selectedWeek.start, { month: 'short', day: 'numeric' })} – {fmtDate(selectedWeek.end, { month: 'short', day: 'numeric' })}</p>
          {weeklyGoals.map(({ goal, progress: p, name }) => (
            <div key={goal.id} className="stack" style={{ marginTop: 12 }}>
              <div className="row spread"><b>{name}</b><span className={`tag ${p.status}`}>{p.status === 'achieved' ? 'Week met' : p.status === 'expired' ? 'Week missed' : p.status === 'scheduled' ? 'Scheduled' : 'In progress'}</span></div>
              <div className="row spread"><span>{p.current} / {p.target} sessions</span><span className="small">Weekly target</span></div>
              {p.week && (p.week.start !== selectedWeek.start || p.week.end !== selectedWeek.end) && <p className="small">Counts {fmtDate(p.week.start, { month: 'short', day: 'numeric' })} – {fmtDate(p.week.end, { month: 'short', day: 'numeric' })}</p>}
              {p.status !== 'scheduled' && <ProgressBar fraction={p.fraction} label={`${name} weekly progress`} />}
            </div>
          ))}
          <button className="link" onClick={() => nav('/progress')}>Manage goals</button>
        </div>
      )}

      <div className="card">
        <div className="row spread">
          <h2 style={{ margin: 0 }}>{fmtDate(selectedDate, { weekday: 'long', month: 'short', day: 'numeric' })}</h2>
          <span className="muted">{day.length} session{day.length === 1 ? '' : 's'}</span>
        </div>
        {day.length === 0 && <p className="muted" style={{ marginTop: 8 }}>Nothing logged on this day.</p>}
        {day.map((s) => (
          <button key={s.id} className="list-item" onClick={() => nav(`/session/${s.id}`)}>
            <span>
              <b>{s.name}</b><br />
              <span className="muted">{s.durationMinutes} min{s.type === 'strength' ? ` · ${s.workoutExercises?.length ?? 0} exercises` : ''}</span>
            </span>
            <span className={`tag ${s.type === 'strength' ? 's' : 'r'}`}>{s.type === 'strength' ? 'Strength' : 'Recreation'}</span>
          </button>
        ))}
        {future && <p className="small" role="note">Future dates can be browsed but not logged. Select today or a past date to record a session.</p>}
        <div className="row" style={{ marginTop: 10 }}>
          {draft ? (
            <button className="grow primary" onClick={() => nav('/workout')} disabled={false}>Resume workout</button>
          ) : (
            <button className="grow primary" disabled={future} onClick={() => setStarting(true)}>Start workout</button>
          )}
          <button className="grow" disabled={future} onClick={() => setLogging(true)}>+ Activity</button>
        </div>
      </div>
      {sessions.length === 0 && <Empty title="Welcome to Forge">Start a workout or log an activity to see your calendar fill in.</Empty>}

      {logging && <RecreationSheet date={selectedDate} onClose={() => setLogging(false)} />}
      {starting && <StartWorkoutSheet date={selectedDate} onClose={() => setStarting(false)} />}
    </section>
  );
}
