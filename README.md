# TDL Group – Employee Attendance Management System (Movie Makers)

A production-ready Employee Attendance Management System built for **TDL Group of Companies' Second Branch** (approx. 5–10 employees). Operating from a dedicated desktop PC with an attached USB webcam, employees sign in with individual credentials, verify their identity via live webcam capture, and log their attendance with server-synchronized IST timestamps. Administrators have complete real-time monitoring, attendance photograph inspection (streamed securely from Google Drive), employee account management, and one-click Excel (.xlsx) and PDF report exports.

---

## 1. System Architecture & Tech Stack

### Frontend
- **Framework**: React.js 19 with Vite 8
- **Styling**: Tailwind CSS v4 with corporate TDL Navy & Gold palette (`#0B1B36`, `#D4A93A`, `#1E3A8A`)
- **Routing**: React Router v7 with protected routes & role-based route guards
- **API Client**: Axios with automatic JWT Bearer token interceptor and session expiry handlers
- **Webcam Integration**: Browser MediaDevices API (`navigator.mediaDevices.getUserMedia`) with interactive live preview, face guide frame, capture confirmation, and automatic hardware stream release
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js (v20+ / v24)
- **Web Framework**: Express.js 5 with modular architecture
- **Database**: PostgreSQL (Supabase transaction pooler) with SSL CA certificate verification
- **File Uploads**: Multer with `memoryStorage`
- **Image Processing**: Sharp for magic byte detection, auto-orientation, square cropping, and WebP compression
- **Cloud Storage**: Google Drive REST API (OAuth 2.0 / Service Account) with private folder storage, secure streaming endpoints, and automatic file cleanup
- **Authentication**: JWT (JSON Web Tokens) with 24-hour TTL
- **Password Hashing**: bcrypt with argon2 fallback compatibility
- **Reporting**: ExcelJS for multi-sheet styled spreadsheets, PDFKit for branded vector documents
- **Timezone**: Strict Asia/Kolkata (IST, UTC+05:30) timestamps across all server records

---

## 2. Roles & Permissions

| Feature | Employee | Administrator |
|---|:---:|:---:|
| Secure Login & Session Management | ✅ | ✅ |
| Personal Dashboard & Live Digital Clock | ✅ | ✅ |
| Mark Check-In via Live Webcam Capture | ✅ | — |
| Mark Check-Out via Live Webcam Capture | ✅ | — |
| View Personal Monthly Attendance History | ✅ | — |
| Change / Upload Profile Photo (Webcam/File) | ✅ | ✅ |
| View Branch-Wide Attendance Dashboard | ❌ | ✅ |
| Real-Time Attendance Statistics (5 Stat Cards) | ❌ | ✅ |
| View Employee Attendance Photographs | ❌ | ✅ |
| Correct Attendance Timestamps / Status | ❌ | ✅ |
| Employee Management (Add, Edit, Reset Pass, Status) | ❌ | ✅ |
| Download Formatted Excel Reports (.xlsx) | ❌ | ✅ |
| Download Branded PDF Reports (.pdf) | ❌ | ✅ |
| View Audit Logs | ❌ | ✅ |

---

## 3. Database Schema

The system uses PostgreSQL with foreign keys, indexes, and unique constraints.

### Key Tables

#### `employees`
- `id` (SERIAL)
- `employee_id` (TEXT PRIMARY KEY) – e.g., `TDL001`, `TDL002`
- `name` / `full_name` (TEXT NOT NULL)
- `email` (TEXT)
- `password_hash` (TEXT NOT NULL)
- `role` (TEXT NOT NULL DEFAULT `'employee'`) – `'admin'` or `'employee'`
- `photo_drive_file_id` (TEXT) – Google Drive File ID for profile picture
- `account_status` (TEXT NOT NULL DEFAULT `'active'`) – `'active'` or `'inactive'`
- `branch` (TEXT DEFAULT `'Movie Makers'`)
- `company` (TEXT DEFAULT `'TDL Group of Companies'`)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### `attendance`
- `id` (BIGSERIAL)
- `employee_id` (TEXT NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE)
- `attendance_date` (DATE NOT NULL)
- `check_in_timestamp` (TIMESTAMPTZ)
- `check_in_photo_reference` (TEXT) – Google Drive File ID for check-in photograph
- `check_out_timestamp` (TIMESTAMPTZ)
- `check_out_photo_reference` (TEXT) – Google Drive File ID for check-out photograph
- `status` (TEXT CHECK in `'present'`, `'absent'`, `'incomplete'`, `'checked_out'`, etc.)
- `remarks` (TEXT)
- `is_corrected` (BOOLEAN DEFAULT false)
- `correction_reason` (TEXT)
- `corrected_by` (TEXT)
- `corrected_at` (TIMESTAMPTZ)
- `source` (TEXT DEFAULT `'webcam'`)
- `created_at`, `updated_at` (TIMESTAMPTZ)
- **Constraint**: `PRIMARY KEY (employee_id, attendance_date)` ensures strictly **one attendance record per employee per working day**.

