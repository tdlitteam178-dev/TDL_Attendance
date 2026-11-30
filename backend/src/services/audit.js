import { query } from '../database/pool.js';

export async function logAudit({ admin_id, employee_id, action, previous_value, updated_value }) {
  try {
    await query(
      `INSERT INTO audit_logs (admin_id, employee_id, action, previous_value, updated_value)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        admin_id || null,
        employee_id || null,
        action,
        previous_value ? JSON.stringify(previous_value) : null,
        updated_value ? JSON.stringify(updated_value) : null,
      ]
    );
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}
