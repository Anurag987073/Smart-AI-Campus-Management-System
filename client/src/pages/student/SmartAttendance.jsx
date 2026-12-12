import { useMemo, useState } from 'react';
import { Info, TrendingDown, TrendingUp } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { Card, PageHeader, Async, AttendanceBadge, ProgressBar, Field, Input, Select, EmptyState } from '../../components/ui/index.js';
import { SmartTable } from '../../components/attendance/AttendanceParts.jsx';
import { SimpleBar } from '../../components/charts/Charts.jsx';

const barColor = (s) => ({ safe: '#16A34A', good: '#2563EB', warning: '#EA7A12', critical: '#DC2626' }[s] || '#CBD5E1');

function SubjectCard({ s, required }) {
  const hasData = s.conducted > 0;
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="truncate font-semibold">{s.subject.name}</p><p className="text-xs text-ink-muted">{s.subject.code}{s.subject.faculty ? ` · ${s.subject.faculty}` : ''}</p></div>
        <AttendanceBadge status={s.status} />
      </div>
      <div className="mt-4 flex items-end justify-between"><p className="text-3xl font-semibold tracking-tight">{hasData ? `${s.percentage}%` : '-'}</p><p className="text-xs text-ink-muted">{s.attended} / {s.conducted} attended · {s.absent} absent</p></div>
      <div className="mt-2"><ProgressBar value={s.percentage} status={s.status} threshold={required} /></div>

      {hasData && (s.meetsRequirement ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-ok-soft p-3">
          <TrendingUp size={20} className="shrink-0 text-ok" />
          <p className="text-sm text-ink-soft">You can miss <b className="text-ok">{s.maxBunks}</b> more lecture{s.maxBunks === 1 ? '' : 's'} and stay at or above {required}%.</p>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-danger-soft p-3">
          <TrendingDown size={20} className="shrink-0 text-danger" />
          <p className="text-sm text-ink-soft">Attend the next <b className="text-danger">{s.requiredLectures}</b> lecture{s.requiredLectures === 1 ? '' : 's'} in a row to reach {required}%.</p>
        </div>
      ))}

      {s.remainingScheduled !== null && hasData && (
        <div className={`mt-3 flex gap-2 text-xs ${s.canReachRequired ? 'text-ink-soft' : 'font-medium text-danger'}`}>
          <Info size={14} className="mt-0.5 shrink-0" /><p><span className="font-medium">{s.remainingScheduled} lectures remaining this semester.</span> {s.planningMessage}</p>
        </div>
      )}
    </div>
  );
}

// What-if: project the percentage using the REAL attended/conducted numbers from the database
function Simulator({ subjects, required }) {
  const [id, setId] = useState('');
  const [attend, setAttend] = useState(0);
  const [miss, setMiss] = useState(0);
  const s = subjects.find((x) => x.subject._id === id);
  const result = useMemo(() => {
    if (!s) return null;
    const a = Math.max(0, Number(attend) || 0);
    const m = Math.max(0, Number(miss) || 0);
    const conducted = s.conducted + a + m;
    const pct = conducted ? Math.round(((s.attended + a) * 10000) / conducted) / 100 : 0;
    return { pct, ok: (s.attended + a) * 100 >= required * conducted, over: s.remainingScheduled !== null && a + m > s.remainingScheduled };
  }, [s, attend, miss, required]);

  return (
    <Card title="What-if planner">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Subject"><Select value={id} onChange={(e) => setId(e.target.value)} placeholder="Choose subject" options={subjects.map((x) => ({ value: x.subject._id, label: x.subject.name }))} /></Field>
        <Field label="Lectures I will attend"><Input type="number" min="0" max="500" value={attend} onChange={(e) => setAttend(e.target.value)} /></Field>
        <Field label="Lectures I will miss"><Input type="number" min="0" max="500" value={miss} onChange={(e) => setMiss(e.target.value)} /></Field>
      </div>
      {result ? (
        <div className={`mt-4 rounded-xl p-4 text-sm ${result.ok ? 'bg-ok-soft' : 'bg-danger-soft'}`}>
          Your attendance would be <b className={result.ok ? 'text-ok' : 'text-danger'}>{result.pct}%</b> ({result.ok ? `above ${required}%` : `below ${required}%`}), up from {s.percentage}%.
          {result.over && <p className="mt-1 text-xs text-ink-soft">Note: that is more than the {s.remainingScheduled} lectures left in the semester.</p>}
        </div>
      ) : <p className="mt-4 text-sm text-ink-muted">Pick a subject to see how skipping or attending upcoming lectures changes your percentage.</p>}
    </Card>
  );
}

export default function SmartAttendance() {
  const state = useFetch('/student/attendance/analysis');
  return (
    <div>
      <PageHeader title="Smart Attendance" subtitle="How many lectures you can miss, or must attend, to stay above the requirement" />
      <Async state={state}>
        {(d) => {
          const req = d.config.required;
          if (!d.subjects.length) return <Card><EmptyState title="No subjects enrolled yet" hint="Ask your administrator to enrol you in your semester subjects." /></Card>;
          return (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-3">
                <Card title="Overall" className="lg:col-span-1">
                  <div className="flex items-end justify-between"><p className="text-4xl font-semibold tracking-tight">{d.overall.conducted ? `${d.overall.percentage}%` : '-'}</p><AttendanceBadge status={d.overall.status} /></div>
                  <div className="mt-3"><ProgressBar value={d.overall.percentage} status={d.overall.status} threshold={req} /></div>
                  <ul className="mt-5 space-y-1.5 text-xs text-ink-soft">
                    <li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-ok" />Safe: {d.config.safe}% and above</li>
                    <li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-brand" />Good: {req}% to {d.config.safe}%</li>
                    <li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-warn" />Warning: below {req}%</li>
                    <li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-danger" />Critical: below {d.config.critical}%</li>
                  </ul>
                </Card>
                <Card title="Attendance by subject" className="lg:col-span-2">
                  <SimpleBar data={d.subjects.map((s) => ({ name: s.subject.code, value: s.percentage, status: s.status }))} domain={[0, 100]} referenceLine={req} colorFn={(x) => barColor(x.status)} />
                </Card>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{d.subjects.map((s) => <SubjectCard key={s.subject._id} s={s} required={req} />)}</div>
              <Simulator subjects={d.subjects} required={req} />
              <Card title="Summary" pad={false}><div className="px-1 py-2"><SmartTable subjects={d.subjects} /></div></Card>
            </div>
          );
        }}
      </Async>
    </div>
  );
}
