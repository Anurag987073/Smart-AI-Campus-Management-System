import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Sparkles, ImagePlus, X, Loader2, Star } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Async, DataTable, StatusBadge, PriorityBadge, Modal, Field, Input, Textarea, Select, EmptyState, Spinner } from '../../components/ui/index.js';
import { ComplaintInfo, Timeline } from '../../components/complaints/ComplaintParts.jsx';
import { CATEGORIES, LOCATIONS, PRIORITIES, STATUSES, fmtDate } from '../../utils/format.js';

function NewComplaint({ open, onClose, onCreated }) {
  const toast = useToast();
  const empty = { title: '', description: '', category: '', location: '', priority: '' };
  const [f, setF] = useState(empty);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [ai, setAi] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => { if (!open) { setF(empty); setImage(null); setPreview(''); setAi(null); setError(''); } }, [open]); // eslint-disable-line

  // AI category suggestion while the student types (debounced)
  useEffect(() => {
    if (!open || f.description.trim().length < 10) { setAi(null); return undefined; }
    const t = setTimeout(async () => {
      setAiBusy(true);
      try { const { data } = await api.post('/ai/classify-complaint', { title: f.title, description: f.description }); setAi(data.data); } catch { setAi(null); } finally { setAiBusy(false); }
    }, 800);
    return () => clearTimeout(t);
  }, [f.title, f.description, open]);

  const pick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { toast.error('Image must be under 3 MB'); e.target.value = ''; return; }
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.title.trim().length < 5) return setError('Title must be at least 5 characters');
    if (f.description.trim().length < 10) return setError('Please describe the problem (at least 10 characters)');
    if (!f.location) return setError('Select the campus location');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => v && fd.append(k, v));
      if (image) fd.append('image', image);
      const { data } = await api.post('/student/complaints', fd);
      toast.success(`Complaint ${data.data.complaintId} submitted`);
      onCreated();
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Submit a complaint" size="lg"
      footer={<><button className="btn-secondary" onClick={onClose} type="button">Cancel</button><button className="btn-primary" form="complaint-form" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Submit complaint</button></>}>
      <form id="complaint-form" onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        <Field label="Complaint title" required><Input value={f.title} onChange={set('title')} maxLength={120} placeholder="e.g. Projector not working in Room A-101" /></Field>
        <Field label="Description" required><Textarea value={f.description} onChange={set('description')} maxLength={2000} placeholder="What is the problem? Since when? Who is affected?" /></Field>

        {(ai || aiBusy) && (
          <div className="rounded-xl border border-brand/20 bg-brand-soft p-3 text-sm">
            <p className="flex items-center gap-1.5 font-medium text-brand">{aiBusy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}{aiBusy ? 'Analysing your description...' : 'Suggested by AI'}</p>
            {ai && !aiBusy && (
              <>
                <p className="mt-1.5 text-ink-soft">Category: <b className="text-ink">{ai.category}</b> · Priority: <b className="text-ink">{ai.priority}</b> · Handled by: <b className="text-ink">{ai.department}</b></p>
                <button type="button" onClick={() => setF({ ...f, category: ai.category, priority: ai.priority })} className="mt-2 text-xs font-medium text-brand underline">Use these suggestions</button>
                <span className="ml-2 text-xs text-ink-muted">{ai.source === 'openai' ? 'AI' : 'Keyword match'} · the admin reviews before assignment</span>
              </>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Category"><Select value={f.category} onChange={set('category')} placeholder="Auto-detect" options={CATEGORIES} /></Field>
          <Field label="Campus location" required><Select value={f.location} onChange={set('location')} placeholder="Select" options={LOCATIONS} /></Field>
          <Field label="Priority"><Select value={f.priority} onChange={set('priority')} placeholder="Auto-detect" options={PRIORITIES} /></Field>
        </div>

        <Field label="Supporting image" hint="JPG, PNG or WebP, up to 3 MB (optional)">
          {preview ? (
            <div className="relative inline-block"><img src={preview} alt="Preview" className="h-28 rounded-xl border border-line object-cover" />
              <button type="button" onClick={() => { setImage(null); setPreview(''); if (fileRef.current) fileRef.current.value = ''; }} aria-label="Remove image" className="absolute -right-2 -top-2 rounded-full bg-navy p-1 text-white"><X size={12} /></button></div>
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} className="flex h-24 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line text-sm text-ink-soft hover:bg-canvas"><ImagePlus size={18} />Upload image</button>
          )}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="hidden" />
        </Field>
      </form>
    </Modal>
  );
}

function Detail({ id, onClose, onChanged }) {
  const toast = useToast();
  const state = useFetch(id ? `/student/complaints/${id}` : null, { skip: !id });
  const [reason, setReason] = useState('');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const c = state.data;

  const act = async (fn, msg) => {
    setBusy(true);
    try { await fn(); toast.success(msg); setReason(''); setRating(0); setComment(''); state.reload(); onChanged(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Modal open={Boolean(id)} onClose={onClose} title="Complaint details" size="lg">
      {state.loading && !c ? <Spinner /> : state.error ? <p className="text-sm text-danger">{state.error}</p> : c && (
        <div className="space-y-6">
          <ComplaintInfo c={c} />
          <div><h4 className="mb-3 text-sm font-semibold">Tracking timeline</h4><Timeline history={c.history} /></div>

          {['Resolved', 'Rejected'].includes(c.status) && (
            <div className="rounded-xl border border-line p-4">
              <p className="text-sm font-medium">Problem still not fixed?</p>
              <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tell us what is still wrong" className="mt-2" />
              <button className="btn-secondary mt-2" disabled={busy || reason.trim().length < 5} onClick={() => act(() => api.put(`/student/complaints/${c._id}/reopen`, { reason }), 'Complaint reopened')}>Reopen complaint</button>
            </div>
          )}
          {c.status === 'Resolved' && !c.feedback?.rating && (
            <div className="rounded-xl border border-line p-4">
              <p className="text-sm font-medium">How was the resolution?</p>
              <div className="mt-2 flex gap-1">{[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star`}><Star size={22} className={n <= rating ? 'fill-warn text-warn' : 'text-gray-300'} /></button>
              ))}</div>
              <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Optional comment" className="mt-2" maxLength={500} />
              <button className="btn-primary mt-2" disabled={busy || !rating} onClick={() => act(() => api.post(`/student/complaints/${c._id}/feedback`, { rating, comment }), 'Thanks for your feedback')}>Send feedback</button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function StudentComplaints() {
  const [params, setParams] = useSearchParams();
  const [status, setStatus] = useState('');
  const state = useFetch(`/student/complaints${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  const [creating, setCreating] = useState(params.get('new') === '1');
  const [openId, setOpenId] = useState(null);

  const closeNew = () => { setCreating(false); if (params.get('new')) setParams({}); };

  return (
    <div>
      <PageHeader title="Complaints" subtitle="Report campus problems and follow them until they are resolved">
        <div className="w-44"><Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={STATUSES} /></div>
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Submit Complaint</button>
      </PageHeader>
      <Card pad={false}>
        <Async state={state}>
          {(rows) => (
            <DataTable rows={rows} onRowClick={(r) => setOpenId(r._id)}
              empty={<EmptyState title="No complaints found" hint="Facing a problem on campus? Submit a complaint and we will route it to the right team." action={<button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Submit Complaint</button>} />}
              columns={[
                { key: 'id', label: 'ID', render: (r) => <span className="font-mono text-xs">{r.complaintId}</span> },
                { key: 'title', label: 'Title', render: (r) => <span className="font-medium">{r.title}</span> },
                { key: 'category', label: 'Category', className: 'hidden md:table-cell', render: (r) => r.category },
                { key: 'priority', label: 'Priority', render: (r) => <PriorityBadge priority={r.priority} /> },
                { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
                { key: 'date', label: 'Submitted', className: 'hidden sm:table-cell', render: (r) => fmtDate(r.createdAt) },
              ]} />
          )}
        </Async>
      </Card>
      <NewComplaint open={creating} onClose={closeNew} onCreated={state.reload} />
      <Detail id={openId} onClose={() => setOpenId(null)} onChanged={state.reload} />
    </div>
  );
}
