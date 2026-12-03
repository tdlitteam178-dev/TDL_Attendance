// Creates or updates an administrator login in the `admins` table.
//
// Usage:
//   npm run setup:admin
//   npm run setup:admin -- --username superadmin
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

async function ask(question, hidden = false) {
  const rl = readline.createInterface({ input: stdin, output: stdout, terminal: true });
  if (hidden) {
    rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : '');
  }
  const answer = await rl.question(question);
  rl.close();
  if (hidden) stdout.write('\n');
  return answer.trim();
}

async function main() {
  try {
    const username = (arg('username') ?? (await ask('Admin username (e.g. superadmin): '))).trim();
    if (username.length < 3) {
      throw new Error('Username must be at least 3 characters.');
    }

    const password = arg('password') ?? (await ask('Password (min 8 chars): ', true));
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }

    if (!arg('password')) {
      const confirm = await ask('Confirm password: ', true);
      if (confirm !== password) {
        throw new Error('Passwords do not match.');
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `INSERT INTO admins (username, password_hash, role)
         VALUES ($1, $2, 'admin')
         ON CONFLICT (username) DO UPDATE
         SET password_hash = EXCLUDED.password_hash,
             role = 'admin'
         RETURNING id, username, role, created_at`,
        [username, passwordHash]
      );

      await client.query(
        `INSERT INTO audit_logs (admin_id, action, updated_value)
         VALUES ($1, 'admin.setup', $2)`,
        [String(rows[0].id), JSON.stringify({ username: rows[0].username, role: rows[0].role })]
      );

      await client.query('COMMIT');
      console.log(`Admin credentials saved: username="${rows[0].username}" (id=${rows[0].id}, role=${rows[0].role})`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(`Failed to set up admin: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
