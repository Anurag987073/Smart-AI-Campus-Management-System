import { useRef, useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Async, Modal, ConfirmDialog, Field, Input, Textarea, Select, EmptyState } from '../../components/ui/index.js';
import { AssignmentCard } from '../student/Assignments.jsx';

export default function FacultyAssignments() {
  const toast = useToast();
  const state = useFetch('/faculty/assignments');
  const subjects = useFetch('/faculty/subjects');
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState(null);
  const [f, setF] = useState({ subject: '', title: '', description: '', dueDate: '' });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!f.subject || !f.title.trim() || !f.dueDate) return setError('Subject, title and due date are required');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => v && fd.append(k, v));
      if (file) fd.append('file', file);
      await api.post('/faculty/assignments', fd);
      toast.success('Assignment posted');
      setOpen(false);
      setF({ subject: '', title: '', description: '', dueDate: '' });
      setFile(null);
      state.reload();
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/faculty/assignments/${del._id}`); toast.success('Assignment deleted'); setDel(null); state.reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Assignments" subtitle="Upload and manage assignments for your classes">
        <button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} />New assignment</button>
      </PageHeader>
      <Async state={state}>
        {(rows) => rows.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((a) => <AssignmentCard key={a._id} a={a} actions={<button onClick={() => setDel(a)} aria-label="Delete assignment" className="ml-auto rounded-lg p-2 text-ink-muted hover:bg-danger-soft hover:text-danger"><Trash2 size={16} /></button>} />)}
          </div>
        ) : <Card><EmptyState title="No assignments yet" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} />New assignment</button>} /></Card>}
      </Async>

      <Modal open={open} onClose={() => setOpen(false)} title="New assignment"
        footer={<><button className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" form="assign-form" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Post assignment</button></>}>
        <form id="assign-form" onSubmit={submit} className="space-y-4">
          {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
          <Field label="Subject" required><Select value={f.subject} onChange={set('subject')} placeholder="Select subject" options={(subjects.data || []).map((s) => ({ value: s._id, label: `${s.code} - ${s.name}` }))} /></Field>
          <Field label="Title" required><Input value={f.title} onChange={set('title')} maxLength={150} /></Field>
          <Field label="Instructions"><Textarea rows={3} value={f.description} onChange={set('description')} maxLength={2000} /></Field>
          <Field label="Due date" required><Input type="date" value={f.dueDate} onChange={set('dueDate')} /></Field>
          <Field label="Attachment" hint="PDF, Word, PowerPoint or image, up to 10 MB (optional)"><input ref={fileRef} type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-medium" /></Field>
        </form>
      </Modal>
      <ConfirmDialog open={Boolean(del)} danger title="Delete assignment?" message={`"${del?.title}" will be removed for all students.`} confirmLabel="Delete" loading={busy} onConfirm={remove} onClose={() => setDel(null)} />
    </div>
  );
}
