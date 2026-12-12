import { NavLink } from 'react-router-dom';
import { GraduationCap, X } from 'lucide-react';
import { NAV } from '../../utils/navigation.js';
import { useAuth } from '../../context/AuthContext.jsx';

const linkClass = ({ isActive }) =>
  `group relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${isActive ? 'bg-navy text-white' : 'text-ink-muted hover:bg-gray-100 hover:text-ink'}`;

function RailItem({ item }) {
  const Icon = item.icon;
  return (
    <NavLink to={item.to} end={item.end} className={linkClass} aria-label={item.label}>
      <Icon size={20} strokeWidth={1.9} />
      <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-lg bg-navy px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {item.label}
      </span>
    </NavLink>
  );
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { user } = useAuth();
  const items = NAV[user.role] || [];
  const top = items.filter((i) => !i.bottom);
  const bottom = items.filter((i) => i.bottom);

  return (
    <>
      {/* slim rail (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[76px] flex-col items-center justify-between border-r border-line bg-white py-4 lg:flex">
        <div className="flex flex-col items-center gap-2">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-white" title="Smart AI Campus"><GraduationCap size={22} /></div>
          {top.map((i) => <RailItem key={i.to} item={i} />)}
        </div>
        <div className="flex flex-col items-center gap-2">{bottom.map((i) => <RailItem key={i.to} item={i} />)}</div>
      </aside>

      {/* drawer (mobile / tablet) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={onClose}>
          <div className="absolute inset-0 bg-navy/40" />
          <nav className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white"><GraduationCap size={20} /></span>
                <div><p className="text-sm font-semibold leading-tight">Smart Campus</p><p className="text-xs capitalize text-ink-muted">{user.role}</p></div>
              </div>
              <button onClick={onClose} aria-label="Close menu" className="rounded-lg p-2 text-ink-muted hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto">
              {items.map((i) => {
                const Icon = i.icon;
                return (
                  <NavLink key={i.to} to={i.to} end={i.end} onClick={onClose}
                    className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-navy text-white' : 'text-ink-soft hover:bg-gray-100'}`}>
                    <Icon size={18} />{i.label}
                  </NavLink>
                );
              })}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
