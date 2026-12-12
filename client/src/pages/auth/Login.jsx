import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { errMsg } from '../../api/client.js';
import { Field, Input } from '../../components/ui/index.js';

const DEMO = [
  { label: 'Admin', email: 'admin@campus.edu', password: 'Admin@123' },
  { label: 'Faculty', email: 'meera@campus.edu', password: 'Faculty@123' },
  { label: 'Student', email: 'aarav@student.edu', password: 'Student@123' },
];

export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-white"><GraduationCap size={24} /></span>
          <h1 className="text-xl font-semibold tracking-tight">Smart AI Campus Management</h1>
          <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>
        </div>
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold">{title}</h2>
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      nav(`/${u.role}`, { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Complaints, attendance and campus services in one place"
      footer={<p className="mt-4 text-center text-sm text-ink-soft">New student? <Link to="/register" className="font-medium text-brand hover:underline">Create an account</Link></p>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <Field label="Email" required><Input type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@college.edu" required /></Field>
        <Field label="Password" required><Input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : null}Sign in</button>
      </form>
      <div className="mt-5 border-t border-line pt-4">
        <p className="mb-2 text-xs text-ink-muted">Demo accounts (after running <code>npm run seed</code>)</p>
        <div className="flex gap-2">
          {DEMO.map((d) => <button key={d.label} type="button" onClick={() => setForm({ email: d.email, password: d.password })} className="btn-secondary flex-1 !px-2 !py-1.5 text-xs">{d.label}</button>)}
        </div>
      </div>
    </AuthShell>
  );
}
