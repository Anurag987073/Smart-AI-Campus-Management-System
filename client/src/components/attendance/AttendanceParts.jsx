import { ProgressBar, AttendanceBadge, DataTable } from '../ui/index.js';

export function SubjectBars({ subjects, required = 75 }) {
  return (
    <ul className="space-y-4">
      {subjects.map((s) => (
        <li key={s.subject._id}>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
            <span className="truncate font-medium">{s.subject.name}</span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="tabular-nums text-ink-soft">{s.conducted ? `${s.percentage}%` : '-'}</span>
              <AttendanceBadge status={s.status} />
            </span>
          </div>
          <ProgressBar value={s.percentage} status={s.status} threshold={required} />
          <p className="mt-1 text-xs text-ink-muted">{s.attended} of {s.conducted} lectures attended</p>
        </li>
      ))}
    </ul>
  );
}

export function SmartTable({ subjects }) {
  const columns = [
    { key: 'name', label: 'Subject', render: (r) => <span className="font-medium">{r.subject.name}</span> },
    { key: 'pct', label: 'Current', render: (r) => <span className="tabular-nums">{r.conducted ? `${r.percentage}%` : '-'}</span> },
    { key: 'bunk', label: 'Can miss', render: (r) => (r.conducted && r.meetsRequirement ? <span className="font-medium text-ok">{r.maxBunks}</span> : <span className="text-ink-muted">-</span>) },
    { key: 'req', label: 'Must attend', render: (r) => (r.conducted && !r.meetsRequirement ? <span className="font-medium text-danger">{r.requiredLectures}</span> : <span className="text-ink-muted">-</span>) },
    { key: 'rem', label: 'Remaining', render: (r) => (r.remainingScheduled ?? '-') },
    { key: 'st', label: 'Status', render: (r) => <AttendanceBadge status={r.status} /> },
  ];
  return <DataTable columns={columns} rows={subjects} rowKey="subject._id" />;
}
