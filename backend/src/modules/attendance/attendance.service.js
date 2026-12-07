import { Readable } from 'node:stream';
import { query, getClient } from '../../database/pool.js';
import { badRequest, notFound, conflict, forbidden } from '../../utils/AppError.js';
import { todayIST, nowTimeIST } from '../../utils/dates.js';
import {
  processAttendancePhoto,
  uploadFile,
  downloadFileStream,
  trashFile,
} from '../../services/drive.js';
import { logAudit } from '../../services/audit.js';

// Get today's attendance status for logged-in employee
export async function getTodayStatus(employeeId) {
  const dateStr = todayIST();
  const { rows } = await query(
    `SELECT id, employee_id, attendance_date, check_in_timestamp, check_in_photo_reference,
            check_out_timestamp, check_out_photo_reference, check_in, check_out, status, remarks
     FROM attendance
     WHERE employee_id = $1 AND attendance_date = $2`,
    [employeeId, dateStr]
  );

  if (!rows.length) {
    return {
      date: dateStr,
      hasCheckedIn: false,
      hasCheckedOut: false,
      status: 'Absent',
      check_in_time: null,
      check_out_time: null,
      record: null,
    };
  }

  const rec = rows[0];
  const hasCheckedIn = Boolean(rec.check_in_timestamp || rec.check_in);
  const hasCheckedOut = Boolean(rec.check_out_timestamp || rec.check_out);

  let displayStatus = rec.status;
  if (hasCheckedIn && !hasCheckedOut) {
    displayStatus = 'incomplete';
  } else if (hasCheckedIn && hasCheckedOut) {
    displayStatus = 'checked_out';
  }

  return {
    date: dateStr,
    hasCheckedIn,
    hasCheckedOut,
    status: displayStatus,
    check_in_time: rec.check_in_timestamp || rec.check_in,
    check_out_time: rec.check_out_timestamp || rec.check_out,
    record: rec,
  };
}

// Mark Check-In
export async function markCheckIn(employeeId, photoBuffer) {
  const dateStr = todayIST();
  const serverNow = new Date();
  const timeStr = nowTimeIST();

  // 1. Verify no existing check-in today
  const existing = await query(
    'SELECT check_in_timestamp, check_in FROM attendance WHERE employee_id = $1 AND attendance_date = $2',
    [employeeId, dateStr]
  );

  if (existing.rows.length && (existing.rows[0].check_in_timestamp || existing.rows[0].check_in)) {
    throw conflict('You have already marked check-in for today.');
  }

  // 2. Validate and process webcam photo
  const processedWebp = await processAttendancePhoto(photoBuffer);

  // 3. Upload photo to Google Drive
  const driveFileId = await uploadFile({
    buffer: processedWebp,
    name: `checkin_${employeeId}_${dateStr}_${Date.now()}.webp`,
    mimeType: 'image/webp',
    description: `TDL Attendance Check-In Photo: ${employeeId} on ${dateStr}`,
  });

  // 4. Save to PostgreSQL
  try {
    const { rows } = await query(`
      INSERT INTO attendance (
        employee_id, attendance_date, check_in, check_in_timestamp,
        check_in_photo_reference, status, source, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, 'incomplete', 'webcam', now(), now())
      ON CONFLICT (employee_id, attendance_date) DO UPDATE
      SET check_in = EXCLUDED.check_in,
          check_in_timestamp = EXCLUDED.check_in_timestamp,
          check_in_photo_reference = EXCLUDED.check_in_photo_reference,
          status = 'incomplete',
          updated_at = now()
      RETURNING *
    `, [employeeId, dateStr, timeStr, serverNow, driveFileId]);

    return {
      message: 'Check-in successfully marked!',
      attendance: rows[0],
    };
  } catch (dbErr) {
    // If DB fails, trash the newly uploaded photo to prevent orphan files
    await trashFile(driveFileId);
    throw dbErr;
  }
}

