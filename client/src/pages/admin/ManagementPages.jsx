import CrudPage from '../../components/CrudPage.jsx';
import { Badge } from '../../components/ui/index.js';
import { DAY_NAMES, fmtDate } from '../../utils/format.js';

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: n, label: `Semester ${n}` }));
const academic = { optionsUrl: '/admin/departments', optionFilter: (d) => d.type === 'academic', optionLabel: (d) => `${d.name} (${d.code})` };
const activeBadge = (r) => <Badge tone={r.isActive === false ? 'red' : 'green'}>{r.isActive === false ? 'Inactive' : 'Active'}</Badge>;

export function AdminStudents() {
  return (
    <CrudPage title="Students" subtitle="Create and manage student accounts and enrolment" noun="student" endpoint="/admin/students"
      searchText={(r) => `${r.name} ${r.email} ${r.rollNumber} ${r.department?.name}`}
      columns={[
        { key: 'roll', label: 'Roll no.', render: (r) => <span className="font-mono text-xs">{r.rollNumber}</span> },
        { key: 'name', label: 'Student', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-ink-muted">{r.email}</p></div> },
        { key: 'dept', label: 'Department', className: 'hidden md:table-cell', render: (r) => r.department?.code },
        { key: 'sem', label: 'Sem', render: (r) => r.semester },
        { key: 'subs', label: 'Subjects', className: 'hidden lg:table-cell', render: (r) => r.subjectCount },
        { key: 'active', label: 'Status', className: 'hidden sm:table-cell', render: activeBadge },
      ]}
      fields={[
        { name: 'name', label: 'Full name', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'rollNumber', label: 'Roll number', required: true },
        { name: 'phone', label: 'Phone' },
        { name: 'department', label: 'Department', type: 'select', required: true, get: (r) => r.department?._id, ...academic },
        { name: 'semester', label: 'Semester', type: 'select', required: true, options: SEMESTERS },
        { name: 'section', label: 'Section', default: 'A' },
        { name: 'password', label: 'Password', type: 'password', omitEmpty: true, hint: 'Leave blank to use the default (Welcome@123)', editHint: 'Leave blank to keep the current password' },
        { name: 'isActive', label: 'Account status', type: 'select', editOnly: true, placeholder: null, options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }], get: (r) => String(r.isActive !== false) },
      ]} />
  );
}

export function AdminFaculty() {
  return (
    <CrudPage title="Faculty" subtitle="Create and manage faculty accounts" noun="faculty member" endpoint="/admin/faculty"
      searchText={(r) => `${r.name} ${r.email} ${r.employeeId} ${r.department?.name}`}
      columns={[
        { key: 'emp', label: 'Employee ID', render: (r) => <span className="font-mono text-xs">{r.employeeId}</span> },
        { key: 'name', label: 'Name', render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-ink-muted">{r.email}</p></div> },
        { key: 'dept', label: 'Department', className: 'hidden md:table-cell', render: (r) => r.department?.code },
        { key: 'des', label: 'Designation', className: 'hidden lg:table-cell', render: (r) => r.designation },
        { key: 'active', label: 'Status', className: 'hidden sm:table-cell', render: activeBadge },
      ]}
      fields={[
        { name: 'name', label: 'Full name', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'employeeId', label: 'Employee ID', required: true },
        { name: 'phone', label: 'Phone' },
        { name: 'department', label: 'Department', type: 'select', required: true, get: (r) => r.department?._id, ...academic },
        { name: 'designation', label: 'Designation', default: 'Assistant Professor' },
        { name: 'password', label: 'Password', type: 'password', omitEmpty: true, hint: 'Leave blank to use the default (Welcome@123)', editHint: 'Leave blank to keep the current password' },
        { name: 'isActive', label: 'Account status', type: 'select', editOnly: true, placeholder: null, options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }], get: (r) => String(r.isActive !== false) },
      ]} />
  );
}

