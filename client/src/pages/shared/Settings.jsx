import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, LogOut } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Field, Input } from '../../components/ui/index.js';

export default function Settings() {
  const { logout } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.newPassword.length < 6) return setError('New password must be at least 6 characters');
    if (f.newPassword !== f.confirm) return setError('New passwords do not match');
    setBusy(true);
    try {
      await api.put('/auth/password', { currentPassword: f.currentPassword, newPassword: f.newPassword });
      toast.success('Password changed');
      setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" subtitle="Security and session" />
      <div className="space-y-6">
        <Card title="Change password">
          <form onSubmit={submit} className="space-y-4">
            {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            <Field label="Current password" required><Input type="password" autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New password" required><Input type="password" autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} /></Field>
              <Field label="Confirm new password" required><Input type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></Field>
            </div>
            <button className="btn-primary" disabled={busy || !f.currentPassword}>{busy && <Loader2 size={16} className="animate-spin" />}Update password</button>
          </form>
        </Card>
        <Card title="Session">
          <p className="mb-4 text-sm text-ink-soft">Sign out of this device.</p>
          <button className="btn-secondary" onClick={() => { logout(); nav('/login'); }}><LogOut size={16} />Log out</button>
        </Card>
      </div>
    </div>
  );
}