// Mark Check-Out
export async function markCheckOut(employeeId, photoBuffer) {
  const dateStr = todayIST();
  const serverNow = new Date();
  const timeStr = nowTimeIST();

  // 1. Verify check-in exists for today
  const existing = await query(
    'SELECT id, check_in_timestamp, check_in, check_out_timestamp, check_out FROM attendance WHERE employee_id = $1 AND attendance_date = $2',
    [employeeId, dateStr]
  );

  if (!existing.rows.length || (!existing.rows[0].check_in_timestamp && !existing.rows[0].check_in)) {
    throw badRequest('Check-in is required before check-out can be marked.');
  }

  if (existing.rows[0].check_out_timestamp || existing.rows[0].check_out) {
    throw conflict('You have already marked check-out for today.');
  }

  // 2. Validate and process webcam photo
  const processedWebp = await processAttendancePhoto(photoBuffer);

  // 3. Upload photo to Google Drive
  const driveFileId = await uploadFile({
    buffer: processedWebp,
    name: `checkout_${employeeId}_${dateStr}_${Date.now()}.webp`,
    mimeType: 'image/webp',
    description: `TDL Attendance Check-Out Photo: ${employeeId} on ${dateStr}`,
  });

  // 4. Update attendance record
  try {
    // Calculate approximate working hours if check_in_timestamp is available
    let workingHours = null;
    if (existing.rows[0].check_in_timestamp) {
      const diffMs = serverNow.getTime() - new Date(existing.rows[0].check_in_timestamp).getTime();
      workingHours = Math.max(0, Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100);
    }

    const { rows } = await query(`
      UPDATE attendance
      SET check_out = $1,
          check_out_timestamp = $2,
          check_out_photo_reference = $3,
          status = 'checked_out',
          working_hours = COALESCE($4, working_hours),
          updated_at = now()
      WHERE employee_id = $5 AND attendance_date = $6
      RETURNING *
    `, [timeStr, serverNow, driveFileId, workingHours, employeeId, dateStr]);

    return {
      message: 'Check-out successfully marked!',
      attendance: rows[0],
    };
  } catch (dbErr) {
    await trashFile(driveFileId);
    throw dbErr;
  }
}

// Get personal attendance history for logged-in employee
export async function getEmployeeHistory(employeeId, { month, year } = {}) {
  let queryText = `
    SELECT id, employee_id, attendance_date, check_in_timestamp, check_in,
           check_out_timestamp, check_out, working_hours, status, remarks,
           check_in_photo_reference, check_out_photo_reference
    FROM attendance
    WHERE employee_id = $1
  `;
  const params = [employeeId];

  if (month && year) {
    params.push(year, month);
    queryText += ` AND EXTRACT(YEAR FROM attendance_date) = $2 AND EXTRACT(MONTH FROM attendance_date) = $3`;
  } else if (year) {
    params.push(year);
    queryText += ` AND EXTRACT(YEAR FROM attendance_date) = $2`;
  }

  queryText += ` ORDER BY attendance_date DESC`;
  const { rows } = await query(queryText, params);

  // Compute monthly summaries
  let presentDays = 0;
  let incompleteDays = 0;
  let absentDays = 0;

  rows.forEach((r) => {
    const hasIn = Boolean(r.check_in_timestamp || r.check_in);
    const hasOut = Boolean(r.check_out_timestamp || r.check_out);
    if (hasIn && hasOut) {
      presentDays++;
    } else if (hasIn && !hasOut) {
      incompleteDays++;
    } else if (r.status === 'absent') {
      absentDays++;
    }
  });

  return {
    records: rows,
    summary: {
      totalPresent: presentDays,
      totalIncomplete: incompleteDays,
      totalAbsent: absentDays,
      totalRecords: rows.length,
    },
  };
}

// Admin: Get all attendance records with flexible filters
export async function getAllAttendance({ date, startDate, endDate, employee_id, status } = {}) {
  let queryText = `
    SELECT a.id, a.employee_id, COALESCE(e.name, e.full_name) AS employee_name,
           a.attendance_date, a.check_in_timestamp, a.check_in,
           a.check_out_timestamp, a.check_out, a.working_hours, a.status,
           a.remarks, a.check_in_photo_reference, a.check_out_photo_reference,
           a.is_corrected, a.correction_reason, a.corrected_by, a.corrected_at
    FROM attendance a
    JOIN employees e ON e.employee_id = a.employee_id
    WHERE 1=1
  `;
  const params = [];

  if (date) {
    params.push(date);
    queryText += ` AND a.attendance_date = $${params.length}`;
  }
  if (startDate) {
    params.push(startDate);
    queryText += ` AND a.attendance_date >= $${params.length}`;
  }
  if (endDate) {
    params.push(endDate);
    queryText += ` AND a.attendance_date <= $${params.length}`;
  }
  if (employee_id) {
    params.push(employee_id);
    queryText += ` AND a.employee_id = $${params.length}`;
  }
  if (status) {
    params.push(status);
    queryText += ` AND a.status = $${params.length}`;
  }

  queryText += ` ORDER BY a.attendance_date DESC, a.check_in_timestamp DESC NULLS LAST`;

  const { rows } = await query(queryText, params);
  return rows;
}

