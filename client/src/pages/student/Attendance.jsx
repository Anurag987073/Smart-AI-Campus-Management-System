import { useState } from 'react';
import useFetch from '../../hooks/useFetch.js';
import { Card, PageHeader, Async, AttendanceBadge, DataTable, Badge, Select, Spinner, EmptyState } from '../../components/ui/index.js';
import { SubjectBars } from '../../components/attendance/AttendanceParts.jsx';
import { fmtDate } from '../../utils/format.js';

export default function StudentAttendance() {
  const [subject, setSubject] = useState('');
  const overview = useFetch('/student/attendance');
  const detail = useFetch(`/student/attendance?subject=${subject}`, { skip: !subject });

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Subject-wise attendance built from your faculty's daily registers" />
      <Async state={overview}>
        {(d) => (
          <div className="grid gap-6 xl:grid-cols-5">
            <Card title="Overall" className="xl:col-span-2">
              <div className="mb-5 flex items-end justify-between">
                <p className="text-4xl font-semibold tracking-tight">{d.overall.conducted ? `${d.overall.percentage}%` : '-'}</p>
                <AttendanceBadge status={d.overall.status} />
              </div>
              <SubjectBars subjects={d.subjects} />
            </Card>

            <Card title="Daily record" className="xl:col-span-3"
              action={<div className="w-56"><Select value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Select subject" options={d.subjects.map((s) => ({ value: s.subject._id, label: s.subject.name }))} /></div>}>
              {!subject ? <EmptyState title="Choose a subject" hint="See every lecture you were marked present or absent for." />
                : detail.loading ? <Spinner />
                : <DataTable rows={(detail.data?.log || []).map((l, i) => ({ ...l, _id: i }))} columns={[
                    { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
                    { key: 'slot', label: 'Slot', render: (r) => (r.slot === 'extra' ? 'Extra lecture' : r.slot) },
                    { key: 'status', label: 'Status', render: (r) => <Badge tone={r.status === 'present' ? 'green' : 'red'}>{r.status === 'present' ? 'Present' : 'Absent'}</Badge> },
                  ]} empty={<EmptyState title="No lectures recorded yet" />} />}
            </Card>
          </div>
        )}
      </Async>
    </div>
  );
}
