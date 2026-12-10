# TDL Group – Employee Attendance Management System (Version 1)

A production-ready Employee Attendance Management System built for **TDL Group of Companies**. Operating from a desktop PC with an attached USB webcam (or over HTTPS on Vercel), employees sign in with individual credentials, verify their identity via live webcam capture, and log their attendance with server-synchronized IST timestamps. Administrators have real-time monitoring, working-hours tracking, secure attendance photograph inspection streamed from Google Drive, employee account management, and one-click Excel (`.xlsx`) and PDF report exports.

---

## 1. System Architecture & Tech Stack

### Frontend (`frontend/`)
- **Framework**: React.js 19 with Vite 8
- **Styling**: Tailwind CSS v4 with TDL Navy & Gold corporate theme (`#0B1B36`, `#D4A93A`, `#1E3A8A`) and custom TDL logo (`frontend/public/tdl-logo.png`)
- **Routing**: React Router v7 with protected routes and role-based route guards (`AppLayout.jsx`)
- **API Client**: Axios (`src/services/api.js`) with `VITE_API_URL` support, JWT Bearer token request interceptor, and automatic `401` session expiration handling
- **Authenticated Media Streaming**: `SecureImage.jsx` and `Avatar.jsx` fetch protected binary image streams via Axios with Bearer auth and render safe object URLs
- **Webcam Integration**: Browser `MediaDevices` API (`useWebcam.js` & `CameraModal.jsx`) with live camera preview, face positioning frame, capture review/retake, and automatic hardware stream release
- **Icons**: Lucide React

### Backend (`backend/`)
- **Runtime**: Node.js (`v20.6+` / `v24`, ES Modules)
- **Web Framework**: Express.js 5 with modular feature architecture (`auth`, `employees`, `attendance`, `reports`)
- **Database**: PostgreSQL (Supabase transaction pooler) via `pg` with SSL/TLS CA verification (`supabase-ca.crt` file path or inline PEM string)
- **File Uploads**: Multer with `memoryStorage` (in-memory buffers only, max 10 MB locally / 4 MB recommended on Vercel)
- **Image Processing**: Sharp for magic-byte validation (`JPEG`, `PNG`, `WebP`), EXIF orientation normalization, square `256×256` cropping for profile photos, `640×480` resizing for webcam captures, and WebP compression
- **Cloud Storage**: Google Drive REST API (`OAuth 2.0` refresh token or `Service Account`) with private folder storage, secure backend proxy streaming (`X-Content-Type-Options: nosniff`, `Cache-Control: private`), and automatic Trash cleanup on replacement/deletion/failure
- **Authentication**: JWT (`jsonwebtoken`) with `24h` default TTL, supporting `Authorization: Bearer <token>` and `?token=` query parameter for authenticated streams
- **Password Hashing**: `bcryptjs` (with `argon2` verification compatibility)
- **Validation & Security**: `zod` schemas, `helmet`, normalized multi-origin `cors`, and `audit_logs` tracking
- **Reporting**: `exceljs` for formatted `.xlsx` spreadsheets and `pdfkit` for branded A4 `.pdf` reports
- **Timezone**: `Asia/Kolkata` (IST, UTC+05:30) enforced on the server for all dates and timestamps

---

## 2. Roles & Permissions

| Feature | Employee | Administrator |
|---|:---:|:---:|
| Secure Login & Session Management | ✅ | ✅ |
| Personal Dashboard & Live Digital Clock | ✅ | — |
| Mark Check-In via Live Webcam Capture | ✅ | — |
| Mark Check-Out via Live Webcam Capture | ✅ | — |
| View Personal Monthly Attendance History & Working Hours | ✅ | — |
| Change / Upload Profile Photo (Webcam or File) | ✅ | ✅ |
| View Company-Wide Attendance Dashboard & Live IST Header Clock | — | ✅ |
| Real-Time Attendance Statistics (5 Stat Cards) | — | ✅ |
| View Calculated Working Hours in Daily Attendance Feed | — | ✅ |
| View Employee Check-In / Check-Out Photographs | — | ✅ |
| Correct Attendance Timestamps / Status (with Audit Reason) | — | ✅ |
| Employee Management (Add, Edit, Reset Password, Activate/Deactivate, Delete) | — | ✅ |
| Download Formatted Excel Reports (`.xlsx`) | — | ✅ |
| Download Branded PDF Reports (`.pdf`) | — | ✅ |
| Audit Logging for Admin Actions | — | ✅ |

