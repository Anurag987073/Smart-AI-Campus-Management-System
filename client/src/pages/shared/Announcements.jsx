import { useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Async, Modal, ConfirmDialog, Field, Input, Textarea, Select, EmptyState, Badge } from '../../components/ui/index.js';
import { fmtDateTime } from '../../utils/format.js';

// One announcements screen for all roles:
// students read, faculty post to their own classes, admin posts campus-wide.
export default function Announcements() {
  const { user } = useAuth();
  const toast = useToast();
  const base = `/${user.role}/announcements`;
  const state = useFetch(base);
  const subjects = useFetch('/faculty/subjects', { skip: user.role !== 'faculty' });
  const canPost = user.role !== 'student';
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState(null);
  const [f, setF] = useState({ title: '', body: '', audience: 'all', subject: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!f.title.trim() || !f.body.trim()) return setError('Title and message are required');
    if (user.role === 'faculty' && !f.subject) return setError('Select the class this is for');
    setBusy(true);
    try {
      await api.post(base, user.role === 'faculty' ? { title: f.title, body: f.body, subject: f.subject } : { title: f.title, body: f.body, audience: f.audience });
      toast.success('Announcement published');
      setOpen(false);
      setF({ title: '', body: '', audience: 'all', subject: '' });
      state.reload();
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`${base}/${del._id}`); toast.success('Announcement deleted'); setDel(null); state.reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const canDelete = (a) => user.role === 'admin' || (user.role === 'faculty' && a.createdBy?._id === user.id);

  return (
    <div>
      <PageHeader title="Announcements" subtitle={user.role === 'student' ? 'Campus news and updates from your faculty' : user.role === 'faculty' ? 'Post updates for your classes' : 'Publish campus-wide announcements'}>
        {canPost && <button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} />New announcement</button>}
      </PageHeader>

      <Async state={state}>
        {(rows) => rows.length ? (
          <div className="space-y-4">
            {rows.map((a) => (
              <article key={a._id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{a.title}</h3>
                      {a.subject ? <Badge tone="blue">{a.subject.code}</Badge> : <Badge tone="grey">{a.audience === 'all' ? 'Everyone' : a.audience === 'students' ? 'Students' : 'Faculty'}</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">{a.createdBy?.name} · {fmtDateTime(a.createdAt)}</p>
                  </div>
                  {canDelete(a) && <button onClick={() => setDel(a)} aria-label="Delete announcement" className="shrink-0 rounded-lg p-2 text-ink-muted hover:bg-danger-soft hover:text-danger"><Trash2 size={16} /></button>}
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-ink-soft">{a.body}</p>
              </article>
            ))}
          </div>
        ) : <Card><EmptyState title="No announcements yet" /></Card>}
      </Async>

      <Modal open={open} onClose={() => setOpen(false)} title="New announcement"
        footer={<><button className="btn-secondary" onClick={() => setOpen(false)} type="button">Cancel</button><button className="btn-primary" form="ann-form" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Publish</button></>}>
        <form id="ann-form" onSubmit={submit} className="space-y-4">
          {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          {user.role === 'faculty'
            ? <Field label="Class" required><Select value={f.subject} onChange={set('subject')} placeholder="Select subject" options={(subjects.data || []).map((s) => ({ value: s._id, label: `${s.code} - ${s.name}` }))} /></Field>
            : <Field label="Audience"><Select value={f.audience} onChange={set('audience')} options={[{ value: 'all', label: 'Everyone' }, { value: 'students', label: 'Students only' }, { value: 'faculty', label: 'Faculty only' }]} /></Field>}
          <Field label="Title" required><Input value={f.title} onChange={set('title')} maxLength={150} /></Field>
          <Field label="Message" required><Textarea rows={5} value={f.body} onChange={set('body')} maxLength={3000} /></Field>
        </form>
      </Modal>
      <ConfirmDialog open={Boolean(del)} danger title="Delete announcement?" message={`"${del?.title}" will be removed for everyone.`} confirmLabel="Delete" loading={busy} onConfirm={remove} onClose={() => setDel(null)} />
    </div>
  );
}
