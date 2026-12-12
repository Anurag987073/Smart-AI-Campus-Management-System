import { useState } from 'react';
import { Download, Rows3, Percent, AlertTriangle } from 'lucide-react';
import { errMsg, downloadFile } from '../../api/client.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Async, DataTable, AttendanceBadge, Select, StatCard, EmptyState } from '../../components/ui/index.js';

export default function AttendanceReports() {
  const toast = useToast();
  const [f, setF] = useState({ department: '', semester: '', subject: '', below: false });
  const subjects = useFetch('/admin/subjects');
  const departments = useFetch('/admin/departments');
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const state = useFetch(`/admin/reports/attendance${qs ? `?${qs}` : ''}`);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div>
      <PageHeader title="Attendance Reports" subtitle="Every student's attendance, calculated from the daily registers">
        <button className="btn-secondary" onClick={() => downloadFile(`/admin/reports/attendance?format=csv${qs ? `&${qs}` : ''}`, 'attendance-report.csv').catch((e) => toast.error(errMsg(e)))}><Download size={16} />Export CSV</button>
      </PageHeader>

      <Card className="mb-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={f.department} onChange={set('department')} placeholder="All departments" options={(departments.data || []).filter((d) => d.type === 'academic').map((d) => ({ value: d._id, label: d.name }))} />
          <Select value={f.semester} onChange={set('semester')} placeholder="All semesters" options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: `Semester ${n}` }))} />
          <Select value={f.subject} onChange={set('subject')} placeholder="All subjects" options={(subjects.data || []).map((s) => ({ value: s._id, label: `${s.code} - ${s.name}` }))} />
          <label className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={f.below} onChange={(e) => setF({ ...f, below: e.target.checked })} className="h-4 w-4 rounded border-line" />Below 75% only</label>
        </div>
      </Card>

      <Async state={state}>
        {(d) => (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Records" value={d.summary.records} icon={Rows3} />
              <StatCard label="Average attendance" value={`${d.summary.average}%`} icon={Percent} tone={d.summary.average >= 75 ? 'green' : 'orange'} />
              <StatCard label="Below requirement" value={d.summary.below} icon={AlertTriangle} tone={d.summary.below ? 'red' : 'green'} />
            </div>
            <Card pad={false}>
              <DataTable rows={d.rows.map((r) => ({ ...r, _id: `${r.student._id}-${r.subject._id}` }))} empty={<EmptyState title="No records for these filters" />} columns={[
                { key: 'roll', label: 'Roll no.', render: (r) => <span className="font-mono text-xs">{r.student.rollNumber}</span> },
                { key: 'name', label: 'Student', render: (r) => <span className="font-medium">{r.student.name}</span> },
                { key: 'sub', label: 'Subject', render: (r) => r.subject.code },
                { key: 'att', label: 'Attended', className: 'hidden sm:table-cell', render: (r) => `${r.attended}/${r.conducted}` },
                { key: 'pct', label: '%', render: (r) => <span className="tabular-nums">{r.conducted ? `${r.percentage}%` : '-'}</span> },
                { key: 'st', label: 'Status', render: (r) => <AttendanceBadge status={r.status} /> },
              ]} />
            </Card>
          </div>
        )}
      </Async>
    </div>
  );
}
