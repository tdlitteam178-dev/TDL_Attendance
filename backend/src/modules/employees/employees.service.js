import bcrypt from 'bcryptjs';
import { Readable } from 'node:stream';
import { query, getClient } from '../../database/pool.js';
import { badRequest, notFound, conflict, forbidden } from '../../utils/AppError.js';
import {
  processProfilePhoto,
  uploadFile,
  downloadFileStream,
  trashFile,
} from '../../services/drive.js';
import { logAudit } from '../../services/audit.js';

export async function listEmployees() {
  const { rows } = await query(`
    SELECT e.id, e.employee_id, COALESCE(e.name, e.full_name) AS name, e.email,
           e.role, e.photo_drive_file_id, COALESCE(e.account_status, e.employment_status, 'active') AS account_status,
           e.branch, e.company, e.created_at, e.updated_at
    FROM employees e
    ORDER BY e.employee_id ASC
  `);
  return rows;
}

export async function getEmployeeById(employeeId) {
  const { rows } = await query(`
    SELECT e.id, e.employee_id, COALESCE(e.name, e.full_name) AS name, e.email,
           e.role, e.photo_drive_file_id, COALESCE(e.account_status, e.employment_status, 'active') AS account_status,
           e.branch, e.company, e.created_at, e.updated_at
    FROM employees e
    WHERE e.employee_id = $1
  `, [employeeId]);

  if (!rows.length) {
    throw notFound('Employee not found');
  }
  return rows[0];
}