export function AdminDepartments() {
  return (
    <CrudPage title="Departments" subtitle="Academic departments hold students and subjects. Support departments receive complaints." noun="department" endpoint="/admin/departments"
      searchText={(r) => `${r.name} ${r.code} ${r.type}`}
      columns={[
        { key: 'code', label: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', label: 'Name', render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'type', label: 'Type', render: (r) => <Badge tone={r.type === 'academic' ? 'blue' : 'grey'}>{r.type === 'academic' ? 'Academic' : 'Support'}</Badge> },
        { key: 'desc', label: 'Description', className: 'hidden md:table-cell', render: (r) => r.description || '-' },
      ]}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'code', label: 'Code', required: true, hint: 'Short code, e.g. MCA' },
        { name: 'type', label: 'Type', type: 'select', required: true, placeholder: null, default: 'academic', options: [{ value: 'academic', label: 'Academic' }, { value: 'support', label: 'Support (complaints)' }] },
        { name: 'description', label: 'Description', type: 'textarea', wide: true },
      ]} />
  );
}

export function AdminSubjects() {
  return (
    <CrudPage title="Subjects" subtitle="Create subjects, assign faculty and set the semester dates used for attendance planning" noun="subject" endpoint="/admin/subjects"
      searchText={(r) => `${r.name} ${r.code} ${r.faculty?.user?.name || ''} ${r.department?.name}`}
      columns={[
        { key: 'code', label: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', label: 'Subject', render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'dept', label: 'Dept', className: 'hidden md:table-cell', render: (r) => `${r.department?.code} · Sem ${r.semester}` },
        { key: 'fac', label: 'Faculty', render: (r) => r.faculty?.user?.name || <Badge tone="orange">Unassigned</Badge> },
        { key: 'end', label: 'Semester ends', className: 'hidden lg:table-cell', render: (r) => fmtDate(r.semesterEndDate) },
      ]}
      fields={[
        { name: 'name', label: 'Subject name', required: true },
        { name: 'code', label: 'Subject code', required: true },
        { name: 'department', label: 'Department', type: 'select', required: true, get: (r) => r.department?._id, ...academic },
        { name: 'semester', label: 'Semester', type: 'select', required: true, options: SEMESTERS },
        { name: 'faculty', label: 'Assigned faculty', type: 'select', placeholder: 'Unassigned', get: (r) => r.faculty?._id, optionsUrl: '/admin/faculty', optionLabel: (f) => `${f.name} (${f.employeeId})` },
        { name: 'credits', label: 'Credits', type: 'number', min: 0, max: 10, default: 3 },
        { name: 'semesterStartDate', label: 'Semester start', type: 'date', get: (r) => r.semesterStartDate?.slice(0, 10) },
        { name: 'semesterEndDate', label: 'Semester end', type: 'date', get: (r) => r.semesterEndDate?.slice(0, 10), hint: 'Used to count remaining lectures' },
      ]} />
  );
}

const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ value: d, label: DAY_NAMES[d] }));

export function AdminTimetable() {
  return (
    <CrudPage title="Timetable" subtitle="Weekly lecture slots. These drive today's classes and remaining-lecture planning." noun="class slot" endpoint="/admin/timetable"
      searchText={(r) => `${r.subject?.name} ${r.subject?.code} ${DAY_NAMES[r.day]} ${r.room}`}
      columns={[
        { key: 'day', label: 'Day', render: (r) => DAY_NAMES[r.day] },
        { key: 'time', label: 'Time', render: (r) => <span className="tabular-nums">{r.startTime} - {r.endTime}</span> },
        { key: 'sub', label: 'Subject', render: (r) => <div><p className="font-medium">{r.subject?.name}</p><p className="text-xs text-ink-muted">{r.subject?.code} · {r.subject?.department?.code} Sem {r.subject?.semester}</p></div> },
        { key: 'room', label: 'Room', className: 'hidden sm:table-cell', render: (r) => r.room || '-' },
      ]}
      fields={[
        { name: 'subject', label: 'Subject', type: 'select', required: true, wide: true, get: (r) => r.subject?._id, optionsUrl: '/admin/subjects', optionLabel: (s) => `${s.code} - ${s.name} (${s.department?.code} Sem ${s.semester})` },
        { name: 'day', label: 'Day', type: 'select', required: true, options: DAY_OPTIONS },
        { name: 'room', label: 'Room' },
        { name: 'startTime', label: 'Start time', type: 'time', required: true },
        { name: 'endTime', label: 'End time', type: 'time', required: true },
      ]} />
  );
}
