import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

let sslConfig = false;
if (env.DATABASE_SSL === 'true') {
  if (env.DATABASE_SSL_CA?.includes('-----BEGIN')) {
    sslConfig = { ca: env.DATABASE_SSL_CA.replace(/\\n/g, '\n'), rejectUnauthorized: true };
  } else if (env.DATABASE_SSL_CA && fs.existsSync(env.DATABASE_SSL_CA)) {
    sslConfig = { ca: fs.readFileSync(env.DATABASE_SSL_CA, 'utf8'), rejectUnauthorized: true };
  } else {
    sslConfig = { rejectUnauthorized: false };
  }
} else if (env.DATABASE_SSL === 'no-verify') {
  sslConfig = { rejectUnauthorized: false };
}

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: sslConfig,
  max: env.PG_POOL_MAX,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL client error:', err);
});

export async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (env.NODE_ENV === 'development' && duration > 1000) {
    console.warn(`Slow query (${duration}ms):`, text.slice(0, 100));
  }
  return res;
}

export async function getClient() {
  const client = await pool.connect();
  const originalQuery = client.query;
  const originalRelease = client.release;
  client.release = () => {
    client.query = originalQuery;
    client.release = originalRelease;
    return originalRelease.apply(client);
  };
  return client;
}
