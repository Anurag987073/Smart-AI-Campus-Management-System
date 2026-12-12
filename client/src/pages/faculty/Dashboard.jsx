import { Link } from 'react-router-dom';
import { GraduationCap, BookOpen, CalendarClock, AlertTriangle, MessageSquareWarning, ArrowRight, CheckCircle2 } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, StatCard, Async, StatusBadge, PriorityBadge, EmptyState, AttendanceBadge, DataTable, Badge } from '../../components/ui/index.js';
import { SimpleBar } from '../../components/charts/Charts.jsx';
import { greeting, fmtDate } from '../../utils/format.js';

const ViewAll = ({ to }) => <Link to={to} className="flex items-center gap-1 text-xs font-medium text-brand hover:underline">View all <ArrowRight size={12} /></Link>;

export default function FacultyDashboard() {
  const { user } = useAuth();
  const state = useFetch('/faculty/dashboard');

  return (
    <Async state={state}>
      {(d) => (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{greeting()}, {user.name}</h1>
              <p className="mt-1 text-sm text-ink-soft">{user.profile?.designation} · {user.profile?.department?.name}</p>
            </div>
            <Link to="/faculty/attendance" className="btn-primary">Mark attendance</Link>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Assigned Students" value={d.totals.students} icon={GraduationCap} tone="blue" />
            <StatCard label="Assigned Subjects" value={d.totals.subjects} icon={BookOpen} tone="blue" />
            <StatCard label="Today's Classes" value={d.totals.todaysClasses} icon={CalendarClock} />
            <StatCard label="Students Below 75%" value={d.totals.below} icon={AlertTriangle} tone={d.totals.below ? 'orange' : 'green'} />
            <StatCard label="Assigned Complaints" value={d.totals.openComplaints} icon={MessageSquareWarning} tone={d.totals.openComplaints ? 'orange' : 'grey'} hint="Open" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Today's classes" action={<ViewAll to="/faculty/timetable" />}>
              {d.todaysClasses.length ? (
                <ul className="space-y-3">
                  {d.todaysClasses.map((t) => (
                    <li key={t._id} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 text-xs tabular-nums text-ink-soft">{t.startTime} - {t.endTime}</span>
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{t.subject.name}</p><p className="text-xs text-ink-muted">{t.room || 'Room TBA'}</p></div>
                      {t.marked ? <Badge tone="green"><CheckCircle2 size={12} className="mr-1" />Marked</Badge>
                        : <Link to={`/faculty/attendance?subject=${t.subject._id}&slot=${t.startTime}`} className="btn-secondary !px-3 !py-1 text-xs">Mark</Link>}
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="No classes today" />}
            </Card>

            <Card title="Attendance summary" className="xl:col-span-2" action={<ViewAll to="/faculty/students" />}>
              {d.attendanceSummary.length ? <SimpleBar data={d.attendanceSummary.map((s) => ({ name: s.code, value: s.average }))} domain={[0, 100]} referenceLine={75} colorFn={(x) => (x.value >= 75 ? '#16A34A' : '#EA7A12')} height={220} /> : <EmptyState title="No subjects assigned" hint="Ask the administrator to assign subjects to you." />}
            </Card>
          </div>

          <Card title="Students below 75%" pad={false} action={<ViewAll to="/faculty/students" />}>
            <DataTable rows={d.studentsBelow.map((r) => ({ ...r, _id: `${r.student._id}-${r.subject._id}` }))}
              empty={<EmptyState title="Everyone is on track" hint="No student is below the attendance requirement." />}
              columns={[
                { key: 'n', label: 'Student', render: (r) => <div><p className="font-medium">{r.student.name}</p><p className="text-xs text-ink-muted">{r.student.rollNumber}</p></div> },
                { key: 's', label: 'Subject', render: (r) => r.subject.code },
                { key: 'p', label: 'Attendance', render: (r) => <span className="tabular-nums">{r.percentage}% <span className="text-xs text-ink-muted">({r.attended}/{r.conducted})</span></span> },
                { key: 'need', label: 'Needs', className: 'hidden sm:table-cell', render: (r) => `${r.requiredLectures} in a row` },
                { key: 'st', label: 'Status', render: (r) => <AttendanceBadge status={r.status} /> },
              ]} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Assigned complaints" action={<ViewAll to="/faculty/complaints" />}>
              {d.complaints.length ? (
                <ul className="divide-y divide-line">
                  {d.complaints.map((c) => (
                    <li key={c._id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <div className="min-w-0"><p className="truncate text-sm font-medium">{c.title}</p><p className="font-mono text-xs text-ink-muted">{c.complaintId}</p></div>
                      <div className="flex shrink-0 items-center gap-2"><PriorityBadge priority={c.priority} /><StatusBadge status={c.status} /></div>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="Nothing assigned to you" />}
            </Card>
            <Card title="Recent announcements" action={<ViewAll to="/faculty/announcements" />}>
              {d.announcements.length ? (
                <ul className="divide-y divide-line">
                  {d.announcements.map((a) => (
                    <li key={a._id} className="py-2.5 first:pt-0 last:pb-0"><p className="text-sm font-medium">{a.title}</p><p className="line-clamp-2 text-xs text-ink-soft">{a.body}</p><p className="mt-0.5 text-xs text-ink-muted">{a.createdBy?.name} · {fmtDate(a.createdAt)}</p></li>
                  ))}
                </ul>
              ) : <EmptyState title="No announcements" />}
            </Card>
          </div>
        </div>
      )}
    </Async>
  );
}
