import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function createAccessToken(payload) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}
