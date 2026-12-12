import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, X, Loader2, History } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Card, PageHeader, Field, Input, Select, Modal, Spinner, EmptyState, Badge, Textarea } from '../../components/ui/index.js';
import { isoToday, fmtDateTime } from '../../utils/format.js';

export default function FacultyAttendance() {
  const toast = useToast();
  const [params] = useSearchParams();
  const subjects = useFetch('/faculty/subjects');
  const [subject, setSubject] = useState(params.get('subject') || '');
  const [date, setDate] = useState(isoToday());
  const [slot, setSlot] = useState(params.get('slot') || '');
  const [sheet, setSheet] = useState(null);
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [askReason, setAskReason] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => { if (!subject && subjects.data?.length) setSubject(subjects.data[0]._id); }, [subjects.data, subject]);

  const load = useCallback(async () => {
    if (!subject) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/faculty/attendance', { params: { subject, date, slot: slot || undefined } });
      setSheet(data.data);
      setMarks(Object.fromEntries(data.data.students.map((s) => [s._id, s.status || 'present'])));
    } catch (e) {
      setSheet(null);
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [subject, date, slot]);
  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const v = Object.values(marks);
    return { present: v.filter((x) => x === 'present').length, absent: v.filter((x) => x === 'absent').length };
  }, [marks]);

  const save = async (withReason) => {
    setSaving(true);
    try {
      await api.post('/faculty/attendance', {
        subject, date, slot: sheet.slot, reason: withReason || undefined,
        records: sheet.students.map((s) => ({ student: s._id, status: marks[s._id] })),
      });
      toast.success(sheet.existing ? 'Attendance updated' : 'Attendance saved');
      setAskReason(false);
      setReason('');
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const onSave = () => (sheet.existing ? setAskReason(true) : save());
  const setAll = (status) => setMarks(Object.fromEntries(sheet.students.map((s) => [s._id, status])));

  return (
    <div>
      <PageHeader title="Mark Attendance" subtitle="Record who attended each lecture. Saved registers can be corrected with a reason, and every change is logged." />

      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Subject"><Select value={subject} onChange={(e) => { setSubject(e.target.value); setSlot(''); }} options={(subjects.data || []).map((s) => ({ value: s._id, label: `${s.code} - ${s.name}` }))} placeholder={subjects.loading ? 'Loading...' : 'Select subject'} /></Field>
          <Field label="Date"><Input type="date" max={isoToday()} value={date} onChange={(e) => { setDate(e.target.value || isoToday()); setSlot(''); }} /></Field>
          <Field label="Lecture slot"><Select value={sheet?.slot || ''} onChange={(e) => setSlot(e.target.value)} disabled={!sheet}
            options={(sheet?.slots || []).map((s) => ({ value: s.key, label: `${s.label}${s.marked ? ' (marked)' : ''}` }))} /></Field>
        </div>
      </Card>

      {subjects.data && !subjects.data.length && <Card><EmptyState title="No subjects assigned" hint="Ask the administrator to assign subjects to you." /></Card>}
      {loading && !sheet && <Spinner />}
      {error && <p className="rounded-xl bg-danger-soft p-4 text-sm text-danger">{error}</p>}

      {sheet && (
        <Card pad={false}
          title={<span className="flex items-center gap-2">{sheet.subject.name}{sheet.existing ? <Badge tone="blue">Already marked</Badge> : <Badge tone="grey">New register</Badge>}</span>}
          action={<div className="flex items-center gap-2"><button className="btn-secondary !py-1.5 text-xs" onClick={() => setAll('present')}>All present</button><button className="btn-secondary !py-1.5 text-xs" onClick={() => setAll('absent')}>All absent</button></div>}>
          <div className="mt-3">
            {sheet.students.length ? (
              <ul className="divide-y divide-line border-t border-line">
                {sheet.students.map((s, i) => {
                  const present = marks[s._id] === 'present';
                  return (
                    <li key={s._id} className="flex items-center gap-3 px-5 py-3">
                      <span className="w-6 text-xs text-ink-muted">{i + 1}</span>
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{s.name}</p><p className="text-xs text-ink-muted">{s.rollNumber}</p></div>
                      <div className="flex overflow-hidden rounded-xl border border-line" role="group" aria-label={`Attendance for ${s.name}`}>
                        <button onClick={() => setMarks({ ...marks, [s._id]: 'present' })} aria-pressed={present} className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium ${present ? 'bg-ok text-white' : 'bg-white text-ink-soft hover:bg-canvas'}`}><Check size={14} />Present</button>
                        <button onClick={() => setMarks({ ...marks, [s._id]: 'absent' })} aria-pressed={!present} className={`flex items-center gap-1 border-l border-line px-3 py-1.5 text-xs font-medium ${!present ? 'bg-danger text-white' : 'bg-white text-ink-soft hover:bg-canvas'}`}><X size={14} />Absent</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <EmptyState title="No students enrolled in this subject" />}
          </div>
          {sheet.students.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
              <p className="text-sm text-ink-soft"><b className="text-ok">{counts.present}</b> present · <b className="text-danger">{counts.absent}</b> absent · {sheet.students.length} total</p>
              <button className="btn-primary" onClick={onSave} disabled={saving}>{saving && <Loader2 size={16} className="animate-spin" />}{sheet.existing ? 'Update attendance' : 'Save attendance'}</button>
            </div>
          )}
        </Card>
      )}

      {sheet?.history?.length > 0 && (
        <Card title={<span className="flex items-center gap-2"><History size={16} />Edit history</span>} className="mt-6">
          <ul className="space-y-3 text-sm">
            {sheet.history.map((h, i) => (
              <li key={i} className="rounded-xl bg-canvas p-3"><p className="font-medium">{h.changes?.length || 0} change{h.changes?.length === 1 ? '' : 's'} · {fmtDateTime(h.editedAt)}</p><p className="text-ink-soft">Reason: {h.reason}</p></li>
            ))}
          </ul>
        </Card>
      )}

      <Modal open={askReason} onClose={() => setAskReason(false)} title="Why are you changing this register?" size="sm"
        footer={<><button className="btn-secondary" onClick={() => setAskReason(false)}>Cancel</button><button className="btn-primary" disabled={saving || reason.trim().length < 3} onClick={() => save(reason)}>{saving && <Loader2 size={16} className="animate-spin" />}Confirm update</button></>}>
        <p className="mb-3 text-sm text-ink-soft">Updating saved attendance needs a reason. It is stored in the audit history with your name and the time.</p>
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. Student arrived late and was marked absent by mistake" />
      </Modal>
    </div>
  );
}
