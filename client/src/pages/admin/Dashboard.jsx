import { Link } from 'react-router-dom';
import { GraduationCap, Users, Building2, BookOpen, MessageSquareWarning, Hourglass, CheckCircle2, Percent, ArrowRight, Activity } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Card, StatCard, Async, EmptyState } from '../../components/ui/index.js';
import { SimpleBar, Donut } from '../../components/charts/Charts.jsx';
import { greeting, fmtDateTime } from '../../utils/format.js';

const MANAGE = [
  { to: '/admin/students', label: 'Student management', icon: GraduationCap },
  { to: '/admin/faculty', label: 'Faculty management', icon: Users },
  { to: '/admin/subjects', label: 'Subject management', icon: BookOpen },
  { to: '/admin/complaints', label: 'Complaint management', icon: MessageSquareWarning },
  { to: '/admin/attendance', label: 'Attendance analytics', icon: Percent },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const state = useFetch('/admin/dashboard');

  return (
    <Async state={state}>
      {(d) => (
        <div className="space-y-6">
          <div><h1 className="text-2xl font-semibold tracking-tight">{greeting()}, {user.name.split(' ')[0]}</h1><p className="mt-1 text-sm text-ink-soft">Campus overview</p></div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total Students" value={d.counts.students} icon={GraduationCap} tone="blue" />
            <StatCard label="Total Faculty" value={d.counts.faculty} icon={Users} tone="blue" />
            <StatCard label="Departments" value={d.counts.departments} icon={Building2} />
            <StatCard label="Subjects" value={d.counts.subjects} icon={BookOpen} />
            <StatCard label="Total Complaints" value={d.counts.complaints} icon={MessageSquareWarning} />
            <StatCard label="Pending Complaints" value={d.counts.pending} icon={Hourglass} tone={d.counts.pending ? 'orange' : 'green'} />
            <StatCard label="Resolved Complaints" value={d.counts.resolved} icon={CheckCircle2} tone="green" />
            <StatCard label="Average Attendance" value={`${d.avgAttendance}%`} icon={Percent} tone={d.avgAttendance >= 75 ? 'green' : 'orange'} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {MANAGE.map((m) => (
              <Link key={m.to} to={m.to} className="card flex items-center gap-3 p-4 transition-colors hover:border-navy/30 hover:bg-canvas">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100"><m.icon size={18} /></span>
                <span className="text-sm font-medium leading-tight">{m.label}</span>
              </Link>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Attendance by subject"><SimpleBar data={d.attendanceBySubject.map((s) => ({ name: s.code, value: s.percentage }))} domain={[0, 100]} referenceLine={75} colorFn={(x) => (x.value >= 75 ? '#16A34A' : '#EA7A12')} /></Card>
            <Card title="Complaints by status"><Donut data={d.complaintsByStatus} /></Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card title="Complaints by category" className="lg:col-span-3">
              {d.complaintsByCategory.length ? <SimpleBar data={d.complaintsByCategory} horizontal height={Math.max(180, d.complaintsByCategory.length * 38)} /> : <EmptyState title="No complaints yet" />}
            </Card>
            <Card title="Recent activity" className="lg:col-span-2" action={<Link to="/admin/complaints" className="flex items-center gap-1 text-xs font-medium text-brand hover:underline">Complaints <ArrowRight size={12} /></Link>}>
              {d.activities.length ? (
                <ul className="space-y-3">
                  {d.activities.map((a, i) => (
                    <li key={i} className="flex gap-3"><span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-ink-soft"><Activity size={14} /></span><div><p className="text-sm">{a.text}</p><p className="text-xs text-ink-muted">{fmtDateTime(a.at)}</p></div></li>
                  ))}
                </ul>
              ) : <EmptyState title="No recent activity" />}
            </Card>
          </div>
        </div>
      )}
    </Async>
  );
}
