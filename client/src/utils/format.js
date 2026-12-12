export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-');
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
};
export const isoToday = () => new Date().toLocaleDateString('en-CA');
export const CATEGORIES = ['Classroom Issues', 'Electricity Issues', 'Internet and Wi-Fi Issues', 'Library Issues', 'Washroom Issues', 'Hostel Issues', 'Transportation Issues', 'Faculty-Related Issues', 'Other Issues'];
export const LOCATIONS = ['Main Building', 'Classroom Block A', 'Classroom Block B', 'Computer Lab', 'Library', 'Cafeteria', 'Auditorium', 'Boys Hostel', 'Girls Hostel', 'Sports Ground', 'Parking Area', 'Bus Stop', 'Other'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const STATUSES = ['Submitted', 'Pending', 'Assigned', 'In Progress', 'Resolved', 'Rejected', 'Reopened'];