export async function createEmployee(data, adminUser) {
  const { employee_id, name, email, password, role = 'employee', account_status = 'active' } = data;

  const existing = await query('SELECT employee_id FROM employees WHERE employee_id = $1', [employee_id]);
  if (existing.rows.length) {
    throw conflict(`Employee ID "${employee_id}" already exists`);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const client = await getClient();

  try {
    await client.query('BEGIN');
    const { rows } = await client.query(`
      INSERT INTO employees (
        employee_id, full_name, name, email, password_hash, role,
        account_status, employment_status, branch, company, employment_type, fixed_salary
      )
      VALUES ($1, $2, $2, $3, $4, $5, $6, $6, 'Movie Makers', 'TDL Group of Companies', 'full_time', 0)
      RETURNING employee_id, name, email, role, account_status, created_at
    `, [employee_id, name, email, passwordHash, role, account_status]);

    try {
      await client.query(`
        INSERT INTO users (employee_id, email, password_hash, is_active)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (employee_id) DO UPDATE SET password_hash = EXCLUDED.password_hash, is_active = EXCLUDED.is_active
      `, [employee_id, email, passwordHash, account_status === 'active']);
    } catch (e) {
      // ignore user sync if table issue
    }

    await logAudit({
      admin_id: String(adminUser.id),
      employee_id,
      action: 'employee.create',
      updated_value: { employee_id, name, email, role, account_status },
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

export async function updateEmployee(employeeId, data, adminUser) {
  const current = await getEmployeeById(employeeId);
  const { name, email, role, account_status } = data;

  const newName = name ?? current.name;
  const newEmail = email ?? current.email;
  const newRole = role ?? current.role;
  const newStatus = account_status ?? current.account_status;

  const client = await getClient();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(`
      UPDATE employees
      SET name = $1, full_name = $1, email = $2, role = $3,
          account_status = $4, employment_status = $4, updated_at = now()
      WHERE employee_id = $5
      RETURNING employee_id, name, email, role, account_status, updated_at
    `, [newName, newEmail, newRole, newStatus, employeeId]);

    try {
      await client.query(`
        UPDATE users SET email = $1, is_active = $2, updated_at = now()
        WHERE employee_id = $3
      `, [newEmail, newStatus === 'active', employeeId]);
    } catch (e) {}

    await logAudit({
      admin_id: String(adminUser.id),
      employee_id: employeeId,
      action: 'employee.update',
      previous_value: current,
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

export async function setPassword(employeeId, newPassword, adminUser) {
  await getEmployeeById(employeeId);
  const passwordHash = await bcrypt.hash(newPassword, 10);

  const client = await getClient();
  try {
    await client.query('BEGIN');
    await client.query(`
      UPDATE employees SET password_hash = $1, updated_at = now() WHERE employee_id = $2
    `, [passwordHash, employeeId]);

    try {
      await client.query(`
        UPDATE users SET password_hash = $1, updated_at = now() WHERE employee_id = $2
      `, [passwordHash, employeeId]);
    } catch (e) {}

    await logAudit({
      admin_id: String(adminUser.id),
      employee_id: employeeId,
      action: 'employee.password_reset',
      updated_value: { employee_id: employeeId },
    });

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function uploadProfilePhoto(employeeId, fileBuffer, currentUser) {
  // Authorization: must be admin or the employee themself
  if (currentUser.role !== 'admin' && currentUser.employee_id !== employeeId) {
    throw forbidden('You are not authorized to change this profile photograph');
  }

  const emp = await getEmployeeById(employeeId);
  const oldDriveFileId = emp.photo_drive_file_id;

  // Process image with Sharp
  const processedWebpBuffer = await processProfilePhoto(fileBuffer);

  // Upload to Google Drive
  let newDriveFileId;
  try {
    newDriveFileId = await uploadFile({
      buffer: processedWebpBuffer,
      name: `profile_${employeeId}_${Date.now()}.webp`,
      mimeType: 'image/webp',
      description: `TDL Profile Photo for ${employeeId}`,
    });
  } catch (uploadErr) {
    console.error('Drive upload failed:', uploadErr);
    throw uploadErr;
  }

  // Update DB with new photo_drive_file_id
  try {
    await query(`
      UPDATE employees
      SET photo_drive_file_id = $1, updated_at = now()
      WHERE employee_id = $2
    `, [newDriveFileId, employeeId]);
  } catch (dbErr) {
    // Cleanup newly uploaded file on DB failure
    await trashFile(newDriveFileId);
    throw dbErr;
  }

  // Trash previous Drive file after successful DB update
  if (oldDriveFileId) {
    await trashFile(oldDriveFileId);
  }

  await logAudit({
    admin_id: currentUser.role === 'admin' ? String(currentUser.id) : null,
    employee_id: employeeId,
    action: 'employee.photo_update',
    previous_value: { photo_drive_file_id: oldDriveFileId },
    updated_value: { photo_drive_file_id: newDriveFileId },
  });

  return { photo_drive_file_id: newDriveFileId };
}

export async function streamProfilePhoto(employeeId, res) {
  const { rows } = await query(
    'SELECT photo_drive_file_id FROM employees WHERE employee_id = $1',
    [employeeId]
  );

  if (!rows.length || !rows[0].photo_drive_file_id) {
    throw notFound('Profile photograph not found');
  }

  const fileId = rows[0].photo_drive_file_id;
  const webStream = await downloadFileStream(fileId);

  res.setHeader('Content-Type', 'image/webp');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=3600');

  // Convert Web ReadableStream to Node stream
  const nodeStream = Readable.fromWeb(webStream);
  nodeStream.pipe(res);
}

export async function deleteEmployee(employeeId, adminUser) {
  const emp = await getEmployeeById(employeeId);
  const oldDriveFileId = emp.photo_drive_file_id;

  const client = await getClient();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM employees WHERE employee_id = $1', [employeeId]);
    try {
      await client.query('DELETE FROM users WHERE employee_id = $1', [employeeId]);
    } catch (e) {}

    await logAudit({
      admin_id: String(adminUser.id),
      employee_id: employeeId,
      action: 'employee.delete',
      previous_value: emp,
    });

    await client.query('COMMIT');

    // Trash associated profile photo from Google Drive
    if (oldDriveFileId) {
      await trashFile(oldDriveFileId);
    }
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
