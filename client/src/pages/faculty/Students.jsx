import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { Card, PageHeader, Async, DataTable, AttendanceBadge, Select, EmptyState } from '../../components/ui/index.js';

export default function FacultyStudents() {
  const state = useFetch('/faculty/students');
  const [q, setQ] = useState('');
  const [subject, setSubject] = useState('');
  const [belowOnly, setBelowOnly] = useState(false);

  const subjects = useMemo(() => {
    const m = new Map();
    (state.data || []).forEach((r) => m.set(r.subject._id, r.subject));
    return [...m.values()];
  }, [state.data]);

  const rows = useMemo(() => (state.data || [])
    .filter((r) => (!subject || r.subject._id === subject) && (!belowOnly || (r.conducted > 0 && !r.meetsRequirement)))
    .filter((r) => !q || `${r.student.name} ${r.student.rollNumber}`.toLowerCase().includes(q.toLowerCase()))
    .map((r) => ({ ...r, _id: `${r.student._id}-${r.subject._id}` })), [state.data, q, subject, belowOnly]);

  return (
    <div>
      <PageHeader title="My Students" subtitle="Students enrolled in your subjects. This view is read-only." />
      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <div className="relative min-w-[200px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or roll number" aria-label="Search students" className="input pl-9" /></div>
          <div className="w-56"><Select value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="All subjects" options={subjects.map((s) => ({ value: s._id, label: `${s.code} - ${s.name}` }))} /></div>
          <label className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={belowOnly} onChange={(e) => setBelowOnly(e.target.checked)} className="h-4 w-4 rounded border-line" />Below 75% only</label>
        </div>
        <Async state={state}>
          {() => (
            <DataTable rows={rows} empty={<EmptyState title="No students match" />} columns={[
              { key: 'roll', label: 'Roll no.', render: (r) => <span className="font-mono text-xs">{r.student.rollNumber}</span> },
              { key: 'name', label: 'Student', render: (r) => <div><p className="font-medium">{r.student.name}</p><p className="text-xs text-ink-muted">{r.student.email}</p></div> },
              { key: 'sub', label: 'Subject', render: (r) => r.subject.code },
              { key: 'att', label: 'Attended', className: 'hidden sm:table-cell', render: (r) => `${r.attended}/${r.conducted}` },
              { key: 'pct', label: '%', render: (r) => <span className="tabular-nums">{r.conducted ? `${r.percentage}%` : '-'}</span> },
              { key: 'st', label: 'Status', render: (r) => <AttendanceBadge status={r.status} /> },
            ]} />
          )}
        </Async>
      </Card>
    </div>
  );
}
