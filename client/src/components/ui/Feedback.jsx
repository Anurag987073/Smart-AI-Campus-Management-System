import { Loader2, Inbox, AlertCircle } from 'lucide-react';

export const Spinner = ({ label = 'Loading...' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-soft"><Loader2 size={18} className="animate-spin" />{label}</div>
);

export const EmptyState = ({ title = 'Nothing here yet', hint, action, icon: Icon = Inbox }) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-ink-muted"><Icon size={22} /></span>
    <p className="text-sm font-medium text-ink">{title}</p>
    {hint && <p className="mt-1 max-w-xs text-sm text-ink-soft">{hint}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="flex items-center gap-3 rounded-xl border border-danger/20 bg-danger-soft p-4 text-sm text-danger">
    <AlertCircle size={18} className="shrink-0" />
    <span className="flex-1">{message}</span>
    {onRetry && <button className="font-medium underline" onClick={onRetry}>Retry</button>}
  </div>
);

// Wrap page content: shows spinner / error, then children
export const Async = ({ state, children }) => {
  if (state.loading && !state.data) return <Spinner />;
  if (state.error) return <ErrorBox message={state.error} onRetry={state.reload} />;
  return children(state.data);
};
