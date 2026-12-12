# Smart AI Campus Management System

A full-stack MERN application that gives a college one place for **campus complaints**, **subject-wise attendance with a smart 75% calculator**, and **role-based dashboards** for Admin, Faculty and Students.

> **Status:** All 12 phases of the brief are implemented. The backend logic is unit-tested (attendance maths) and every file is syntax-checked, but the full app has not yet been run against a live MongoDB. Follow the Quick Start and report anything that breaks.

---

## 1. Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18 (Vite), Tailwind CSS, React Router, Axios, Lucide icons, Recharts |
| Backend | Node.js, Express, MongoDB + Mongoose, JWT, bcryptjs, Multer, express-validator, helmet |
| AI | OpenAI API (optional) with a built-in keyword fallback |

---

## 2. Quick start

Requirements: Node 18+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
# API
cd server
cp .env.example .env     # set JWT_SECRET (required) and MONGO_URI
npm install
npm run seed             # loads demo data - WIPES the database, development only
npm run dev              # http://localhost:5000/api/health

# Web app (second terminal)
cd client
npm install
npm run dev              # http://localhost:5173
```

### Demo accounts (created by `npm run seed`)

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | admin@campus.edu | Admin@123 | |
| Faculty | meera@campus.edu | Faculty@123 | also rahul@, anjali@, karan@campus.edu |
| Student | aarav@student.edu | Student@123 | attendance "Safe" |
| Student | sneha@student.edu | Student@123 | attendance "Warning" |
| Student | vikram@student.edu | Student@123 | attendance "Critical" |

---

## 3. Environment variables (`server/.env`)

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Signing key. The server refuses to start if it is missing or under 16 characters |
| `JWT_EXPIRES_IN` | no | Token lifetime (default `7d`) |
| `CLIENT_URL` | yes | Allowed CORS origin (default `http://localhost:5173`) |
| `OPENAI_API_KEY` | no | Enables AI classification and chat phrasing. Leave empty to use the keyword fallback |
| `OPENAI_MODEL` | no | Default `gpt-4o-mini` |
| `ATTENDANCE_REQUIRED` | no | Minimum attendance % (default 75) |
| `ATTENDANCE_SAFE` | no | At or above = "Safe" (default 85) |
| `ATTENDANCE_CRITICAL` | no | Below = "Critical" (default 65) |
| `APP_TIMEZONE` | no | Used to decide "today" (default `Asia/Kolkata`) |
| `DEFAULT_PASSWORD` | no | Password when an admin creates a user without one |
| `AUTH_RATE_LIMIT` | no | Login/register attempts per 15 min per IP (default 30) |

---

## 4. Features by role

**Student**
- Dashboard with overall attendance, subject-wise progress bars, today's classes, recent complaints and announcements
- **Smart Attendance:** maximum lectures you can miss, lectures required to reach 75%, remaining lectures this semester, a warning when 75% is no longer reachable, and a what-if planner
- Submit complaints with an image and live AI category suggestion, track them on a timeline, reopen unresolved ones, give feedback
- Timetable, assignments, announcements, notifications, and the **AI Campus Assistant**

**Faculty**
- Dashboard with assigned students/subjects, today's classes, students below 75%, assigned complaints
- Mark attendance per lecture slot. Editing a saved register requires a reason and is written to an audit history
- Update progress on assigned complaints, post announcements to their own classes, upload assignments
- Read-only view of their students. Faculty can only act on subjects assigned to them

**Admin**
- Dashboard with 8 summary cards and charts (attendance by subject, complaints by status and category, recent activity)
- Manage students, faculty, departments, subjects (including faculty assignment) and the timetable
- Complaint management: review the AI suggestion, assign a department and responsible staff, change status or priority, view insights (recurring issues, top locations, average resolution time)
- Attendance reports and complaint reports with CSV export, campus-wide announcements

---

## 5. Smart attendance maths

Implemented in `server/services/attendanceCalc.js`.

