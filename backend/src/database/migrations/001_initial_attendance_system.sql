-- TDL Group - Movie Makers Employee Attendance Management System Migration

-- 1. ADMINS TABLE
CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. EMPLOYEES TABLE (Standalone-safe + compatible with existing HRMS tables)
CREATE TABLE IF NOT EXISTS employees (
  id SERIAL,
  employee_id TEXT PRIMARY KEY,
  name TEXT,
  full_name TEXT,
  email TEXT,
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'employee',
  photo_drive_file_id TEXT,
  account_status TEXT NOT NULL DEFAULT 'active',
  employment_status TEXT NOT NULL DEFAULT 'active',
  branch TEXT DEFAULT 'Movie Makers',
  company TEXT DEFAULT 'TDL Group of Companies',
  employment_type TEXT NOT NULL DEFAULT 'full_time',
  fixed_salary NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE employees ADD COLUMN IF NOT EXISTS id SERIAL;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'employee';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS photo_drive_file_id TEXT;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'active';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS employment_status TEXT DEFAULT 'active';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS branch TEXT DEFAULT 'Movie Makers';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS company TEXT DEFAULT 'TDL Group of Companies';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS employment_type TEXT DEFAULT 'full_time';
ALTER TABLE employees ADD COLUMN IF NOT EXISTS fixed_salary NUMERIC DEFAULT 0;

-- Optional users table used for compatibility with HRMS auth queries
CREATE TABLE IF NOT EXISTS users (
  employee_id TEXT PRIMARY KEY REFERENCES employees(employee_id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Allow flexible employee ID formats
ALTER TABLE employees DROP CONSTRAINT IF EXISTS employees_employee_id_check;
ALTER TABLE employees ADD CONSTRAINT employees_employee_id_check CHECK (employee_id ~ '^[A-Za-z0-9_-]{3,20}$');

-- Allow alphanumeric branch names (e.g. "Movie Makers")
ALTER TABLE employees DROP CONSTRAINT IF EXISTS employees_branch_check;
ALTER TABLE employees ADD CONSTRAINT employees_branch_check CHECK (branch IS NULL OR branch ~ '^[A-Za-z0-9][A-Za-z0-9 .-]{0,59}$');

-- Drop strict employee details check if it exists so we can add lightweight employee accounts
ALTER TABLE employees DROP CONSTRAINT IF EXISTS employees_required_details;

-- Sync name/full_name and account_status/employment_status if migrating an existing DB
UPDATE employees SET name = full_name WHERE name IS NULL AND full_name IS NOT NULL;
UPDATE employees SET full_name = name WHERE full_name IS NULL AND name IS NOT NULL;
UPDATE employees SET account_status = employment_status WHERE account_status IS NULL AND employment_status IS NOT NULL;

-- 3. ATTENDANCE TABLE
CREATE TABLE IF NOT EXISTS attendance (
  id BIGSERIAL,
  employee_id TEXT NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE,
  attendance_date DATE NOT NULL,
  check_in TIME,
  check_in_timestamp TIMESTAMPTZ,
  check_in_photo_reference TEXT,
  check_out TIME,
  check_out_timestamp TIMESTAMPTZ,
  check_out_photo_reference TEXT,
  working_hours NUMERIC(4,2),
  status TEXT NOT NULL DEFAULT 'present',
  source TEXT NOT NULL DEFAULT 'webcam',
  remarks TEXT,
  is_corrected BOOLEAN NOT NULL DEFAULT false,
  correction_reason TEXT,
  corrected_by TEXT,
  corrected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (employee_id, attendance_date)
);

ALTER TABLE attendance ADD COLUMN IF NOT EXISTS id BIGSERIAL;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in TIME;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_timestamp TIMESTAMPTZ;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_photo_reference TEXT;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out TIME;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out_timestamp TIMESTAMPTZ;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out_photo_reference TEXT;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS working_hours NUMERIC(4,2);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'webcam';
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS is_corrected BOOLEAN DEFAULT false;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS correction_reason TEXT;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS corrected_by TEXT;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS corrected_at TIMESTAMPTZ;

-- Ensure source column allows 'webcam'
ALTER TABLE attendance ALTER COLUMN source SET DEFAULT 'webcam';
ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_source_check;
ALTER TABLE attendance ADD CONSTRAINT attendance_source_check CHECK (source IN ('excel', 'biometric', 'leave', 'manual', 'webcam'));

-- Update status check constraint to include all required attendance statuses
ALTER TABLE attendance DROP CONSTRAINT IF EXISTS attendance_status_check;
ALTER TABLE attendance ADD CONSTRAINT attendance_status_check CHECK (
  status IN ('present', 'absent', 'incomplete', 'checked_out', 'on_duty', 'half_day', 'approved_leave', 'holiday', 'weekly_off')
);

-- Ensure index on attendance date and employee_id
CREATE INDEX IF NOT EXISTS attendance_date_idx ON attendance (attendance_date);
CREATE INDEX IF NOT EXISTS attendance_employee_idx ON attendance (employee_id);

-- 4. AUDIT_LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  admin_id TEXT,
  employee_id TEXT,
  action TEXT NOT NULL,
  previous_value JSONB,
  updated_value JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS admin_id TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS employee_id TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS previous_value JSONB;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS updated_value JSONB;

CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_employee_idx ON audit_logs (employee_id);
