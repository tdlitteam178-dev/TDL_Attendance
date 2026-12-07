import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

async function seed() {
  console.log('Seeding initial admin and test employees for Movie Makers...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Default admin
    const adminPassHash = await bcrypt.hash('TDLadmin@2026', 10);
    await client.query(`
      INSERT INTO admins (username, password_hash, role)
      VALUES ($1, $2, 'admin')
      ON CONFLICT (username) DO UPDATE
      SET password_hash = EXCLUDED.password_hash
    `, ['admin', adminPassHash]);
    console.log('Default Admin configured: username="admin", password="TDLadmin@2026"');

    // Sample Movie Makers employees (5 employees)
    const employeesData = [
      { id: 'TDL001', name: 'Arun Kumar', email: 'arun.kumar@tdlgroup.com', pass: 'TDLarun@123', status: 'active' },
      { id: 'TDL002', name: 'Divya Sharma', email: 'divya.sharma@tdlgroup.com', pass: 'TDLdivya@123', status: 'active' },
      { id: 'TDL003', name: 'Karthik Raja', email: 'karthik.raja@tdlgroup.com', pass: 'TDLkarthik@123', status: 'active' },
      { id: 'TDL004', name: 'Sneha Reddy', email: 'sneha.reddy@tdlgroup.com', pass: 'TDLsneha@123', status: 'active' },
      { id: 'TDL005', name: 'Vijay Anand', email: 'vijay.anand@tdlgroup.com', pass: 'TDLvijay@123', status: 'active' },
    ];

    for (const emp of employeesData) {
      const empPassHash = await bcrypt.hash(emp.pass, 10);
      await client.query(`
        INSERT INTO employees (
          employee_id, full_name, name, email, password_hash, role,
          employment_status, account_status, branch, company, employment_type, fixed_salary
        )
        VALUES ($1, $2, $2, $3, $4, 'employee', $5, $5, 'Movie Makers', 'TDL Group of Companies', 'full_time', 0)
        ON CONFLICT (employee_id) DO UPDATE
        SET full_name = EXCLUDED.full_name,
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            password_hash = EXCLUDED.password_hash,
            employment_status = EXCLUDED.employment_status,
            account_status = EXCLUDED.account_status,
            branch = COALESCE(employees.branch, EXCLUDED.branch)
      `, [emp.id, emp.name, emp.email, empPassHash, emp.status]);

      try {
        await client.query(`
          INSERT INTO users (employee_id, email, password_hash, is_active)
          VALUES ($1, $2, $3, true)
          ON CONFLICT (employee_id) DO UPDATE
          SET password_hash = EXCLUDED.password_hash, is_active = true
        `, [emp.id, emp.email, empPassHash]);
      } catch (uErr) {
        // ignore
      }
    }

    await client.query('COMMIT');
    console.log('Seeded Movie Makers initial employees successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