---

## 3. Database Schema

Managed via [backend/src/database/migrations/001_initial_attendance_system.sql](backend/src/database/migrations/001_initial_attendance_system.sql) with foreign keys, check constraints, indexes, and daily uniqueness enforcement.

### Tables

#### `admins`
- `id` (`SERIAL PRIMARY KEY`)
- `username` (`TEXT UNIQUE NOT NULL`)
- `password_hash` (`TEXT NOT NULL`)
- `role` (`TEXT NOT NULL DEFAULT 'admin'`)
- `created_at` (`TIMESTAMPTZ NOT NULL DEFAULT now()`)

#### `employees`
- `id` (`SERIAL`)
- `employee_id` (`TEXT PRIMARY KEY`) – alphanumeric ID (3–20 chars, e.g. `TDL001`)
- `name` / `full_name` (`TEXT`)
- `email` (`TEXT`)
- `password_hash` (`TEXT`)
- `role` (`TEXT NOT NULL DEFAULT 'employee'`) – `'admin'` or `'employee'`
- `photo_drive_file_id` (`TEXT`) – Google Drive File ID for profile photograph
- `account_status` / `employment_status` (`TEXT NOT NULL DEFAULT 'active'`) – `'active'` or `'inactive'`
- `branch` (`TEXT DEFAULT 'TDL Group'`)
- `company` (`TEXT DEFAULT 'TDL Group of Companies'`)
- `employment_type` (`TEXT NOT NULL DEFAULT 'full_time'`)
- `fixed_salary` (`NUMERIC NOT NULL DEFAULT 0`)
- `created_at`, `updated_at` (`TIMESTAMPTZ NOT NULL DEFAULT now()`)

#### `users` *(HRMS auth compatibility table)*
- `employee_id` (`TEXT PRIMARY KEY REFERENCES employees(employee_id) ON DELETE CASCADE`)
- `email` (`TEXT NOT NULL`)
- `password_hash` (`TEXT NOT NULL`)
- `is_active` (`BOOLEAN NOT NULL DEFAULT true`)
- `created_at`, `updated_at` (`TIMESTAMPTZ NOT NULL DEFAULT now()`)

#### `attendance`
- `id` (`BIGSERIAL`)
- `employee_id` (`TEXT NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE`)
- `attendance_date` (`DATE NOT NULL`)
- `check_in` (`TIME`), `check_in_timestamp` (`TIMESTAMPTZ`), `check_in_photo_reference` (`TEXT`)
- `check_out` (`TIME`), `check_out_timestamp` (`TIMESTAMPTZ`), `check_out_photo_reference` (`TEXT`)
- `working_hours` (`NUMERIC(4,2)`) – computed on check-out and admin corrections
- `status` (`TEXT NOT NULL DEFAULT 'present'`) – `'present'`, `'absent'`, `'incomplete'`, `'checked_out'`, `'on_duty'`, `'half_day'`, `'approved_leave'`, `'holiday'`, `'weekly_off'`
- `source` (`TEXT NOT NULL DEFAULT 'webcam'`) – `'excel'`, `'biometric'`, `'leave'`, `'manual'`, `'webcam'`
- `remarks` (`TEXT`)
- `is_corrected` (`BOOLEAN NOT NULL DEFAULT false`)
- `correction_reason` (`TEXT`), `corrected_by` (`TEXT`), `corrected_at` (`TIMESTAMPTZ`)
- `created_at`, `updated_at` (`TIMESTAMPTZ NOT NULL DEFAULT now()`)
- **Constraint**: `PRIMARY KEY (employee_id, attendance_date)` enforces strictly **one attendance record per employee per working day**.

#### `audit_logs`
- `id` (`BIGSERIAL PRIMARY KEY`)
- `admin_id` (`TEXT`)
- `employee_id` (`TEXT`)
- `action` (`TEXT NOT NULL`)
- `previous_value` (`JSONB`)
- `updated_value` (`JSONB`)
- `created_at` (`TIMESTAMPTZ NOT NULL DEFAULT now()`)

