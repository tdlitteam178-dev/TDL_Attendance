import bcrypt from 'bcryptjs';
import argon2 from 'argon2';
import { query } from '../../database/pool.js';
import { createAccessToken } from '../../services/tokens.js';
import { badRequest, unauthorized } from '../../utils/AppError.js';
import { logAudit } from '../../services/audit.js';

async function verifyPassword(plain, hashed) {
  if (!plain || !hashed) return false;
  try {
    if (hashed.startsWith('$argon2')) {
      return await argon2.verify(hashed, plain);
    }
    return await bcrypt.compare(plain, hashed);
  } catch (err) {
    console.error('Password verify failed:', err);
    return false;
  }
}

export async function login({ identifier, password }) {
  if (!identifier || !password) {
    throw badRequest('Employee ID / Username and password are required');
  }

  const trimmedId = identifier.trim();

  // 1. Try Admin Login
  const { rows: adminRows } = await query(
    'SELECT id, username, password_hash, role FROM admins WHERE lower(username) = lower($1)',
    [trimmedId]
  );

  if (adminRows.length > 0) {
    const admin = adminRows[0];
    const ok = await verifyPassword(password, admin.password_hash);
    if (!ok) {
      throw unauthorized('Invalid username or password');
    }

    const token = createAccessToken({
      id: admin.id,
      username: admin.username,
      role: 'admin',
    });

    await logAudit({
      admin_id: String(admin.id),
      action: 'admin.login',
      updated_value: { username: admin.username },
    });

    return {
      token,
      user: {
        id: admin.id,
        username: admin.username,
        name: 'Administrator',
        role: 'admin',
      },
    };
  }

  // 2. Try Employee Login
  const { rows: empRows } = await query(
    `SELECT e.id, e.employee_id, e.name, e.full_name, e.email, e.password_hash, e.role,
            e.photo_drive_file_id, e.account_status, u.password_hash AS user_password_hash
     FROM employees e
     LEFT JOIN users u ON u.employee_id = e.employee_id
     WHERE lower(e.employee_id) = lower($1) OR lower(e.email) = lower($1)`,
    [trimmedId]
  );

  if (!empRows.length) {
    throw unauthorized('Invalid Employee ID / Email or password');
  }

  const emp = empRows[0];
  const effectiveHash = emp.password_hash || emp.user_password_hash;
  if (!effectiveHash) {
    throw unauthorized('Account has no password configured. Please contact administrator.');
  }

  const ok = await verifyPassword(password, effectiveHash);
  if (!ok) {
    throw unauthorized('Invalid Employee ID / Email or password');
  }

  if (emp.account_status && emp.account_status !== 'active') {
    throw unauthorized('Your account has been deactivated. Please contact administrator.');
  }

  const displayName = emp.name || emp.full_name || emp.employee_id;
  const token = createAccessToken({
    employee_id: emp.employee_id,
    role: emp.role || 'employee',
    name: displayName,
    email: emp.email,
  });

  return {
    token,
    user: {
      id: emp.employee_id,
      employee_id: emp.employee_id,
      name: displayName,
      email: emp.email,
      role: emp.role || 'employee',
      photo_drive_file_id: emp.photo_drive_file_id,
      account_status: emp.account_status,
    },
  };
}

export async function getCurrentUser(user) {
  if (user.role === 'admin') {
    return {
      id: user.id,
      username: user.username,
      name: 'Administrator',
      role: 'admin',
    };
  }

  const { rows } = await query(
    `SELECT employee_id, name, full_name, email, role, photo_drive_file_id, account_status
     FROM employees WHERE employee_id = $1`,
    [user.employee_id]
  );

  if (!rows.length) {
    throw unauthorized('Employee not found');
  }

  const emp = rows[0];
  return {
    id: emp.employee_id,
    employee_id: emp.employee_id,
    name: emp.name || emp.full_name,
    email: emp.email,
    role: emp.role || 'employee',
    photo_drive_file_id: emp.photo_drive_file_id,
    account_status: emp.account_status,
  };
}
