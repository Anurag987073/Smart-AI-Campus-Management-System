import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { errMsg } from '../../api/client.js';
import { Field, Input, Select } from '../../components/ui/index.js';
import { AuthShell } from './Login.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const { data: departments } = useFetch('/auth/departments');
  const [f, setF] = useState({ name: '', email: '', password: '', rollNumber: '', department: '', semester: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={`/${user.role}`} replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!f.department || !f.semester) return setError('Select your department and semester');
    setBusy(true);
    try {
      const u = await register({ ...f, semester: Number(f.semester) });
      nav(`/${u.role}`, { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create student account" subtitle="Faculty and admin accounts are created by the administrator"
      footer={<p className="mt-4 text-center text-sm text-ink-soft">Already registered? <Link to="/login" className="font-medium text-brand hover:underline">Sign in</Link></p>}>
      <form onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <Field label="Full name" required><Input value={f.name} onChange={set('name')} required minLength={2} /></Field>
        <Field label="Email" required><Input type="email" value={f.email} onChange={set('email')} required /></Field>
        <Field label="Password" required hint="At least 6 characters"><Input type="password" value={f.password} onChange={set('password')} required minLength={6} autoComplete="new-password" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Roll number" required><Input value={f.rollNumber} onChange={set('rollNumber')} required /></Field>
          <Field label="Semester" required><Select value={f.semester} onChange={set('semester')} placeholder="Select" options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: `Semester ${n}` }))} /></Field>
        </div>
        <Field label="Department" required><Select value={f.department} onChange={set('department')} placeholder="Select department" options={(departments || []).map((d) => ({ value: d._id, label: d.name }))} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Create account</button>
      </form>
    </AuthShell>
  );
}