---

## 4. API Endpoints

### Health Check
- `GET /api/health` *(Public)*: Returns API status, system label, current IST date, and IST time.

### Authentication (`/api/auth`)
- `POST /api/auth/login` *(Public)*: Authenticates admin or employee (`{ identifier, password }`), returns JWT token & user profile.
- `GET /api/auth/me` *(Authenticated)*: Validates current JWT and returns up-to-date user details.
- `POST /api/auth/logout` *(Authenticated)*: Logout acknowledgment endpoint.

### Employees (`/api/employees`)
- `GET /api/employees` *(Admin)*: List all employees.
- `POST /api/employees` *(Admin)*: Create employee account with hashed password.
- `GET /api/employees/:id` *(Authenticated)*: Retrieve single employee details.
- `PUT /api/employees/:id` *(Admin)*: Update employee name, email, role, or `account_status`.
- `PUT /api/employees/:id/password` *(Admin)*: Reset employee password.
- `DELETE /api/employees/:id` *(Admin)*: Delete employee and move associated Drive profile photo to Trash.
- `POST /api/employees/:id/photo` *(Admin or Self)*: Validate, crop to `256×256` WebP, upload to Google Drive, and trash previous photo.
- `GET /api/employees/:id/photo` *(Authenticated)*: Stream employee profile photo binary (`image/webp`).
- `GET /api/employees/me/photo` *(Authenticated)*: Stream logged-in employee's own profile photo.

### Attendance (`/api/attendance`)
- `GET /api/attendance/today` *(Employee)*: Returns today's IST status (`hasCheckedIn`, `hasCheckedOut`, `status`, timestamps).
- `POST /api/attendance/check-in` *(Employee)*: Validates webcam photo, saves server IST timestamp & Drive photo reference (`409` on duplicate).
- `POST /api/attendance/check-out` *(Employee)*: Validates prior check-in, saves check-out photo, updates `working_hours` & status to `checked_out` (`409` on duplicate).
- `GET /api/attendance/history` *(Employee)*: Personal attendance history with optional `month` & `year` filters and summary counts.
- `GET /api/attendance/stats/today` *(Admin)*: Today's counts (`totalEmployees`, `presentToday`, `absentToday`, `checkedOutToday`, `incompleteToday`).
- `GET /api/attendance/all` *(Admin)*: Query all attendance records filtered by `date`, `startDate`, `endDate`, `employee_id`, or `status`.
- `GET /api/attendance/:id/photo/:type` *(Admin or Self)*: Stream `check-in` or `check-out` webcam photograph from Google Drive.
- `PUT /api/attendance/:id/correct` *(Admin)*: Correct status, times, or remarks, recalculate `working_hours`, and record an audit log entry.

### Reports (`/api/reports`)
- `GET /api/reports/attendance` *(Admin)*: Filtered attendance records and summary metrics in JSON.
- `GET /api/reports/export/excel` *(Admin)*: Download styled `.xlsx` report.
- `GET /api/reports/export/pdf` *(Admin)*: Download branded A4 `.pdf` report.

---

## 5. Environment Configuration

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Description |
|---|---|
| `PORT` | Backend HTTP port (default `5000`) |
| `NODE_ENV` | `development`, `production`, or `test` |
| `FRONTEND_URL` | Allowed frontend origin(s), comma-separated (e.g. `http://localhost:5173` or `https://tdl-attendance.vercel.app`) |
| `DATABASE_URL` | PostgreSQL connection string (Supabase Transaction Pooler port `6543` recommended) |
| `DATABASE_SSL` | `true`, `no-verify`, or `false` |
| `DATABASE_SSL_CA` | Path to CA cert (`./supabase-ca.crt`) or inline PEM certificate text (for Vercel) |
| `PG_POOL_MAX` | Maximum PostgreSQL pool connections (default `10`) |
| `JWT_SECRET` | Secret key for signing JWTs (min 16 characters) |
| `ACCESS_TOKEN_TTL` | JWT expiration duration (default `24h`) |
| `GOOGLE_DRIVE_AUTH` | `oauth`, `service_account`, or `none` |
| `GOOGLE_DRIVE_FOLDER_ID` | Private Google Drive folder ID for storing photos |
| `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET` / `GOOGLE_OAUTH_REFRESH_TOKEN` | Required when `GOOGLE_DRIVE_AUTH=oauth` |
| `GOOGLE_SERVICE_ACCOUNT_KEY` / `GOOGLE_SERVICE_ACCOUNT_KEY_FILE` | Required when `GOOGLE_DRIVE_AUTH=service_account` |
| `UPLOAD_MAX_MB` | Upload size limit in MB (default `10`; use `4` on Vercel) |

