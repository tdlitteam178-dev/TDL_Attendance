import app from './app.js';
import { env } from './config/env.js';
import { pool } from './database/pool.js';

async function startServer() {
  try {
    // Verify PostgreSQL connection
    const client = await pool.connect();
    const res = await client.query('SELECT NOW() AS now');
    client.release();
    console.log(`PostgreSQL connected successfully at ${res.rows[0].now}`);

    const server = app.listen(env.PORT, () => {
      console.log(`=======================================================`);
      console.log(`  TDL Group - Employee Attendance Backend Service`);
      console.log(`  Running on: http://localhost:${env.PORT}`);
      console.log(`  Environment: ${env.NODE_ENV}`);
      console.log(`  Google Drive Auth: ${env.GOOGLE_DRIVE_AUTH}`);
      console.log(`=======================================================`);
    });

    const shutdown = async () => {
      console.log('Shutting down server gracefully...');
      server.close(() => {
        pool.end().then(() => {
          console.log('PostgreSQL connection pool closed.');
          process.exit(0);
        });
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    console.error('Fatal server startup failure:', err);
    process.exit(1);
  }
}

startServer();
