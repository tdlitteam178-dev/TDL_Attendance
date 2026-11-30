import { verifyAccessToken } from '../services/tokens.js';
import { query } from '../database/pool.js';
import { unauthorized, forbidden } from '../utils/AppError.js';

export async function authenticate(req, res, next) {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.query?.token) {
      token = req.query.token;
    }

    if (!token) {
      return next(unauthorized('No authorization token provided'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      return next(unauthorized('Your session has expired or is invalid. Please sign in again.'));
    }

    if (decoded.role === 'admin') {
      const { rows } = await query('SELECT id, username, role FROM admins WHERE username = $1', [decoded.username]);
      if (!rows.length) {
        return next(unauthorized('Admin account not found'));
      }
      req.user = {
        id: rows[0].id,
        username: rows[0].username,
        role: 'admin',
        name: rows[0].username,
      };
      return next();
    }

    // Role is employee
    const { rows } = await query(
      `SELECT employee_id, name, full_name, email, role, photo_drive_file_id, account_status
       FROM employees WHERE employee_id = $1`,
      [decoded.employee_id]
    );

    if (!rows.length) {
      return next(unauthorized('Employee account no longer exists'));
    }

    const emp = rows[0];
    if (emp.account_status && emp.account_status !== 'active') {
      return next(unauthorized('Your employee account has been deactivated. Please contact administrator.'));
    }

    req.user = {
      id: emp.employee_id,
      employee_id: emp.employee_id,
      name: emp.name || emp.full_name,
      email: emp.email,
      role: emp.role || 'employee',
      photo_drive_file_id: emp.photo_drive_file_id,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return next(forbidden('Access denied. Administrator privileges required.'));
  }
  next();
}

export function requireEmployee(req, res, next) {
  if (!req.user) {
    return next(unauthorized());
  }
  next();
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(forbidden('Access denied for this resource'));
    }
    next();
  };
}