Frontend optional env var (for separate-origin production builds):
- `VITE_API_URL` – Full backend `/api` base URL (defaults to `/api` locally via Vite proxy).

---

## 6. Default Seeded Credentials & Admin Setup

Running `npm run seed` configures the following starter accounts:

| Portal | Username / Employee ID | Password | Role / Name |
|---|---|---|---|
| **Admin Portal** | `admin` | `TDLadmin@2026` | Administrator |
| **Employee 1** | `TDL001` | `TDLarun@123` | Arun Kumar |
| **Employee 2** | `TDL002` | `TDLdivya@123` | Divya Sharma |
| **Employee 3** | `TDL003` | `TDLkarthik@123` | Karthik Raja |
| **Employee 4** | `TDL004` | `TDLsneha@123` | Sneha Reddy |
| **Employee 5** | `TDL005` | `TDLvijay@123` | Vijay Anand |

### Creating Custom or Multiple Admin Accounts
Use the interactive admin setup script from the project root to create new admin logins or update an existing admin's password:

```powershell
npm run setup:admin
# or specify a username directly:
npm run setup:admin -- --username superadmin
```

---

## 7. Local Installation & Running

### Prerequisites
- Node.js `v20.6+`
- PostgreSQL database (Supabase or local PostgreSQL)

### Setup & Run
1. Install dependencies in both packages:
   ```powershell
   npm --prefix backend install
   npm --prefix frontend install
   ```
2. Configure `backend/.env` (and `backend/supabase-ca.crt` if using Supabase SSL).
3. Run migrations and seed initial data from the repository root:
   ```powershell
   npm run migrate
   npm run seed
   ```
4. Launch both Backend (`http://localhost:5000`) and Frontend (`http://localhost:5173`) together:
   ```powershell
   npm run dev
   ```

Other root scripts available in `package.json`:
- `npm run dev:backend` – Start only the backend server
- `npm run dev:frontend` – Start only the Vite dev server
- `npm run build` – Build the frontend production bundle (`frontend/dist`)
- `npm run setup:admin` – Create or update administrator credentials

### Running Automated Integration Tests
With the backend server running on port `5000`:
```powershell
cd backend
node test_integration.mjs
```
Executes 17 end-to-end tests covering health check, admin/employee auth, employee CRUD, Google Drive profile photo upload & streaming, check-in/check-out webcam processing, duplicate blocking, history, admin stats, Excel/PDF exports, audit-logged corrections, and cleanup.

---

## 8. Vercel Deployment (Two-Project Setup)

This repository is pre-configured for deploying Backend and Frontend as two separate Vercel projects:

1. **Backend Project** (`Root Directory`: `backend`, `Framework Preset`: `Other`)
   - Uses [backend/api/index.js](backend/api/index.js) and [backend/vercel.json](backend/vercel.json) (`bom1` region, 60s timeout).
   - Set all `backend/.env` variables in Vercel Environment Variables (`NODE_ENV=production`, `DATABASE_SSL=true`, `UPLOAD_MAX_MB=4`, and paste the full PEM certificate text into `DATABASE_SSL_CA`).
2. **Frontend Project** (`Root Directory`: `frontend`, `Framework Preset`: `Vite`)
   - Uses [frontend/vercel.json](frontend/vercel.json) for SPA routing and `Permissions-Policy: camera=(self)` so webcam capture works over HTTPS.
   - Set `VITE_API_URL=https://<your-backend-project>.vercel.app/api`.
3. **CORS Link**:
   - Set `FRONTEND_URL=https://<your-frontend-project>.vercel.app` in the Backend Vercel project and redeploy the backend.
