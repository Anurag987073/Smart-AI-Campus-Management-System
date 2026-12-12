import { useState } from 'react';
import { Loader2, Mail, Phone, Building2, Hash, GraduationCap } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Field, Input, Badge } from '../../components/ui/index.js';
import { initials } from '../../utils/format.js';

const Item = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-3"><span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-ink-soft"><Icon size={16} /></span><div><p className="text-xs text-ink-muted">{label}</p><p className="text-sm font-medium">{children || '-'}</p></div></div>
);

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const extra = useFetch('/student/profile', { skip: user.role !== 'student' });
  const [f, setF] = useState({ name: user.name, phone: user.phone || '' });
  const [busy, setBusy] = useState(false);
  const p = user.profile;

  const save = async (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return toast.error('Name must be at least 2 characters');
    setBusy(true);
    try { const { data } = await api.put('/auth/profile', f); setUser(data.user); toast.success('Profile updated'); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account details" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-navy text-2xl font-semibold text-white">{initials(user.name)}</span>
            <h2 className="mt-3 text-lg font-semibold">{user.name}</h2>
            <Badge tone="blue" className="mt-1 capitalize">{user.role}</Badge>
          </div>
          <div className="mt-6 space-y-4 border-t border-line pt-5">
            <Item icon={Mail} label="Email">{user.email}</Item>
            <Item icon={Phone} label="Phone">{user.phone}</Item>
            {p?.department && <Item icon={Building2} label="Department">{p.department.name}</Item>}
            {user.role === 'student' && <><Item icon={Hash} label="Roll number">{p?.rollNumber}</Item><Item icon={GraduationCap} label="Semester / Section">Semester {p?.semester} · Section {p?.section}</Item></>}
            {user.role === 'faculty' && <><Item icon={Hash} label="Employee ID">{p?.employeeId}</Item><Item icon={GraduationCap} label="Designation">{p?.designation}</Item></>}
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card title="Edit details">
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={100} /></Field>
              <Field label="Phone"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={20} /></Field>
              <Field label="Email" hint="Contact the administrator to change your email" className="sm:col-span-2"><Input value={user.email} disabled /></Field>
              <div className="sm:col-span-2"><button className="btn-primary" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Save changes</button></div>
            </form>
          </Card>
          {user.role === 'student' && extra.data?.subjects && (
            <Card title="Enrolled subjects">
              <ul className="grid gap-2 sm:grid-cols-2">{extra.data.subjects.map((s) => <li key={s._id} className="flex items-center justify-between rounded-xl bg-canvas px-3 py-2 text-sm"><span className="truncate">{s.name}</span><span className="ml-2 font-mono text-xs text-ink-muted">{s.code}</span></li>)}</ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