// Stream attendance photograph (check-in or check-out)
export async function streamAttendancePhoto(attendanceIdOrDate, type, user, res) {
  let queryText;
  let params;

  // Can query by record ID or by employee_id + attendance_date
  if (String(attendanceIdOrDate).includes('-')) {
    // It's a date string (YYYY-MM-DD)
    queryText = 'SELECT employee_id, check_in_photo_reference, check_out_photo_reference FROM attendance WHERE attendance_date = $1';
    params = [attendanceIdOrDate];
  } else {
    queryText = 'SELECT employee_id, check_in_photo_reference, check_out_photo_reference FROM attendance WHERE id = $1';
    params = [attendanceIdOrDate];
  }

  const { rows } = await query(queryText, params);
  if (!rows.length) {
    throw notFound('Attendance record not found');
  }

  const rec = rows[0];
  // Employee can only view their own attendance photo; admin can view all
  if (user.role !== 'admin' && user.employee_id !== rec.employee_id) {
    throw forbidden('Not authorized to view this attendance photograph');
  }

  const fileId = type === 'check-out' ? rec.check_out_photo_reference : rec.check_in_photo_reference;
  if (!fileId) {
    throw notFound(`No ${type} photograph found for this record`);
  }

  const webStream = await downloadFileStream(fileId);

  res.setHeader('Content-Type', 'image/webp');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=3600');

  const nodeStream = Readable.fromWeb(webStream);
  nodeStream.pipe(res);
}

// Admin: Correct attendance record
export async function correctAttendance(id, { status, check_in, check_out, remarks, reason }, adminUser) {
  const existing = await query('SELECT * FROM attendance WHERE id = $1', [id]);
  if (!existing.rows.length) {
    throw notFound('Attendance record not found');
  }

  const prev = existing.rows[0];
  const effectiveIn = check_in ?? prev.check_in;
  const effectiveOut = check_out ?? prev.check_out;

  let workingHours = prev.working_hours;
  if (effectiveIn && effectiveOut) {
    const toSeconds = (t) => {
      const m = String(t).trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
      if (!m) return null;
      return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseInt(m[3] || '0', 10);
    };
    const inSec = toSeconds(effectiveIn);
    const outSec = toSeconds(effectiveOut);
    if (inSec !== null && outSec !== null) {
      workingHours = Math.max(0, Math.round(((outSec - inSec) / 3600) * 100) / 100);
    }
  }

  const client = await getClient();

  try {
    await client.query('BEGIN');
    const { rows } = await client.query(`
      UPDATE attendance
      SET status = COALESCE($1, status),
          check_in = COALESCE($2, check_in),
          check_out = COALESCE($3, check_out),
          remarks = COALESCE($4, remarks),
          working_hours = $5,
          is_corrected = true,
          correction_reason = $6,
          corrected_by = $7,
          corrected_at = now(),
          updated_at = now()
      WHERE id = $8
      RETURNING *
    `, [status, check_in, check_out, remarks, workingHours, reason || 'Administrative correction', String(adminUser.id), id]);

    await logAudit({
      admin_id: String(adminUser.id),
      employee_id: prev.employee_id,
      action: 'attendance.correct',
      previous_value: prev,
      updated_value: rows[0],
    });

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Admin: Today's Dashboard Statistics
export async function getTodayStats() {
  const dateStr = todayIST();

  // Total active employees
  const totalEmpRes = await query(`
    SELECT COUNT(*) AS total
    FROM employees
    WHERE COALESCE(account_status, employment_status, 'active') = 'active'
  `);
  const totalEmployees = parseInt(totalEmpRes.rows[0]?.total || '0', 10);

  // Today's attendance counts
  const attRes = await query(`
    SELECT status,
           CASE WHEN check_in IS NOT NULL OR check_in_timestamp IS NOT NULL THEN 1 ELSE 0 END as has_in,
           CASE WHEN check_out IS NOT NULL OR check_out_timestamp IS NOT NULL THEN 1 ELSE 0 END as has_out
    FROM attendance
    WHERE attendance_date = $1
  `, [dateStr]);

  let presentToday = 0;
  let checkedOutToday = 0;
  let incompleteToday = 0;

  attRes.rows.forEach((r) => {
    if (r.has_in && r.has_out) {
      checkedOutToday++;
      presentToday++;
    } else if (r.has_in && !r.has_out) {
      incompleteToday++;
      presentToday++;
    }
  });

  const absentToday = Math.max(0, totalEmployees - presentToday);

  return {
    date: dateStr,
    totalEmployees,
    presentToday,
    absentToday,
    checkedOutToday,
    incompleteToday,
  };
}
