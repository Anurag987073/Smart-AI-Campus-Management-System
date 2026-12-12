const TONES = {
  green: 'bg-ok-soft text-ok',
  blue: 'bg-brand-soft text-brand',
  orange: 'bg-warn-soft text-warn',
  red: 'bg-danger-soft text-danger',
  grey: 'bg-gray-100 text-ink-soft',
  navy: 'bg-navy text-white',
};

export const Badge = ({ tone = 'grey', children, className = '' }) => (
  <span className={`badge ${TONES[tone]} ${className}`}>{children}</span>
);

const COMPLAINT_TONE = { Submitted: 'blue', Pending: 'orange', Assigned: 'blue', 'In Progress': 'orange', Resolved: 'green', Rejected: 'red', Reopened: 'red' };
export const StatusBadge = ({ status }) => <Badge tone={COMPLAINT_TONE[status] || 'grey'}>{status}</Badge>;

const PRIORITY_TONE = { Low: 'grey', Medium: 'blue', High: 'orange', Urgent: 'red' };
export const PriorityBadge = ({ priority }) => <Badge tone={PRIORITY_TONE[priority] || 'grey'}>{priority}</Badge>;

const ATT = {
  safe: ['green', 'Safe'], good: ['blue', 'Good'], warning: ['orange', 'Warning'], critical: ['red', 'Critical'], 'no-data': ['grey', 'No data'],
};
export const AttendanceBadge = ({ status }) => {
  const [tone, label] = ATT[status] || ATT['no-data'];
  return <Badge tone={tone}>{label}</Badge>;
};
export const attendanceColor = (status) => ({ safe: 'bg-ok', good: 'bg-brand', warning: 'bg-warn', critical: 'bg-danger' }[status] || 'bg-gray-300');
