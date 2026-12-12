export const ROLES = { ADMIN: 'admin', FACULTY: 'faculty', STUDENT: 'student' };

export const CATEGORIES = [
  'Classroom Issues', 'Electricity Issues', 'Internet and Wi-Fi Issues', 'Library Issues',
  'Washroom Issues', 'Hostel Issues', 'Transportation Issues', 'Faculty-Related Issues', 'Other Issues',
];

export const STATUSES = ['Submitted', 'Pending', 'Assigned', 'In Progress', 'Resolved', 'Rejected', 'Reopened'];
export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const LOCATIONS = [
  'Main Building', 'Classroom Block A', 'Classroom Block B', 'Computer Lab', 'Library', 'Cafeteria',
  'Auditorium', 'Boys Hostel', 'Girls Hostel', 'Sports Ground', 'Parking Area', 'Bus Stop', 'Other',
];

// Non-academic departments that complaints get routed to
export const SUPPORT_DEPARTMENTS = [
  { name: 'IT Support', code: 'ITS' },
  { name: 'Maintenance', code: 'MNT' },
  { name: 'Library', code: 'LIB' },
  { name: 'Hostel Administration', code: 'HST' },
  { name: 'Transport', code: 'TRN' },
  { name: 'Academic Office', code: 'ACO' },
  { name: 'Administration', code: 'ADM' },
];

export const CATEGORY_DEPARTMENT = {
  'Classroom Issues': 'Maintenance',
  'Electricity Issues': 'Maintenance',
  'Internet and Wi-Fi Issues': 'IT Support',
  'Library Issues': 'Library',
  'Washroom Issues': 'Maintenance',
  'Hostel Issues': 'Hostel Administration',
  'Transportation Issues': 'Transport',
  'Faculty-Related Issues': 'Academic Office',
  'Other Issues': 'Administration',
};

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