#### `admins`
- `id` (SERIAL PRIMARY KEY)
- `username` (TEXT UNIQUE NOT NULL)
- `password_hash` (TEXT NOT NULL)
- `role` (TEXT NOT NULL DEFAULT `'admin'`)
- `created_at` (TIMESTAMPTZ)

#### `audit_logs`
- `id` (BIGSERIAL PRIMARY KEY)
- `admin_id` (TEXT)
- `employee_id` (TEXT)
- `action` (TEXT NOT NULL)
- `previous_value` (JSONB)
- `updated_value` (JSONB)
- `created_at` (TIMESTAMPTZ)

---

## 4. API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/login`: Authenticates employee or admin, returns JWT token & user profile
- `GET /api/auth/me`: Validates session and returns current authenticated user
- `POST /api/auth/logout`: Clears session

### Employees (`/api/employees`)
- `GET /api/employees`: List all employees (Admin only)
- `POST /api/employees`: Create employee account (Admin only)
- `GET /api/employees/:id`: Retrieve single employee profile
- `PUT /api/employees/:id`: Update employee details (Admin only)
- `PUT /api/employees/:id/password`: Reset employee password (Admin only)
- `DELETE /api/employees/:id`: Delete employee & trash Drive photos (Admin only)
- `POST /api/employees/:id/photo`: Upload/crop profile photo to Google Drive
- `GET /api/employees/:id/photo`: Stream profile photo binary with security headers
- `GET /api/employees/me/photo`: Stream own profile photo

### Attendance (`/api/attendance`)
- `GET /api/attendance/today`: Check today's status (`hasCheckedIn`, `hasCheckedOut`, status)
- `POST /api/attendance/check-in`: Process webcam photo & mark check-in (prevents duplicate)
- `POST /api/attendance/check-out`: Process webcam photo & mark check-out (requires check-in)
- `GET /api/attendance/history`: Personal attendance history & monthly stats
- `GET /api/attendance/stats/today`: Today's branch dashboard statistics (Admin only)
- `GET /api/attendance/all`: View all attendance records with filters (Admin only)
- `GET /api/attendance/:id/photo/:type`: Stream check-in or check-out photograph (Admin/Self)
- `PUT /api/attendance/:id/correct`: Modify attendance record with audit log (Admin only)

### Reports (`/api/reports`)
- `GET /api/reports/attendance`: Get filtered report records in JSON format (Admin only)
- `GET /api/reports/export/excel`: Download formatted Excel spreadsheet (.xlsx) (Admin only)
- `GET /api/reports/export/pdf`: Download corporate PDF report (.pdf) (Admin only)

---

## 5. Default Credentials

| Portal | Username / Employee ID | Password | Role |
|---|---|---|---|
| **Admin Portal** | `admin` | `TDLadmin@2026` | Administrator |
| **Employee 1** | `TDL001` | `TDLarun@123` | Arun Kumar |
| **Employee 2** | `TDL002` | `TDLdivya@123` | Divya Sharma |
| **Employee 3** | `TDL003` | `TDLkarthik@123` | Karthik Raja |
| **Employee 4** | `TDL004` | `TDLsneha@123` | Sneha Reddy |
| **Employee 5** | `TDL005` | `TDLvijay@123` | Vijay Anand |

---

## 6. Installation & Running Instructions

### Prerequisites
- Node.js v20.6+ or higher
- PostgreSQL database (Supabase or standard PostgreSQL instance)

### Backend Setup
```bash
cd backend
npm install
npm run migrate    # Applies database migrations
npm run seed       # Seeds admin & initial branch employees
npm start          # Starts server on http://localhost:5000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev        # Starts Vite dev server on http://localhost:5173 (or 5174)
```

### Running Automated Integration Tests
```bash
cd backend
node test_integration.mjs
```
All 17 end-to-end integration tests will run against the live API, testing authentication, webcam photo processing, Drive uploads, duplicate prevention, Excel export, PDF generation, and audit logging.
#   T D L _ A t t e n d a n c e 
 
 