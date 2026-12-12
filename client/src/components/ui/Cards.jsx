import { attendanceColor } from './Badges.jsx';

export const Card = ({ title, action, children, className = '', pad = true }) => (
  <section className={`card ${className}`}>
    {(title || action) && (
      <header className="flex items-center justify-between gap-3 px-5 pt-4">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {action}
      </header>
    )}
    <div className={pad ? 'p-5' : ''}>{children}</div>
  </section>
);

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);

export const StatCard = ({ label, value, icon: Icon, hint, tone = 'grey' }) => {
  const tones = { grey: 'bg-gray-100 text-ink', green: 'bg-ok-soft text-ok', orange: 'bg-warn-soft text-warn', red: 'bg-danger-soft text-danger', blue: 'bg-brand-soft text-brand' };
  return (
    <div className="card p-5 transition-colors hover:border-gray-300">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-soft">{label}</p>
        {Icon && <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={18} /></span>}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
};

// threshold marks the required % on the bar
export const ProgressBar = ({ value, status, threshold = 75, height = 'h-2' }) => (
  <div className={`relative w-full rounded-full bg-gray-100 ${height}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <div className={`${height} rounded-full transition-all ${attendanceColor(status)}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    {threshold && <span className="absolute -top-0.5 h-3 w-px bg-ink-muted/70" style={{ left: `${threshold}%` }} title={`${threshold}% required`} />}
  </div>
);
