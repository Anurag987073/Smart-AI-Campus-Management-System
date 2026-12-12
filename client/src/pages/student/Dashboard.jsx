import { Link } from 'react-router-dom';
import { Percent, BookOpen, MessageSquareWarning, Clock, Calculator, PlusCircle, Search, Bot, CalendarDays, AlertTriangle, ArrowRight } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, StatCard, Async, StatusBadge, EmptyState, Badge } from '../../components/ui/index.js';
import { SubjectBars, SmartTable } from '../../components/attendance/AttendanceParts.jsx';
import { greeting, fmtDate } from '../../utils/format.js';

const QUICK = [
  { to: '/student/smart-attendance', label: 'Smart Attendance', icon: Calculator },
  { to: '/student/complaints?new=1', label: 'Submit Complaint', icon: PlusCircle },
  { to: '/student/complaints', label: 'Track Complaint', icon: Search },
  { to: '/student/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/student/timetable', label: 'My Timetable', icon: CalendarDays },
];

const ViewAll = ({ to }) => <Link to={to} className="flex items-center gap-1 text-xs font-medium text-brand hover:underline">View all <ArrowRight size={12} /></Link>;

export default function StudentDashboard() {
  const { user } = useAuth();
  const state = useFetch('/student/dashboard');

  return (
    <Async state={state}>
      {(d) => {
        const req = d.config.required;
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{greeting()}, {user.name.split(' ')[0]}</h1>
                <p className="mt-1 text-sm text-ink-soft">{d.profile.department?.name} · Semester {d.profile.semester} · Roll {d.profile.rollNumber}</p>
              </div>
              <Badge tone="grey">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</Badge>
            </div>

            {d.below.length > 0 && (
              <div role="alert" className="flex items-start gap-3 rounded-2xl border border-warn/25 bg-warn-soft p-4 text-sm">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn" />
                <p className="text-ink-soft"><span className="font-medium text-ink">Attendance alert:</span> {d.below.length} subject{d.below.length > 1 ? 's are' : ' is'} below {req}% - {d.below.map((b) => b.subject.code).join(', ')}. <Link to="/student/smart-attendance" className="font-medium text-brand hover:underline">See what you need</Link></p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Overall Attendance" value={d.overall.conducted ? `${d.overall.percentage}%` : '-'} icon={Percent} tone={d.overall.status === 'critical' ? 'red' : d.overall.status === 'warning' ? 'orange' : 'green'} hint={`${d.overall.attended}/${d.overall.conducted} lectures`} />
              <StatCard label="Total Subjects" value={d.totals.subjects} icon={BookOpen} tone="blue" />
              <StatCard label="Pending Complaints" value={d.totals.pendingComplaints} icon={MessageSquareWarning} tone={d.totals.pendingComplaints ? 'orange' : 'grey'} />
              <StatCard label="Upcoming Classes" value={d.totals.upcomingClasses} icon={Clock} hint="Remaining today" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {QUICK.map((q) => (
                <Link key={q.to} to={q.to} className="card flex items-center gap-3 p-4 transition-colors hover:border-navy/30 hover:bg-canvas">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100"><q.icon size={18} /></span>
                  <span className="text-sm font-medium leading-tight">{q.label}</span>
                </Link>
              ))}
            </div>

            <div className="grid gap-6 xl:grid-cols-3">
              <Card title="Subject-wise attendance" className="xl:col-span-2" action={<ViewAll to="/student/attendance" />}>
                {d.subjects.length ? <SubjectBars subjects={d.subjects} required={req} /> : <EmptyState title="No subjects enrolled" />}
              </Card>
              <Card title="Today's classes" action={<ViewAll to="/student/timetable" />}>
                {d.todaysClasses.length ? (
                  <ul className="space-y-3">
                    {d.todaysClasses.map((t) => {
                      const past = t.endTime <= d.nowTime;
                      return (
                        <li key={t._id} className={`flex items-center gap-3 ${past ? 'opacity-50' : ''}`}>
                          <span className="w-24 shrink-0 text-xs tabular-nums text-ink-soft">{t.startTime} - {t.endTime}</span>
                          <div className="min-w-0"><p className="truncate text-sm font-medium">{t.subject.name}</p><p className="text-xs text-ink-muted">{t.room || 'Room TBA'}</p></div>
                        </li>
                      );
                    })}
                  </ul>
                ) : <EmptyState title="No classes today" hint="Enjoy your day off." />}
              </Card>
            </div>

            <Card title="Smart Attendance" action={<ViewAll to="/student/smart-attendance" />} pad={false}>
              <div className="px-1 pb-2 pt-2"><SmartTable subjects={d.subjects} /></div>
              <p className="border-t border-line px-5 py-3 text-xs text-ink-muted">Required attendance: {req}%. "Can miss" = lectures you can still skip; "Must attend" = consecutive lectures needed to reach {req}%.</p>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Recent complaints" action={<ViewAll to="/student/complaints" />}>
                {d.complaints.length ? (
                  <ul className="divide-y divide-line">
                    {d.complaints.map((c) => (
                      <li key={c._id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="min-w-0"><p className="truncate text-sm font-medium">{c.title}</p><p className="font-mono text-xs text-ink-muted">{c.complaintId} · {fmtDate(c.createdAt)}</p></div>
                        <StatusBadge status={c.status} />
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState title="No complaints yet" hint="Report a campus problem and track it here." />}
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-3">
                  {d.complaintSummary.filter((s) => s.value > 0).map((s) => <span key={s.name} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-ink-soft">{s.name}: <b className="text-ink">{s.value}</b></span>)}
                </div>
              </Card>
              <Card title="Recent announcements" action={<ViewAll to="/student/announcements" />}>
                {d.announcements.length ? (
                  <ul className="divide-y divide-line">
                    {d.announcements.map((a) => (
                      <li key={a._id} className="py-2.5 first:pt-0 last:pb-0">
                        <p className="text-sm font-medium">{a.title}</p>
                        <p className="line-clamp-2 text-xs text-ink-soft">{a.body}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">{a.createdBy?.name} · {fmtDate(a.createdAt)}</p>
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState title="No announcements" />}
              </Card>
            </div>
          </div>
        );
      }}
    </Async>
  );
}
