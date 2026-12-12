import { StatusBadge, PriorityBadge } from '../ui/index.js';
import { fmtDate, fmtDateTime } from '../../utils/format.js';

const Row = ({ label, children }) => (
  <div><dt className="text-xs text-ink-muted">{label}</dt><dd className="mt-0.5 text-sm text-ink">{children || '-'}</dd></div>
);

export function ComplaintInfo({ c }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-ink-muted">{c.complaintId}</span><StatusBadge status={c.status} /><PriorityBadge priority={c.priority} /></div>
        <h4 className="mt-1.5 text-base font-semibold">{c.title}</h4>
        <p className="mt-1.5 whitespace-pre-wrap text-sm text-ink-soft">{c.description}</p>
      </div>
      <dl className="grid grid-cols-2 gap-4 rounded-xl bg-canvas p-4">
        <Row label="Category">{c.category}</Row>
        <Row label="Location">{c.location}</Row>
        <Row label="Submitted">{fmtDate(c.createdAt)}</Row>
        <Row label="Department">{c.department?.name}</Row>
        <Row label="Assigned to">{c.assignedTo?.name}</Row>
        {c.student?.user && <Row label="Student">{c.student.user.name} ({c.student.rollNumber})</Row>}
      </dl>
      {c.image && <a href={c.image} target="_blank" rel="noreferrer"><img src={c.image} alt="Complaint attachment" className="max-h-48 rounded-xl border border-line object-cover" /></a>}
      {c.resolution?.comment && (
        <div className="rounded-xl border border-ok/20 bg-ok-soft p-3 text-sm"><p className="font-medium text-ok">Resolution</p><p className="mt-0.5 text-ink-soft">{c.resolution.comment}</p></div>
      )}
      {c.feedback?.rating && <p className="text-sm text-ink-soft">Student feedback: <span className="font-medium text-ink">{'★'.repeat(c.feedback.rating)}{'☆'.repeat(5 - c.feedback.rating)}</span>{c.feedback.comment ? ` - "${c.feedback.comment}"` : ''}</p>}
    </div>
  );
}

export function Timeline({ history = [] }) {
  return (
    <ol className="relative space-y-4 border-l border-line pl-6">
      {history.map((h, i) => (
        <li key={h._id} className="relative">
          <span className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${i === history.length - 1 ? 'bg-navy' : 'bg-gray-300'}`} />
          <div className="flex flex-wrap items-center gap-2"><StatusBadge status={h.status} /><span className="text-xs text-ink-muted">{fmtDateTime(h.createdAt)}</span></div>
          {h.comment && <p className="mt-1 text-sm text-ink-soft">{h.comment}</p>}
          <p className="text-xs text-ink-muted">by {h.changedBy?.name || 'System'}</p>
        </li>
      ))}
    </ol>
  );
}