```
Percentage      = attended / conducted x 100
Maximum bunks   = floor(attended / 0.75 - conducted)                   (when >= 75%)
Required        = ceil((0.75 x conducted - attended) / 0.25)           (when < 75%)
```

- Integer arithmetic is used, so results are exact (no floating-point off-by-one such as `3 / 0.75 = 3.9999`).
- One `Attendance` document = one conducted lecture. Every figure is calculated from these real records, never hardcoded.
- **Remaining lectures** = timetable slots between today and the subject's semester end date, minus today's slots already marked.
- If the required lectures exceed the remaining ones, the student is told 75% can no longer be reached.
- Status bands: **Safe** (>= safe), **Good** (>= required), **Warning** (< required), **Critical** (< critical). All thresholds are configurable in `.env`.

Run the tests: `cd server && npm test` (14 cases).

---

## 6. Complaint lifecycle

`Submitted -> Pending -> Assigned -> In Progress -> Resolved`, plus `Rejected` and `Reopened`.

- Each complaint gets an automatic unique ID such as `CMP-2026-00001` (atomic counter, safe under concurrent submissions).
- Every status change is stored in a separate `ComplaintHistory` collection and shown as a timeline.
- Students can reopen resolved or rejected complaints (reason required) and leave a 1-5 star rating after resolution.
- Faculty can only update complaints assigned to them, and must add a comment. Admin comments are required for Resolved and Rejected.

### AI classification
On submission the server produces: category, priority, responsible department, a one-line summary and a suggested action.
- With `OPENAI_API_KEY` set, OpenAI is used. On any error, timeout or invalid output the **keyword fallback** is used, so the app never breaks.
- The suggestion is stored on the complaint and **must be reviewed by an admin**. Nothing is assigned automatically.
- The key stays on the server and is never sent to the browser.
- Example: *"The projector in our classroom is not working."* -> Classroom Issues, Medium, IT Support.

### AI Campus Assistant
`POST /api/ai/chat` answers questions about attendance, lectures to miss or attend, subjects below 75%, complaint status and announcements. Every query is scoped to the signed-in student's own id, so it cannot read anyone else's data. With an OpenAI key it only rephrases facts already fetched from MongoDB.

---

## 7. API overview

All routes are under `/api`. Everything except login, register and departments needs `Authorization: Bearer <token>`.

| Group | Endpoints |
|---|---|
| **Auth** | `POST /auth/login`, `POST /auth/register` (students only), `GET /auth/me`, `GET /auth/departments`, `PUT /auth/profile`, `PUT /auth/password` |
| **Admin** (admin only) | `GET /admin/dashboard` - CRUD on `/admin/students`, `/faculty`, `/departments`, `/subjects`, `/timetable` - `GET/POST/DELETE /admin/announcements` - `GET /admin/complaints`, `GET /admin/complaints/insights`, `GET/PUT /admin/complaints/:id` - `GET /admin/reports/attendance` and `/reports/complaints` (add `?format=csv` for attendance) |
| **Faculty** (faculty only) | `GET /faculty/dashboard`, `/students`, `/subjects`, `/timetable` - `GET/POST /faculty/attendance`, `GET /faculty/attendance/report` - `GET /faculty/complaints`, `GET/PUT /faculty/complaints/:id` - `GET/POST/DELETE /faculty/announcements` - `GET/POST/DELETE /faculty/assignments` |
| **Student** (student only) | `GET /student/dashboard`, `/profile`, `/attendance`, `/attendance/analysis`, `/timetable`, `/announcements`, `/assignments` - `POST/GET /student/complaints`, `GET /student/complaints/:id`, `PUT /student/complaints/:id/reopen`, `POST /student/complaints/:id/feedback` |
| **AI** | `POST /ai/classify-complaint`, `POST /ai/chat`, `GET /ai/chat/history` |
| **Notifications** | `GET /notifications`, `PUT /notifications/read-all`, `PUT /notifications/:id/read` |

