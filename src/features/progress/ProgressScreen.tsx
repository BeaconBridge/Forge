import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Goal } from '../../domain/models/types';
import { exerciseTimeline, exercisesWithHistory, goalProgress, personalRecords, summarizePeriod, summarizeTimeline, workingSetsByMuscle, type Metric } from '../../domain/analytics';
import { formatDuration, rangeStartFor } from '../../domain/dates';
import { formatNumber, formatVolume, fromKg } from '../../domain/units';
import { useOwner } from '../../app/context';
import { fmtDate } from '../../app/format';
import { Empty, ProgressBar, Segmented } from '../../components/ui';
import { GoalEditor } from './GoalEditor';

type Range = '1M' | '3M' | '6M' | '1Y' | 'All';
const METRIC_LABEL: Record<Metric, string> = { heaviest: 'Heaviest set', volume: 'Volume', e1rm: 'Est. 1RM', reps: 'Total reps', sets: 'Working sets' };

export function ProgressScreen() {
  const { goals, sessions, measurements, profile, today, unit, exercises, activities } = useOwner();
  const [editing, setEditing] = useState<Goal | 'new' | null>(null);
  const [exId, setExId] = useState('');
  const [metric, setMetric] = useState<Metric>('heaviest');
  const [range, setRange] = useState<Range>('3M');

  const withHistory = useMemo(() => [...exercisesWithHistory(sessions, profile.id).entries()].sort((a, b) => a[1].localeCompare(b[1])), [sessions, profile.id]);
  const selected = exId && withHistory.some(([id]) => id === exId) ? exId : withHistory[0]?.[0] ?? '';
  const start = rangeStartFor(range, today);
  const tl = useMemo(() => (selected ? exerciseTimeline(sessions, profile.id, selected, start ? { start, end: today } : null) : []), [sessions, profile.id, selected, start, today]);
  const repsOnly = tl.length > 0 && tl.every((p) => p.heaviestKg === null);
  const metrics: Metric[] = repsOnly ? ['reps', 'sets'] : ['heaviest', 'volume', 'e1rm', 'sets'];
  const m: Metric = metrics.includes(metric) ? metric : metrics[0]!;
  const sum = summarizeTimeline(tl, m);
  const isLoad = m === 'heaviest' || m === 'e1rm';
  const conv = (v: number) => (m === 'heaviest' || m === 'e1rm' || m === 'volume' ? fromKg(v, unit) : v);
  const unitLabel = isLoad ? unit : m === 'volume' ? `${unit}·reps` : m === 'reps' ? 'reps' : 'sets';
  const data = sum.points.map((p) => ({ label: fmtDate(p.stats.date, { month: 'short', day: 'numeric' }), value: Math.round(conv(p.value) * 10) / 10, name: p.stats.sessionName }));
  const pr = selected ? personalRecords(sessions, profile.id, selected) : null;
  const totals = useMemo(() => summarizePeriod(sessions, profile.id, { start: '1900-01-01', end: '9999-12-31' }), [sessions, profile.id]);
  const muscles = useMemo(() => workingSetsByMuscle(sessions, profile.id, start ? { start, end: today } : null), [sessions, profile.id, start, today]);

  const nameOf = (g: Goal): string => {
    if (g.type === 'strength' || g.type === 'reps') return exercises.find((e) => e.id === g.exerciseId)?.name ?? 'Exercise';
    if (g.type === 'activity') return g.activityTypeId ? activities.find((a) => a.id === g.activityTypeId)?.name ?? 'Activity' : 'All recreation';
    return 'Body weight';
  };

  const summaryText = sum.samples === 0
    ? 'No qualifying data in this range.'
    : `${sum.samples} session${sum.samples === 1 ? '' : 's'}. Latest ${formatNumber(conv(sum.latest!), 1)} ${unitLabel}${sum.change !== null ? `, change ${sum.change >= 0 ? '+' : '−'}${formatNumber(Math.abs(conv(sum.change)), 1)} ${unitLabel}` : ''}.`;

  return (
    <section aria-labelledby="prog-h">
      <div className="page-head"><h1 id="prog-h">Progress</h1><button className="primary" onClick={() => setEditing('new')}>+ Goal</button></div>

      <h2>Goals</h2>
      {goals.length === 0 && <Empty title="No goals yet">Set a strength, activity or body-weight goal with a deadline.</Empty>}
      {goals.map((g) => {
        const p = goalProgress(g, sessions, measurements, today);
        let line: string;
        if (g.type === 'strength') line = p.current === null ? 'No qualifying sets' : `${formatNumber(fromKg(p.current, unit), 1)} / ${formatNumber(fromKg(p.target, unit), 1)} ${unit}`;
        else if (g.type === 'reps') line = p.current === null ? 'No qualifying sets' : `${p.current} / ${p.target} reps in one set`;
        else if (g.type === 'activity') line = g.metric === 'minutes' ? `${p.current} / ${g.targetValue} min` : `${p.current} / ${g.targetValue} sessions${g.metric === 'weeklySessions' ? ' per week' : ''}`;
        else line = p.current === null ? 'No measurement logged in this goal window.' : `Latest ${formatNumber(fromKg(p.current, unit), 1)} ${unit} · target ${formatNumber(fromKg(p.target, unit), 1)} ${unit} · ${p.differenceKg! >= 0 ? '+' : '−'}${formatNumber(Math.abs(fromKg(p.differenceKg!, unit)), 1)} ${unit}`;
        const status = p.week ? (p.status === 'achieved' ? 'Week met' : p.status === 'expired' ? 'Week missed' : p.status === 'scheduled' ? 'Scheduled' : 'In progress') : (p.status === 'active' ? 'Active' : p.status === 'achieved' ? 'Achieved' : p.status === 'expired' ? 'Expired' : 'Scheduled');
        return (
          <div className="card" key={g.id}>
            <div className="row spread"><h3 style={{ margin: 0 }}>{nameOf(g)}</h3><span className={`tag ${p.status}`}>{status}</span></div>
            <p style={{ margin: '6px 0' }}>{p.status === 'scheduled' ? `Starts ${fmtDate(g.startsOn, { month: 'short', day: 'numeric', year: 'numeric' })}` : line}</p>
            {p.week && <p className="small">{today > g.endsOn ? 'Final week' : 'Weekly target'}: {fmtDate(p.week.start, { month: 'short', day: 'numeric' })} – {fmtDate(p.week.end, { month: 'short', day: 'numeric' })}</p>}
            {p.status !== 'scheduled' && <ProgressBar fraction={p.fraction} label={`${nameOf(g)} progress`} />}
            <div className="row spread" style={{ marginTop: 6 }}>
              <span className="small">{fmtDate(g.startsOn, { month: 'short', day: 'numeric' })} – {fmtDate(g.endsOn, { month: 'short', day: 'numeric', year: 'numeric' })}{p.achievedOn ? ` · reached ${fmtDate(p.achievedOn, { month: 'short', day: 'numeric' })}` : ''}</span>
              <button onClick={() => setEditing(g)} aria-label={`Edit goal ${nameOf(g)}`}>Edit</button>
            </div>
          </div>
        );
      })}

      <h2 style={{ marginTop: 20 }}>Exercise performance</h2>
      {withHistory.length === 0 ? <Empty title="No strength history yet">Finish a workout to see trends and records.</Empty> : (
        <div className="card">
          <div className="row wrap">
            <div className="grow"><label htmlFor="ex-sel">Exercise</label>
              <select id="ex-sel" value={selected} onChange={(e) => setExId(e.target.value)}>{withHistory.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></div>
            <div className="grow"><label htmlFor="met-sel">Metric</label>
              <select id="met-sel" value={m} onChange={(e) => setMetric(e.target.value as Metric)}>{metrics.map((x) => <option key={x} value={x}>{METRIC_LABEL[x]}</option>)}</select></div>
          </div>
          <div style={{ marginTop: 10 }}><Segmented label="Date range" value={range} onChange={setRange} options={(['1M', '3M', '6M', '1Y', 'All'] as Range[]).map((r) => ({ value: r, label: r }))} /></div>
          <div className="row spread" style={{ margin: '10px 0' }}>
            <b style={{ fontSize: 22 }}>{sum.latest === null ? '—' : `${formatNumber(conv(sum.latest), 1)} ${unitLabel}`}</b>
            <span className="muted">{sum.change === null ? '' : `${sum.change >= 0 ? '+' : '−'}${formatNumber(Math.abs(conv(sum.change)), 1)} ${unitLabel}`}</span>
          </div>
          {data.length === 0 ? <p className="muted">No qualifying sets in this range for this metric.</p> : (
            <>
              <div role="img" aria-label={`${METRIC_LABEL[m]} trend. ${summaryText}`} style={{ width: '100%', height: 200 }}>
                <ResponsiveContainer>
                  <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} width={44} domain={['auto', 'auto']} />
                    <Tooltip formatter={(v) => [`${v} ${unitLabel}`, METRIC_LABEL[m]]} labelFormatter={(l, p) => `${l} · ${p?.[0]?.payload?.name ?? ''}`} />
                    <Line type="monotone" dataKey="value" stroke="#1649B7" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="small">Each point is one workout (evenly spaced, not to time scale). {metric === 'e1rm' || m === 'e1rm' ? 'Estimated 1RM is a formula estimate, not a tested max.' : ''}</p>
              <p className="small">{summaryText}</p>
            </>
          )}
        </div>
      )}

      {pr && (pr.heaviest || pr.highestSingleSetReps) && (
        <div className="card">
          <h3>Personal records</h3>
          {pr.heaviest && <div className="row spread"><span>Heaviest set</span><b>{formatNumber(fromKg(pr.heaviest.value, unit), 1)} {unit} × {pr.heaviest.reps} · {fmtDate(pr.heaviest.date, { month: 'short', day: 'numeric', year: 'numeric' })}</b></div>}
          {pr.bestE1Rm && <div className="row spread"><span>Best est. 1RM</span><b>{formatNumber(fromKg(pr.bestE1Rm.value, unit), 1)} {unit}</b></div>}
          {pr.highestVolume && <div className="row spread"><span>Best session volume</span><b>{formatVolume(pr.highestVolume.value, unit)}</b></div>}
          {pr.highestSingleSetReps && <div className="row spread"><span>Most reps in a set</span><b>{pr.highestSingleSetReps.value}</b></div>}
        </div>
      )}

      <div className="card">
        <h3>Activity totals (all time)</h3>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="grow"><span className="tag s">Strength</span><p style={{ margin: '6px 0 0' }}><b>{totals.workouts}</b> workouts<br /><b>{totals.strengthSets}</b> sets<br />{formatVolume(totals.strengthVolumeKg, unit)}</p></div>
          <div className="grow"><span className="tag r">Recreation</span><p style={{ margin: '6px 0 0' }}><b>{totals.recreation}</b> sessions<br />{formatDuration(totals.recreationBreakdown.reduce((n, r) => n + r.minutes, 0))} total</p></div>
        </div>
        {totals.recreationBreakdown.length > 0 && <p className="small">{totals.recreationBreakdown.map((r) => `${r.name}: ${r.sessions}× / ${formatDuration(r.minutes)}`).join(' · ')}</p>}
      </div>
      {Object.keys(muscles).length > 0 && (
        <div className="card">
          <h3>Working sets by primary muscle</h3>
          <p className="small">Approximation from each exercise's primary muscle group.</p>
          {Object.entries(muscles).sort((a, b) => b[1] - a[1]).map(([k, v]) => <div className="row spread" key={k}><span>{k}</span><b>{v}</b></div>)}
        </div>
      )}
      {editing && <GoalEditor goal={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </section>
  );
}
