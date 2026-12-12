import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Search, Menu, LogOut, UserCircle, Settings, ChevronDown } from 'lucide-react';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { NAV } from '../../utils/navigation.js';
import { initials, fmtDateTime } from '../../utils/format.js';

function useOutsideClose(ref, close) {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && close();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, close]);
}

function SearchBox() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutsideClose(ref, () => setOpen(false));
  const matches = q.trim() ? NAV[user.role].filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase())) : [];
  const go = (to) => { nav(to); setQ(''); setOpen(false); };

  return (
    <div ref={ref} className="relative w-full max-w-md">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === 'Enter' && matches[0] && go(matches[0].to)}
        placeholder="Search pages..." aria-label="Search pages"
        className="h-10 w-full rounded-xl border border-transparent bg-canvas pl-9 pr-3 text-sm outline-none transition-colors focus:border-line focus:bg-white" />
      {open && q.trim() && (
        <div className="card absolute left-0 right-0 top-12 z-40 overflow-hidden py-1">
          {matches.length ? matches.map((m) => (
            <button key={m.to} onClick={() => go(m.to)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-canvas"><m.icon size={16} className="text-ink-muted" />{m.label}</button>
          )) : <p className="px-3 py-2 text-sm text-ink-muted">No matching page</p>}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ data: [], unread: 0 });
  const ref = useRef(null);
  useOutsideClose(ref, () => setOpen(false));

  const load = async () => {
    try { const { data } = await api.get('/notifications'); setState({ data: data.data, unread: data.unread }); } catch { /* ignore */ }
  };
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, []);

  const click = async (n) => {
    if (!n.read) await api.put(`/notifications/${n._id}/read`).catch(() => {});
    setOpen(false);
    load();
    if (n.link) nav(n.link);
  };
  const readAll = async () => { await api.put('/notifications/read-all').catch(() => {}); load(); };

  return (
    <div ref={ref} className="relative">
      <button onClick={() => { setOpen(!open); if (!open) load(); }} aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white text-ink-soft hover:bg-canvas">
        <Bell size={18} />
        {state.unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{state.unread > 9 ? '9+' : state.unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 top-12 z-40 w-80 max-w-[calc(100vw-2rem)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            {state.unread > 0 && <button onClick={readAll} className="text-xs font-medium text-brand hover:underline">Mark all read</button>}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {state.data.length ? state.data.map((n) => (
              <button key={n._id} onClick={() => click(n)} className={`block w-full border-b border-line/60 px-4 py-3 text-left last:border-0 hover:bg-canvas ${n.read ? '' : 'bg-brand-soft/50'}`}>
                <p className="text-sm font-medium text-ink">{n.title}</p>
                {n.message && <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{n.message}</p>}
                <p className="mt-1 text-[11px] text-ink-muted">{fmtDateTime(n.createdAt)}</p>
              </button>
            )) : <p className="px-4 py-8 text-center text-sm text-ink-muted">You are all caught up</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutsideClose(ref, () => setOpen(false));
  const p = user.profile;
  const sub = user.role === 'student' ? `Semester ${p?.semester ?? '-'} · ${p?.department?.code ?? ''}` : user.role === 'faculty' ? `${p?.designation || 'Faculty'}` : 'Administrator';

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 hover:bg-canvas" aria-haspopup="menu" aria-expanded={open}>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">{initials(user.name)}</span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-medium leading-tight text-ink">{user.name}</span>
          <span className="block text-xs leading-tight text-ink-muted">{sub}</span>
        </span>
        <ChevronDown size={16} className="hidden text-ink-muted sm:block" />
      </button>
      {open && (
        <div role="menu" className="card absolute right-0 top-12 z-40 w-52 overflow-hidden py-1">
          <p className="border-b border-line px-3 py-2 text-xs capitalize text-ink-muted">{user.role} account</p>
          <button role="menuitem" onClick={() => { setOpen(false); nav('/profile'); }} className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-canvas"><UserCircle size={16} />Profile</button>
          <button role="menuitem" onClick={() => { setOpen(false); nav('/settings'); }} className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-canvas"><Settings size={16} />Settings</button>
          <button role="menuitem" onClick={() => { logout(); nav('/login'); }} className="flex w-full items-center gap-2 border-t border-line px-3 py-2 text-sm text-danger hover:bg-canvas"><LogOut size={16} />Log out</button>
        </div>
      )}
    </div>
  );
}

export default function Topbar({ onMenu }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
      <button onClick={onMenu} aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink-soft lg:hidden"><Menu size={18} /></button>
      <SearchBox />
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <Notifications />
        <ProfileMenu />
      </div>
    </header>
  );
}
