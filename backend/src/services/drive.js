import fs from 'node:fs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import { env } from '../config/env.js';
import { AppError, badRequest } from '../utils/AppError.js';

const SCOPE = 'https://www.googleapis.com/auth/drive';
let cached = { token: null, expiresAt: 0 };
let serviceAccount = null;

export const driveEnabled = () => env.GOOGLE_DRIVE_AUTH !== 'none' && Boolean(env.GOOGLE_DRIVE_FOLDER_ID);

async function accessToken() {
  if (cached.token && Date.now() < cached.expiresAt - 60_000) {
    return cached.token;
  }

  let body;
  if (env.GOOGLE_DRIVE_AUTH === 'service_account') {
    serviceAccount ??= JSON.parse(
      env.GOOGLE_SERVICE_ACCOUNT_KEY ?? fs.readFileSync(env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE, 'utf8')
    );
    const now = Math.floor(Date.now() / 1000);
    const assertion = jwt.sign(
      {
        iss: serviceAccount.client_email,
        scope: SCOPE,
        aud: env.GOOGLE_TOKEN_URL,
        iat: now,
        exp: now + 3600,
      },
      serviceAccount.private_key,
      { algorithm: 'RS256' }
    );
    body = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    });
  } else {
    // OAuth refresh token
    body = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: env.GOOGLE_OAUTH_CLIENT_ID ?? '',
      client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET ?? '',
      refresh_token: env.GOOGLE_OAUTH_REFRESH_TOKEN ?? '',
    });
  }

  const res = await fetch(env.GOOGLE_TOKEN_URL, { method: 'POST', body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    console.error('Google Drive sign-in failed:', res.status, data.error, data.error_description);
    throw new AppError(502, 'Google Drive file storage is unavailable right now.');
  }

  cached = { token: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 };
  return cached.token;
}

export async function driveFetch(path, init = {}) {
  const token = await accessToken();
  const res = await fetch(`${env.GOOGLE_API_BASE}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 401) {
    cached = { token: null, expiresAt: 0 };
  }
  return res;
}

// Magic byte file type detection
const SIGNATURES = [
  { mime: 'image/png', ext: 'png', test: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: 'image/jpeg', ext: 'jpg', test: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/webp', ext: 'webp', test: (b) => b.length >= 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
];

export function detectFileType(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer)) return null;
  return SIGNATURES.find((s) => s.test(buffer)) ?? null;
}

// Sharp image processor for Profile Photos (crop square, 256x256, webp quality 85)
export async function processProfilePhoto(buffer) {
  const fileType = detectFileType(buffer);
  if (!fileType) {
    throw badRequest('Invalid image format. Supported formats: JPEG, PNG, WebP.');
  }

  try {
    const processed = await sharp(buffer, { failOnError: true })
      .rotate()
      .resize(256, 256, { fit: 'cover', position: 'attention' })
      .webp({ quality: 85 })
      .toBuffer();
    return processed;
  } catch (err) {
    console.error('Sharp profile processing error:', err.message);
    throw badRequest('Image processing failed. File may be corrupted.');
  }
}

// Sharp image processor for Attendance Webcam Captures (640x480 max, webp quality 80)
export async function processAttendancePhoto(buffer) {
  const fileType = detectFileType(buffer);
  if (!fileType) {
    throw badRequest('Invalid webcam image capture.');
  }

  try {
    const processed = await sharp(buffer, { failOnError: true })
      .rotate()
      .resize(640, 480, { fit: 'inside' })
      .webp({ quality: 80 })
      .toBuffer();
    return processed;
  } catch (err) {
    console.error('Sharp attendance photo error:', err.message);
    throw badRequest('Webcam photograph could not be processed.');
  }
}

// Upload file to Google Drive and return Drive file ID
export async function uploadFile({ buffer, name, mimeType = 'image/webp', description }) {
  if (!driveEnabled()) {
    throw new AppError(503, 'Google Drive integration is not configured.');
  }

  const boundary = `tdl-${crypto.randomUUID()}`;
  const metadata = {
    name,
    mimeType,
    parents: [env.GOOGLE_DRIVE_FOLDER_ID],
    ...(description && { description }),
  };

  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`),
    buffer,
    Buffer.from(`\r\n--${boundary}--`),
  ]);

  const res = await driveFetch('/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id', {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) {
    console.error('Google Drive upload error:', res.status, data);
    throw new AppError(502, 'Failed to upload photo to Google Drive');
  }

  return data.id;
}

// Download file stream from Google Drive
export async function downloadFileStream(fileId) {
  if (!driveEnabled()) {
    throw new AppError(503, 'Google Drive integration is not configured.');
  }

  const id = encodeURIComponent(fileId);
  const res = await driveFetch(`/drive/v3/files/${id}?alt=media&supportsAllDrives=true`);
  if (res.status === 404) {
    throw new AppError(404, 'File not found on Google Drive');
  }
  if (!res.ok) {
    throw new AppError(502, 'Failed to retrieve file from Google Drive');
  }

  return res.body; // Web ReadableStream
}

// Trash a file in Google Drive (cleanup)
export async function trashFile(fileId) {
  if (!driveEnabled() || !fileId) return;
  try {
    await driveFetch(`/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    });
  } catch (err) {
    console.error('Failed to trash Google Drive file:', fileId, err.message);
  }
}
