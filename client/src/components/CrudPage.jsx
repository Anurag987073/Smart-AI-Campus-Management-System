import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Loader2 } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import useFetch from '../hooks/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import { Card, PageHeader, Async, DataTable, Modal, ConfirmDialog, Field, Input, Select, Textarea, EmptyState } from './ui/index.js';

/*
  Generic admin list + create/edit/delete screen, driven by config:
  fields: [{ name, label, type, required, options | optionsUrl(+optionFilter, optionLabel, optionValue), get(row), createOnly, hint, placeholder, wide }]
*/
export default function CrudPage({ title, subtitle, noun, endpoint, columns, fields, searchText }) {
  const toast = useToast();
  const state = useFetch(endpoint);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // { mode: 'create' | 'edit', row }
  const [values, setValues] = useState({});
  const [options, setOptions] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);

  // load dropdown options once
  useEffect(() => {
    fields.filter((f) => f.optionsUrl).forEach(async (f) => {
      try {
        const { data } = await api.get(f.optionsUrl);
        const list = f.optionFilter ? data.data.filter(f.optionFilter) : data.data;
        setOptions((o) => ({ ...o, [f.name]: list.map((i) => ({ value: f.optionValue ? i[f.optionValue] : i._id, label: f.optionLabel(i) })) }));
      } catch { /* dropdown stays empty */ }
    });
  }, []); // eslint-disable-line

  const open = (mode, row = null) => {
    const v = {};
    fields.forEach((f) => { v[f.name] = row ? (f.get ? f.get(row) : row[f.name]) ?? '' : f.default ?? ''; });
    setValues(v);
    setError('');
    setModal({ mode, row });
  };

  const rows = useMemo(() => (state.data || []).filter((r) => !q || (searchText ? searchText(r) : JSON.stringify(r)).toLowerCase().includes(q.toLowerCase())), [state.data, q, searchText]);

  const visible = (f) => !(modal?.mode === 'edit' && f.createOnly) && !(modal?.mode === 'create' && f.editOnly);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    for (const f of fields.filter(visible)) {
      if (f.required && !String(values[f.name] ?? '').trim()) return setError(`${f.label} is required`);
    }
    const payload = {};
    fields.filter(visible).forEach((f) => { if (!(f.omitEmpty && values[f.name] === '')) payload[f.name] = typeof values[f.name] === 'string' ? values[f.name].trim() : values[f.name]; });
    setBusy(true);
    try {
      if (modal.mode === 'create') await api.post(endpoint, payload);
      else await api.put(`${endpoint}/${modal.row._id}`, payload);
      toast.success(`${noun} ${modal.mode === 'create' ? 'created' : 'updated'}`);
      setModal(null);
      state.reload();
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`${endpoint}/${del._id}`); toast.success(`${noun} deleted`); setDel(null); state.reload(); } catch (err) { toast.error(errMsg(err)); setDel(null); } finally { setBusy(false); }
  };

  const cols = [...columns, {
    key: '_actions', label: '', className: 'w-24 text-right',
    render: (r) => (
      <div className="flex justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); open('edit', r); }} aria-label={`Edit ${noun}`} className="rounded-lg p-2 text-ink-muted hover:bg-gray-100 hover:text-ink"><Pencil size={16} /></button>
        <button onClick={(e) => { e.stopPropagation(); setDel(r); }} aria-label={`Delete ${noun}`} className="rounded-lg p-2 text-ink-muted hover:bg-danger-soft hover:text-danger"><Trash2 size={16} /></button>
      </div>
    ),
  }];

  const set = (name) => (e) => setValues({ ...values, [name]: e.target.value });

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle}>
        <button className="btn-primary" onClick={() => open('create')}><Plus size={16} />Add {noun}</button>
      </PageHeader>
      <Card pad={false}>
        <div className="border-b border-line p-4"><div className="relative max-w-sm"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${title.toLowerCase()}`} aria-label={`Search ${title}`} className="input pl-9" /></div></div>
        <Async state={state}>{() => <DataTable rows={rows} columns={cols} empty={<EmptyState title={`No ${title.toLowerCase()} found`} action={<button className="btn-primary" onClick={() => open('create')}><Plus size={16} />Add {noun}</button>} />} />}</Async>
      </Card>

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} title={modal ? `${modal.mode === 'create' ? 'Add' : 'Edit'} ${noun}` : ''} size="lg"
        footer={<><button className="btn-secondary" onClick={() => setModal(null)} type="button">Cancel</button><button className="btn-primary" form="crud-form" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Save</button></>}>
        <form id="crud-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
          {error && <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger sm:col-span-2">{error}</p>}
          {modal && fields.filter(visible).map((f) => {
            const common = { value: values[f.name] ?? '', onChange: set(f.name) };
            const hint = modal.mode === 'edit' && f.editHint ? f.editHint : f.hint;
            return (
              <Field key={f.name} label={f.label} required={f.required} hint={hint} className={f.wide ? 'sm:col-span-2' : ''}>
                {f.type === 'select' ? <Select {...common} placeholder={f.placeholder === null ? undefined : f.placeholder ?? 'Select'} options={f.options || options[f.name] || []} />
                  : f.type === 'textarea' ? <Textarea rows={3} {...common} />
                  : <Input type={f.type || 'text'} {...common} placeholder={f.placeholder} min={f.min} max={f.max} autoComplete={f.type === 'password' ? 'new-password' : undefined} />}
              </Field>
            );
          })}
        </form>
      </Modal>
      <ConfirmDialog open={Boolean(del)} danger title={`Delete ${noun}?`} message="This cannot be undone." confirmLabel="Delete" loading={busy} onConfirm={remove} onClose={() => setDel(null)} />
    </div>
  );
}
