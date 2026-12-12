import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Async, DataTable, StatusBadge, PriorityBadge, Modal, Field, Select, Textarea, EmptyState, Spinner } from '../../components/ui/index.js';
import { ComplaintInfo, Timeline } from '../../components/complaints/ComplaintParts.jsx';
import { fmtDate } from '../../utils/format.js';

function Detail({ id, onClose, onChanged }) {
  const toast = useToast();
  const state = useFetch(id ? `/faculty/complaints/${id}` : null, { skip: !id });
  const [status, setStatus] = useState('In Progress');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const c = state.data;
  const closed = c && ['Resolved', 'Rejected'].includes(c.status);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/faculty/complaints/${id}`, { status, comment });
      toast.success(status === 'Resolved' ? 'Marked as resolved' : 'Progress updated');
      setComment('');
      state.reload();
      onChanged();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Modal open={Boolean(id)} onClose={onClose} title="Assigned complaint" size="lg">
      {state.loading && !c ? <Spinner /> : c && (
        <div className="space-y-6">
          <ComplaintInfo c={c} />
          {!closed ? (
            <form onSubmit={submit} className="space-y-3 rounded-xl border border-line p-4">
              <p className="text-sm font-semibold">Update progress</p>
              <Field label="Status"><Select value={status} onChange={(e) => setStatus(e.target.value)} options={['In Progress', 'Resolved']} /></Field>
              <Field label={status === 'Resolved' ? 'Resolution comment' : 'Progress note'} required><Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder={status === 'Resolved' ? 'What was done to fix it?' : 'What is happening right now?'} /></Field>
              <button className="btn-primary" disabled={busy || !comment.trim()}>{busy && <Loader2 size={16} className="animate-spin" />}Save update</button>
            </form>
          ) : <p className="rounded-xl bg-canvas p-3 text-sm text-ink-soft">This complaint is closed. If the student reopens it, it will appear here again.</p>}
          <div><h4 className="mb-3 text-sm font-semibold">Timeline</h4><Timeline history={c.history} /></div>
        </div>
      )}
    </Modal>
  );
}

export default function FacultyComplaints() {
  const state = useFetch('/faculty/complaints');
  const [openId, setOpenId] = useState(null);
  return (
    <div>
      <PageHeader title="Assigned Complaints" subtitle="Complaints the administrator has assigned to you" />
      <Card pad={false}>
        <Async state={state}>
          {(rows) => (
            <DataTable rows={rows} onRowClick={(r) => setOpenId(r._id)} empty={<EmptyState title="Nothing assigned to you" hint="Complaints assigned by the administrator will show up here." />} columns={[
              { key: 'id', label: 'ID', render: (r) => <span className="font-mono text-xs">{r.complaintId}</span> },
              { key: 'title', label: 'Title', render: (r) => <span className="font-medium">{r.title}</span> },
              { key: 'student', label: 'Student', className: 'hidden md:table-cell', render: (r) => r.student?.user?.name || '-' },
              { key: 'p', label: 'Priority', render: (r) => <PriorityBadge priority={r.priority} /> },
              { key: 's', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              { key: 'd', label: 'Updated', className: 'hidden sm:table-cell', render: (r) => fmtDate(r.updatedAt) },
            ]} />
          )}
        </Async>
      </Card>
      <Detail id={openId} onClose={() => setOpenId(null)} onChanged={state.reload} />
    </div>
  );
}
