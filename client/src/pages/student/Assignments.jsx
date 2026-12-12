import { Download, CalendarClock } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { Card, PageHeader, Async, EmptyState, Badge } from '../../components/ui/index.js';
import { fmtDate } from '../../utils/format.js';

export function AssignmentCard({ a, actions }) {
  const days = Math.ceil((new Date(a.dueDate) - new Date()) / 86400000);
  const tone = days < 0 ? 'red' : days <= 3 ? 'orange' : 'grey';
  return (
    <div className="card flex flex-col p-5">
      <div className="flex items-start justify-between gap-2"><Badge tone="blue">{a.subject?.code}</Badge><Badge tone={tone}>{days < 0 ? 'Overdue' : days === 0 ? 'Due today' : `${days}d left`}</Badge></div>
      <h3 className="mt-3 font-semibold">{a.title}</h3>
      {a.description && <p className="mt-1 line-clamp-3 text-sm text-ink-soft">{a.description}</p>}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted"><CalendarClock size={14} />Due {fmtDate(a.dueDate)} · {a.subject?.name}</p>
      <div className="mt-4 flex items-center gap-2 pt-1">
        {a.file && <a href={a.file} target="_blank" rel="noreferrer" className="btn-secondary !py-1.5 text-xs"><Download size={14} />{a.fileName || 'Download'}</a>}
        {actions}
      </div>
    </div>
  );
}

export default function StudentAssignments() {
  const state = useFetch('/student/assignments');
  return (
    <div>
      <PageHeader title="Assignments" subtitle="Work posted by your faculty, ordered by due date" />
      <Async state={state}>
        {(rows) => rows.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map((a) => <AssignmentCard key={a._id} a={a} />)}</div> : <Card><EmptyState title="No assignments" hint="You are all caught up." /></Card>}
      </Async>
    </div>
  );
}