---

## 8. Database models

`User`, `Student`, `Faculty`, `Department`, `Subject`, `Attendance`, `Timetable`, `Complaint`, `ComplaintHistory`, `Announcement`, `Assignment`, `Notification`, `ChatHistory`, plus a `Counter` for complaint IDs.

Key relationships (all via ObjectId):
- `Student.user -> User`, `Student.department -> Department`, `Student.enrolledSubjects[] -> Subject`
- `Faculty.user -> User`; `Subject.faculty -> Faculty` (this is how subjects are assigned)
- `Attendance.subject -> Subject`; `Attendance.records[].student -> Student`; `Attendance.history[]` holds the audit trail
- `Complaint.student -> Student`, `Complaint.department -> Department` (support department), `Complaint.assignedTo -> User`
- `ComplaintHistory.complaint -> Complaint`

Departments have a type: **academic** (holds students and subjects) or **support** (IT Support, Maintenance, Library... receives complaints).

---

## 9. Security

- Passwords hashed with bcrypt; JWT authentication; role middleware on every route group
- Ownership enforced inside database queries: students only read their own records, faculty only their assigned subjects
- Server-side validation (express-validator) plus Mongoose validation on all inputs
- helmet headers, CORS allow-list, login rate limiting, generic "Invalid email or password" message
- Uploads: type and size limits, random filenames
- CSV exports guard against spreadsheet formula injection
- Public registration can only create student accounts; admin and faculty accounts are created by an admin
- No secrets in the frontend

---

## 10. Project structure

```
campus-ms/
├── server/
│   ├── config/         database connection
│   ├── models/         14 Mongoose models
│   ├── controllers/    auth, admin, adminComplaint, faculty, student, ai, notification
│   ├── routes/         one router per role + ai + notifications
│   ├── middleware/     auth, validate, upload, rateLimit, errorHandler
│   ├── services/       attendanceCalc (pure), attendanceService, aiClassifier, chatService, complaintService
│   ├── utils/          constants, dates, csv, notify, profiles
│   ├── seed/           demo data
│   └── tests/          attendance tests
└── client/src/
    ├── api/            axios client
    ├── components/     layout, ui kit, charts, shared pieces, CrudPage
    ├── context/        auth, toast
    ├── pages/          auth, student, faculty, admin, shared
    ├── routes/         role guards
    └── utils/          navigation, formatting
```

---

## 11. Deployment

1. `cd client && npm run build` and serve `client/dist` from the same domain as the API (or proxy `/api` and `/uploads` to the server).
2. Set `NODE_ENV=production`, a strong `JWT_SECRET`, a managed MongoDB URI and the real `CLIENT_URL`.
3. Never run `npm run seed` against production data.
4. Put `server/uploads` on persistent storage, or switch Multer to S3 or Cloudinary.
5. Run the API behind HTTPS with a process manager such as PM2.

---

## 12. Troubleshooting

| Problem | Fix |
|---|---|
| Server exits with "JWT_SECRET is missing" | Set a long random `JWT_SECRET` in `server/.env` |
| "MongoDB connection failed" | Start MongoDB or correct `MONGO_URI` |
| Login works but pages show network errors | Check the API is on port 5000 and `CLIENT_URL` matches the frontend URL |
| Demo logins fail | Run `npm run seed` in `server/` |
| A student shows no attendance | The student needs subjects enrolled and the faculty must have marked attendance |
| Remaining lectures show "-" | The subject has no semester end date or no timetable slots |

---

## 13. Known limitations

- Not yet run end to end against a live database; expect small first-run fixes
- Holidays are not modelled, so remaining-lecture counts assume every timetable day is held
- Rate limiting is in memory (fine for one server instance; use Redis for several)
- Notifications are in-app only (no email or SMS)
- The JWT is kept in `localStorage`, which is simple but exposed if the site ever has an XSS bug
