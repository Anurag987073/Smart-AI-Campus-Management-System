import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ProtectedRoute, { RoleRedirect } from './routes/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { Spinner } from './components/ui/index.js';

import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import NotFound from './pages/NotFound.jsx';
import Profile from './pages/shared/Profile.jsx';
import Settings from './pages/shared/Settings.jsx';
import Announcements from './pages/shared/Announcements.jsx';

import StudentDashboard from './pages/student/Dashboard.jsx';
import StudentAttendance from './pages/student/Attendance.jsx';
import SmartAttendance from './pages/student/SmartAttendance.jsx';
import StudentComplaints from './pages/student/Complaints.jsx';
import StudentTimetable from './pages/student/Timetable.jsx';
import StudentAssignments from './pages/student/Assignments.jsx';
import Assistant from './pages/student/Assistant.jsx';

import FacultyDashboard from './pages/faculty/Dashboard.jsx';
import FacultyAttendance from './pages/faculty/Attendance.jsx';
import FacultyStudents from './pages/faculty/Students.jsx';
import FacultyComplaints from './pages/faculty/Complaints.jsx';
import FacultyTimetable from './pages/faculty/Timetable.jsx';
import FacultyAssignments from './pages/faculty/Assignments.jsx';

import AdminDashboard from './pages/admin/Dashboard.jsx';
import { AdminStudents, AdminFaculty, AdminDepartments, AdminSubjects, AdminTimetable } from './pages/admin/ManagementPages.jsx';
import AdminComplaints from './pages/admin/Complaints.jsx';
import AttendanceReports from './pages/admin/AttendanceReports.jsx';

// "/" sends each signed-in user to their own role's dashboard
function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={user ? `/${user.role}` : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/" element={<Home />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  {/* shared by every role */}
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/announcements" element={<RoleRedirect to="announcements" />} />

                  <Route path="/student" element={<ProtectedRoute roles={['student']} />}>
                    <Route index element={<StudentDashboard />} />
                    <Route path="attendance" element={<StudentAttendance />} />
                    <Route path="smart-attendance" element={<SmartAttendance />} />
                    <Route path="complaints" element={<StudentComplaints />} />
                    <Route path="timetable" element={<StudentTimetable />} />
                    <Route path="assignments" element={<StudentAssignments />} />
                    <Route path="announcements" element={<Announcements />} />
                    <Route path="assistant" element={<Assistant />} />
                  </Route>

                  <Route path="/faculty" element={<ProtectedRoute roles={['faculty']} />}>
                    <Route index element={<FacultyDashboard />} />
                    <Route path="attendance" element={<FacultyAttendance />} />
                    <Route path="students" element={<FacultyStudents />} />
                    <Route path="complaints" element={<FacultyComplaints />} />
                    <Route path="timetable" element={<FacultyTimetable />} />
                    <Route path="assignments" element={<FacultyAssignments />} />
                    <Route path="announcements" element={<Announcements />} />
                  </Route>

                  <Route path="/admin" element={<ProtectedRoute roles={['admin']} />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="students" element={<AdminStudents />} />
                    <Route path="faculty" element={<AdminFaculty />} />
                    <Route path="departments" element={<AdminDepartments />} />
                    <Route path="subjects" element={<AdminSubjects />} />
                    <Route path="timetable" element={<AdminTimetable />} />
                    <Route path="attendance" element={<AttendanceReports />} />
                    <Route path="complaints" element={<AdminComplaints />} />
                    <Route path="announcements" element={<Announcements />} />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </ErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
