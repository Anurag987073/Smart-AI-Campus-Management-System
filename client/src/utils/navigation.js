import { LayoutDashboard, CalendarCheck, Calculator, MessageSquareWarning, CalendarDays, FileText, Megaphone, UserCircle, Settings, Users, GraduationCap, Building2, BookOpen, Bot, ClipboardList } from 'lucide-react';

// One navigation model for all roles; only the visible items differ.
export const NAV = {
  student: [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/student/smart-attendance', label: 'Smart Attendance', icon: Calculator },
    { to: '/student/complaints', label: 'Complaints', icon: MessageSquareWarning },
    { to: '/student/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/student/assignments', label: 'Assignments', icon: FileText },
    { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/student/assistant', label: 'AI Assistant', icon: Bot },
    { to: '/profile', label: 'Profile', icon: UserCircle, bottom: true },
    { to: '/settings', label: 'Settings', icon: Settings, bottom: true },
  ],
  faculty: [
    { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/faculty/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/faculty/students', label: 'Students', icon: GraduationCap },
    { to: '/faculty/complaints', label: 'Complaints', icon: MessageSquareWarning },
    { to: '/faculty/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/faculty/assignments', label: 'Assignments', icon: FileText },
    { to: '/faculty/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/profile', label: 'Profile', icon: UserCircle, bottom: true },
    { to: '/settings', label: 'Settings', icon: Settings, bottom: true },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/students', label: 'Students', icon: GraduationCap },
    { to: '/admin/faculty', label: 'Faculty', icon: Users },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/subjects', label: 'Subjects', icon: BookOpen },
    { to: '/admin/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/admin/attendance', label: 'Attendance', icon: ClipboardList },
    { to: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
    { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/profile', label: 'Profile', icon: UserCircle, bottom: true },
    { to: '/settings', label: 'Settings', icon: Settings, bottom: true },
  ],
};

export const homePath = (role) => `/${role}`;
